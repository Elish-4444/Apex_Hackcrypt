import hashlib
from datetime import datetime, timezone
from typing import Any


class OperationalIntelligenceService:
    """Derive explainable alerts and advisory actions from one operating state."""

    @staticmethod
    def _alert_id(code: str, subject_id: str) -> str:
        digest = hashlib.sha256(f"{code}:{subject_id}".encode("utf-8")).hexdigest()[:10]
        return f"DRV-{digest.upper()}"

    @staticmethod
    def _recommendations(alerts: list[dict[str, Any]]) -> list[dict[str, Any]]:
        codes = {alert["code"] for alert in alerts}
        recommendations: list[dict[str, Any]] = []
        if codes & {"crowd_capacity_exceeded", "crowd_breach_imminent", "crowd_near_capacity"}:
            recommendations.append(
                {
                    "priority": "immediate" if codes & {"crowd_capacity_exceeded", "crowd_breach_imminent"} else "high",
                    "action": "Verify and open crowd dispersal routes",
                    "reason": "Crowd utilization requires reducing net inflow and using only checked capacity.",
                    "routeVerificationRequired": True,
                    "sourceType": "derived",
                }
            )
        if "mobility_gridlock_risk" in codes:
            recommendations.append(
                {
                    "priority": "immediate",
                    "action": "Protect an emergency corridor and stage traffic diversions",
                    "reason": "Road congestion may obstruct emergency access and crowd dispersal.",
                    "routeVerificationRequired": True,
                    "sourceType": "derived",
                }
            )
        if not recommendations:
            recommendations.append(
                {
                    "priority": "watch",
                    "action": "Continue monitoring crowd flow and source freshness",
                    "reason": "No derived operating threshold currently requires intervention.",
                    "routeVerificationRequired": False,
                    "sourceType": "derived",
                }
            )
        return recommendations

    def derive(
        self, snapshot: dict[str, Any], geographic_model: dict[str, Any]
    ) -> dict[str, Any]:
        alerts: list[dict[str, Any]] = []
        for zone in snapshot.get("zones", []):
            zone_id = str(zone.get("id") or zone.get("zoneId") or "unknown-zone")
            zone_name = str(zone.get("name") or zone_id)
            utilization = float(zone.get("utilizationPercent") or 0.0)
            ttb_value = zone.get("timeToBreachMinutes")
            ttb = int(ttb_value) if ttb_value is not None else None
            is_exceeded = utilization >= 100.0
            is_imminent = not is_exceeded and ttb is not None and ttb <= 10
            is_warning = utilization >= 85.0 or (ttb is not None and ttb <= 20)
            if not is_exceeded and not is_imminent and not is_warning:
                continue
            code = (
                "crowd_capacity_exceeded"
                if is_exceeded
                else "crowd_breach_imminent"
                if is_imminent
                else "crowd_near_capacity"
            )
            if is_exceeded:
                time_copy = (
                    f" About {ttb} min left (estimate)." if ttb is not None else ""
                )
                message = f"Very crowded. Above the safe limit.{time_copy}"
            elif is_imminent:
                message = f"Crowd may reach the critical level. About {ttb} min left (estimate)."
            else:
                time_copy = (
                    f" About {ttb} min left (estimate)." if ttb is not None else ""
                )
                message = f"Crowd is near the safe limit.{time_copy}"
            alerts.append(
                {
                    "id": self._alert_id(code, zone_id),
                    "code": code,
                    "severity": "critical" if is_exceeded or is_imminent else "warning",
                    "status": "open",
                    "title": "Crowd pressure requires review",
                    "message": message,
                    "zoneId": zone_id,
                    "zoneName": zone_name,
                    "sourceType": "derived",
                    "evidence": {
                        "utilizationPercent": round(utilization, 1),
                        "timeToBreachMinutes": ttb,
                    },
                }
            )

        routes = geographic_model.get("trafficRoutes", {}).get("features", [])
        for route in routes:
            properties = route.get("properties", {})
            congestion = float(properties.get("congestionPercent") or 0.0)
            if congestion < 85.0:
                continue
            route_id = str(route.get("id") or properties.get("id") or "unknown-route")
            road_name = str(properties.get("roadName") or route_id)
            alerts.append(
                {
                    "id": self._alert_id("mobility_gridlock_risk", route_id),
                    "code": "mobility_gridlock_risk",
                    "severity": "critical" if congestion >= 90.0 else "warning",
                    "status": "open",
                    "title": "Road access requires review",
                    "message": f"{road_name} is {int(round(congestion))}% congested. Emergency access may be affected.",
                    "routeId": route_id,
                    "sourceType": "derived",
                    "evidence": {"congestionPercent": round(congestion, 1)},
                }
            )
        alerts.sort(key=lambda item: (item["id"], item["code"]))
        return {
            "generatedAt": datetime.now(timezone.utc).isoformat(),
            "alerts": alerts,
            "recommendations": self._recommendations(alerts),
        }


operational_intelligence_service = OperationalIntelligenceService()
