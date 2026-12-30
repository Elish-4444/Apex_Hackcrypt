from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import copy

from app.services.data_store import store
from app.core.audit import audit_ledger
from app.core.errors import PersistenceUnavailable

class ResourceDispatchService:
    """
    Workforce, Fleet & Resource Dispatch Service for Vantage.
    Orchestrates inter-agency resource movements (police, traffic, medical, transit).
    Guarantees strict state transitions (staged, en_route, active, resting)
    and immutable cryptographic audit logging.
    """

    ALLOWED_STATUSES = {"staged", "en_route", "active", "resting"}

    def __init__(self, repository=store, audit=audit_ledger):
        self._data_store = repository
        self._audit = audit

    def get_resources(
        self,
        agency: Optional[str] = None,
        status: Optional[str] = None,
        zone_id: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        resources = self._data_store.get_resources()
        if agency:
            resources = [r for r in resources if r.get("agency") == agency or r.get("type") == agency]
        if status:
            resources = [r for r in resources if r.get("status") == status]
        if zone_id:
            resources = [r for r in resources if r.get("assignedZoneId") == zone_id]
        return resources

    def get_resource_by_id(self, resource_id: str) -> Optional[Dict[str, Any]]:
        return self._data_store.get_resource_by_id(resource_id)

    def dispatch_resource(
        self,
        resource_id: str,
        assigned_zone_id: Optional[str] = None,
        assigned_zone_name: Optional[str] = None,
        status: Optional[str] = None,
        actor: str = "Duty Commander"
    ) -> Dict[str, Any]:
        unit = self.get_resource_by_id(resource_id)
        if not unit:
            raise KeyError(f"Resource unit '{resource_id}' not found.")

        if status and status not in self.ALLOWED_STATUSES:
            raise ValueError(
                f"Invalid resource status '{status}'. Permitted statuses: {sorted(list(self.ALLOWED_STATUSES))}."
            )

        update_payload: Dict[str, Any] = {}
        if status is not None:
            update_payload["status"] = status
        if assigned_zone_id is not None:
            update_payload["assignedZoneId"] = assigned_zone_id
        if assigned_zone_name is not None:
            update_payload["assignedZoneName"] = assigned_zone_name

        updated = self._data_store.update_resource(resource_id, update_payload)
        if updated is None:
            raise PersistenceUnavailable(
                "update_resource",
                RuntimeError("repository returned no persisted resource"),
            )

        # Log cryptographic audit event
        self._audit.record_event(
            action="RESOURCE_DISPATCH_UPDATE",
            actor=actor,
            resource=f"resource/{resource_id}",
            payload={
                "resourceId": resource_id,
                "callsign": unit.get("callsign"),
                "agency": unit.get("agency"),
                "oldStatus": unit.get("status"),
                "newStatus": updated.get("status"),
                "assignedZoneId": updated.get("assignedZoneId"),
                "assignedZoneName": updated.get("assignedZoneName"),
            }
        )

        return updated

resource_service = ResourceDispatchService()
