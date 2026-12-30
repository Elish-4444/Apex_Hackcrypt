from copy import deepcopy
from typing import Any, Dict, List, Protocol


class OperationsRepository(Protocol):
    def get_alerts(self) -> List[Dict[str, Any]]: ...
    def get_alert_by_id(self, alert_id: str) -> Dict[str, Any] | None: ...
    def update_alert_status(self, alert_id: str, status: str) -> Dict[str, Any]: ...
    def get_resources(self) -> List[Dict[str, Any]]: ...
    def get_resource_by_id(self, resource_id: str) -> Dict[str, Any] | None: ...
    def update_resource(self, resource_id: str, changes: Dict[str, Any]) -> Dict[str, Any]: ...


class InMemoryOperationsRepository:
    def __init__(self, alerts=None, resources=None, incidents=None) -> None:
        self._alerts = {item["id"]: deepcopy(item) for item in alerts or []}
        self._resources = {item["id"]: deepcopy(item) for item in resources or []}
        self._incidents = {item["id"]: deepcopy(item) for item in incidents or []}

    def get_alerts(self):
        return deepcopy(list(self._alerts.values()))

    def get_alert_by_id(self, alert_id):
        value = self._alerts.get(alert_id)
        return deepcopy(value) if value else None

    def update_alert_status(self, alert_id, status):
        if alert_id not in self._alerts:
            return None
        self._alerts[alert_id]["status"] = status
        return deepcopy(self._alerts[alert_id])

    def get_resources(self):
        return deepcopy(list(self._resources.values()))

    def get_resource_by_id(self, resource_id):
        value = self._resources.get(resource_id)
        return deepcopy(value) if value else None

    def update_resource(self, resource_id, changes):
        if resource_id not in self._resources:
            return None
        self._resources[resource_id].update(deepcopy(changes))
        return deepcopy(self._resources[resource_id])

    def get_incidents(self):
        return deepcopy(list(self._incidents.values()))

    def get_incident_by_id(self, incident_id):
        value = self._incidents.get(incident_id)
        return deepcopy(value) if value else None

    def create_incident(self, incident):
        stored = deepcopy(incident)
        self._incidents[stored["id"]] = stored
        return deepcopy(stored)

    def toggle_directive(self, incident_id, directive_id, milestone_checked, status):
        incident = self._incidents.get(incident_id)
        if not incident:
            return None
        for directive in incident.get("directives", []):
            if directive.get("id") == directive_id:
                if milestone_checked is not None:
                    directive["milestoneChecked"] = milestone_checked
                if status is not None:
                    directive["status"] = status
                return deepcopy(directive)
        return None

    def dispatch_directive(self, incident_id, directive_id, authorization):
        incident = self._incidents.get(incident_id)
        if not incident:
            return None
        for directive in incident.get("directives", []):
            if directive.get("id") == directive_id:
                directive.update(deepcopy(authorization))
                directive["status"] = "dispatched"
                return deepcopy(directive)
        return None

    def close_incident(self, incident_id, closure):
        incident = self._incidents.get(incident_id)
        if not incident:
            return None
        incident.update(deepcopy(closure))
        incident["status"] = "closed"
        return deepcopy(incident)
