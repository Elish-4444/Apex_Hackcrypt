import copy
import hashlib
import json
import uuid
from collections.abc import Callable
from datetime import datetime, timezone
from threading import RLock
from typing import Any

from app.schemas.premises import PremisesDraftCreate, PremisesPublishRequest
from app.services.authorization import AuthorizationVerifier, authorization_verifier
from app.services.data_store import store
from app.services.operational_state import OperationalStateStore, operational_state_store
from app.core.audit import audit_ledger


class PremisesDraftService:
    """Revisioned durable draft store with strict publish validation."""

    def __init__(
        self,
        *,
        authorization: AuthorizationVerifier = authorization_verifier,
        site_resolver: Callable[[str], object | None] = store.get_premises_by_id,
        state_store: OperationalStateStore = operational_state_store,
        audit=audit_ledger,
    ) -> None:
        self._authorization = authorization
        self._site_resolver = site_resolver
        self._state_store = state_store
        self._audit = audit
        self._lock = RLock()

    def save_draft(self, payload: PremisesDraftCreate) -> dict[str, Any]:
        if not self._site_resolver(payload.siteId):
            raise KeyError(f"Site '{payload.siteId}' not found")
        with self._lock:
            draft_id = f"DRAFT-{uuid.uuid4().hex[:12].upper()}"
            draft = {
                "draftId": draft_id,
                "status": "draft",
                "savedAt": datetime.now(timezone.utc).isoformat(),
                **payload.model_dump(mode="json"),
            }
            return self._state_store.save_draft(draft)

    def get_draft(self, draft_id: str) -> dict[str, Any] | None:
        return self._state_store.get_draft(draft_id)

    @staticmethod
    def _validation_findings(draft: dict[str, Any]) -> list[str]:
        findings: list[str] = []
        areas = draft.get("areas", [])
        if not areas:
            findings.append("Layout requires at least one area")
        object_lists = [areas, draft.get("gates", []), draft.get("exits", []), draft.get("routes", []), draft.get("cameras", [])]
        if any(not str(item.get("name") or "").strip() for items in object_lists for item in items):
            findings.append("Every saved object requires a name")
        area_ids = {item["id"] for item in areas}
        exits = draft.get("exits", [])
        for area_id in area_ids:
            verified_exits = [
                item
                for item in exits
                if item.get("areaId") == area_id
                and item.get("status") == "Open"
                and item.get("checkedBy")
                and item.get("checkedAt")
            ]
            if not verified_exits:
                findings.append(f"Area '{area_id}' requires a verified open exit")
        known_ids = area_ids | {item["id"] for item in draft.get("gates", [])} | {item["id"] for item in exits}
        for route in draft.get("routes", []):
            if route.get("fromId") not in known_ids or route.get("toId") not in known_ids:
                findings.append(f"Route '{route['id']}' references a missing endpoint")
            if route.get("status") == "Open" and not (
                route.get("verifiedBy") and route.get("verifiedAt")
            ):
                findings.append(f"Open route '{route['id']}' requires verification")
        for camera in draft.get("cameras", []):
            if camera.get("areaId") not in area_ids:
                findings.append(f"Camera '{camera['id']}' references a missing area")
            if camera.get("status") == "working" and not camera.get("feedId"):
                findings.append(f"Working camera '{camera['id']}' requires a configured feed")
        return findings

    def publish(
        self, site_id: str, draft_id: str, request: PremisesPublishRequest
    ) -> dict[str, Any]:
        with self._lock:
            draft = self._state_store.get_draft(draft_id)
            if not draft or request.draftId != draft_id:
                raise KeyError(f"Draft '{draft_id}' not found")
            if draft["siteId"] != site_id:
                raise RuntimeError("Draft does not belong to the requested site")
            if not request.dutyOfficerConfirmed:
                raise PermissionError("Duty officer confirmation is required")
            self._authorization.verify_publish(
                site_id,
                draft_id,
                draft["revision"],
                request.operatorBadgeId,
                request.digitalSignature,
            )
            if draft.get("status") == "live":
                if (
                    draft.get("approvedBy") == request.operatorBadgeId
                    and draft.get("digitalSignature") == request.digitalSignature
                ):
                    return draft
                raise RuntimeError("Draft was already published with another authorization")
            findings = self._validation_findings(draft)
            if findings:
                raise ValueError("; ".join(findings))
            publication = {
                **copy.deepcopy(draft),
                "status": "live",
                "approvedBy": request.operatorBadgeId,
                "approvedAt": datetime.now(timezone.utc).isoformat(),
                "digitalSignature": request.digitalSignature,
            }
            persisted = self._state_store.save_publication(draft_id, publication)
            content_digest = hashlib.sha256(
                json.dumps(draft, sort_keys=True, separators=(",", ":")).encode("utf-8")
            ).hexdigest()
            self._audit.record_event(
                action="PREMISES_DRAFT_PUBLISHED",
                actor=request.operatorBadgeId,
                resource=f"premises/{site_id}/draft/{draft_id}",
                payload={
                    "siteId": site_id,
                    "draftId": draft_id,
                    "revision": draft["revision"],
                    "contentDigest": content_digest,
                },
                timestamp=publication["approvedAt"],
            )
            return persisted


premises_draft_service = PremisesDraftService()
