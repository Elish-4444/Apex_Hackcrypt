from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import copy
from threading import RLock

from app.services.data_store import store
from app.core.audit import audit_ledger
from app.core.errors import PersistenceUnavailable
from app.services.authorization import AuthorizationVerifier, authorization_verifier
from app.services.operational_state import OperationalStateStore, operational_state_store

class IncidentDirectiveService:
    """
    Incident Command & Multi-Agency Directive Execution Service.
    Tracks directives across police, traffic, transit, and medical agencies.
    Emits tamper-evident SHA-256 audit events on every directive lifecycle milestone.
    """

    ALLOWED_DIRECTIVE_STATUSES = {
        "pending_authorization",
        "dispatched",
        "acknowledged",
        "executing",
        "completed",
        "canceled",
    }
    STATUS_TRANSITIONS = {
        "pending_authorization": {"canceled"},
        "dispatched": {"acknowledged", "executing", "completed", "canceled"},
        "acknowledged": {"executing", "completed", "canceled"},
        "executing": {"completed", "canceled"},
        "completed": set(),
        "canceled": set(),
    }

    def __init__(
        self,
        repository=store,
        audit=audit_ledger,
        authorization: AuthorizationVerifier = authorization_verifier,
        state_store: OperationalStateStore = operational_state_store,
    ):
        self._data_store = repository
        self._audit = audit
        self._authorization = authorization
        self._state_store = state_store
        self._lock = RLock()

    def get_incidents(self) -> List[Dict[str, Any]]:
        incidents = copy.deepcopy(self._data_store.get_incidents())
        for incident in incidents:
            closure = self._state_store.get_closure(incident.get("id", ""))
            if closure:
                incident.update(closure)
                incident["status"] = "closed"
            for directive in incident.get("directives", []):
                dispatch = self._state_store.get_dispatch_for_directive(
                    incident.get("id", ""), directive.get("id", "")
                )
                if dispatch:
                    directive.update(
                        {
                            "operatorBadgeId": dispatch["operatorBadgeId"],
                            "digitalSignature": dispatch["digitalSignature"],
                            "idempotentOrderId": dispatch["idempotentOrderId"],
                            "authorizedAt": dispatch["authorizedAt"],
                        }
                    )
        return incidents

    def get_incident_by_id(self, incident_id: str) -> Optional[Dict[str, Any]]:
        return next(
            (incident for incident in self.get_incidents() if incident.get("id") == incident_id),
            None,
        )

    def create_incident(self, payload: Dict[str, Any], actor: str = "Duty Commander") -> Dict[str, Any]:
        incident_count = len(self._data_store.get_incidents())
        inc_id = payload.get("id") or f"INC-2026-{incident_count + 1:04d}"
        payload["id"] = inc_id
        
        created = self._data_store.create_incident(payload)
        if created is None:
            raise PersistenceUnavailable(
                "create_incident",
                RuntimeError("repository returned no persisted incident"),
            )
        
        # Log cryptographic audit event
        self._audit.record_event(
            action="INCIDENT_DECLARED",
            actor=actor,
            resource=f"incident/{inc_id}",
            payload={
                "incidentId": inc_id,
                "title": payload.get("title"),
                "zone": payload.get("zone"),
                "severity": payload.get("severity"),
            }
        )
        return created

    def toggle_directive(
        self,
        incident_id: str,
        directive_id: str,
        milestone_checked: Optional[bool] = None,
        status: Optional[str] = None,
        actor: str = "Field Coordinator"
    ) -> Dict[str, Any]:
        if status and status not in self.ALLOWED_DIRECTIVE_STATUSES:
            raise ValueError(f"Invalid directive status '{status}'. Valid statuses: {sorted(list(self.ALLOWED_DIRECTIVE_STATUSES))}")
        if status == "dispatched":
            raise PermissionError("Dispatch requires the dedicated authorization endpoint")

        incident = self.get_incident_by_id(incident_id)
        directive_before = next(
            (
                item
                for item in (incident or {}).get("directives", [])
                if item.get("id") == directive_id
            ),
            None,
        )
        if not directive_before:
            raise KeyError(f"Directive '{directive_id}' in Incident '{incident_id}' not found.")
        if status and status != directive_before.get("status"):
            allowed = self.STATUS_TRANSITIONS.get(
                directive_before.get("status", "pending_authorization"), set()
            )
            if status not in allowed:
                raise PermissionError(
                    f"Transition to '{status}' requires prior authorization or violates the directive lifecycle"
                )

        directive = self._data_store.toggle_directive(incident_id, directive_id, milestone_checked, status)
        if not directive:
            raise KeyError(f"Directive '{directive_id}' in Incident '{incident_id}' not found.")

        # Log cryptographic audit event
        self._audit.record_event(
            action="DIRECTIVE_STATUS_UPDATE",
            actor=actor,
            resource=f"directive/{directive_id}",
            payload={
                "incidentId": incident_id,
                "directiveId": directive_id,
                "agency": directive.get("agency"),
                "action": directive.get("action"),
                "milestoneChecked": directive.get("milestoneChecked"),
                "status": directive.get("status"),
            }
        )
        return directive

    def dispatch_directive(
        self,
        incident_id: str,
        directive_id: str,
        order_id: str,
        operator_badge_id: str,
        digital_signature: str,
    ) -> Dict[str, Any]:
        self._authorization.verify_dispatch(
            incident_id,
            directive_id,
            order_id,
            operator_badge_id,
            digital_signature,
        )
        with self._lock:
            incident = self.get_incident_by_id(incident_id)
            if not incident:
                raise KeyError(f"Incident '{incident_id}' not found")
            if incident.get("status") == "closed":
                raise RuntimeError("Cannot dispatch a directive for a closed incident")
            directive = next(
                (item for item in incident.get("directives", []) if item.get("id") == directive_id),
                None,
            )
            if not directive:
                raise KeyError(f"Directive '{directive_id}' not found")
            authorized_at = datetime.now(timezone.utc).isoformat()
            dispatch_record = {
                "incidentId": incident_id,
                "directiveId": directive_id,
                "operatorBadgeId": operator_badge_id,
                "digitalSignature": digital_signature,
                "idempotentOrderId": order_id,
                "authorizedAt": authorized_at,
            }
            persisted, created = self._state_store.reserve_dispatch(dispatch_record)
            if not created:
                return {**directive, **{
                    "operatorBadgeId": persisted["operatorBadgeId"],
                    "digitalSignature": persisted["digitalSignature"],
                    "idempotentOrderId": persisted["idempotentOrderId"],
                    "authorizedAt": persisted["authorizedAt"],
                }}
            try:
                updated = self._data_store.dispatch_directive(
                    incident_id, directive_id, dispatch_record
                )
                if not updated:
                    raise PersistenceUnavailable(
                        "dispatch_directive", RuntimeError("repository returned no directive")
                    )
            except Exception:
                self._state_store.delete_dispatch(order_id)
                raise
        self._audit.record_event(
            action="DIRECTIVE_AUTHORIZED_AND_DISPATCHED",
            actor=operator_badge_id,
            resource=f"directive/{directive_id}",
            payload={
                "incidentId": incident_id,
                "directiveId": directive_id,
                "idempotentOrderId": order_id,
            },
            timestamp=authorized_at,
        )
        return updated

    def close_incident(
        self,
        incident_id: str,
        closure_reason: str,
        closure_note: str,
        operator_badge_id: str,
        digital_signature: str,
    ) -> Dict[str, Any]:
        self._authorization.verify_closure(
            incident_id,
            closure_reason,
            closure_note,
            operator_badge_id,
            digital_signature,
        )
        with self._lock:
            incident = self.get_incident_by_id(incident_id)
            if not incident:
                raise KeyError(f"Incident '{incident_id}' not found")
            closed_at = datetime.now(timezone.utc).isoformat()
            closure_record = {
                "incidentId": incident_id,
                "closureReason": closure_reason,
                "closureNote": closure_note,
                "closedAt": closed_at,
                "closedBy": operator_badge_id,
                "digitalSignature": digital_signature,
            }
            persisted, created = self._state_store.save_closure(closure_record)
            if not created:
                return {**incident, **persisted, "status": "closed"}
            try:
                closed = self._data_store.close_incident(incident_id, closure_record)
                if not closed:
                    raise PersistenceUnavailable(
                        "close_incident", RuntimeError("repository returned no incident")
                    )
            except Exception:
                self._state_store.delete_closure(incident_id)
                raise
        self._audit.record_event(
            action="INCIDENT_CLOSED",
            actor=operator_badge_id,
            resource=f"incident/{incident_id}",
            payload={"closureReason": closure_reason, "closureNote": closure_note},
            timestamp=closed_at,
        )
        return closed

incident_service = IncidentDirectiveService()
