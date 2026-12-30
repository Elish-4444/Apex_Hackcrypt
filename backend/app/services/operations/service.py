from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import copy
import logging

from app.services.data_store import store
from app.services.operations.math.pressure_index import compute_pressure_index
from app.services.operations.math.time_to_breach import compute_time_to_breach
from app.services.operations.geographic_service import geographic_service
from app.core.supabase_client import get_supabase_client
from app.services.operations.intelligence import operational_intelligence_service
from app.services.ingestion.connectors.gate_counter import GateCounterConnector

logger = logging.getLogger(__name__)

class OperationsService:
    """
    Operations Domain Service for Vantage.
    Provides live situational read models, computing deterministic Pressure Index (PI),
    Time-to-Breach (TTB), and dynamic sector posture synced with Supabase.
    """

    def __init__(self):
        self._data_store = store
        self._gate_connector = GateCounterConnector()

    def compute_zone_metrics(self, zone: Dict[str, Any], live_heat_index: float = 32.5) -> Dict[str, Any]:
        """Enriches raw zone data with real-time deterministic mathematical indicators."""
        pop = zone.get("estimatedCrowd", 5000)
        safe_cap = zone.get("safeCapacity", 10000)
        surge_cap = zone.get("surgeCapacity", 14000)
        flow_rate = zone.get("flowRate", 120.0)

        # Dynamic inflow/outflow based on current density ratio
        density = zone.get("density", 3.0)
        surge_ratio = max(1.0, density / 3.2)
        inflow = flow_rate * surge_ratio
        outflow = flow_rate * (1.0 / surge_ratio)

        pi_result = compute_pressure_index(
            current_population=pop,
            safe_capacity=safe_cap,
            surge_capacity=surge_cap,
            inflow_rate_per_min=inflow,
            outflow_rate_per_min=outflow,
            heat_index_c=live_heat_index,
            dependency_stress=15.0 if density < 4.0 else 35.0,
        )

        ttb = compute_time_to_breach(
            current_population=pop,
            surge_capacity=surge_cap,
            inflow_rate_per_min=inflow,
            outflow_rate_per_min=outflow,
        )

        enriched = copy.deepcopy(zone)
        enriched["pressureIndex"] = int(round(pi_result["pressureIndex"]))
        enriched["tier"] = pi_result["tier"]
        enriched["timeToBreachMinutes"] = ttb
        enriched["slackCapacity"] = pi_result["slackCapacity"]
        enriched["utilizationPercent"] = pi_result["utilization"]
        return enriched

    def get_snapshot(self) -> Dict[str, Any]:
        raw_snapshot = copy.deepcopy(self._data_store.get_snapshot())
        if not raw_snapshot:
            raw_snapshot = {"zones": [], "summary": {}, "activeResources": {}}

        from app.services.ingestion.service import ingestion_service

        weather_records = ingestion_service.get_latest_records("open_meteo")
        if weather_records:
            weather = weather_records[0]
            raw_snapshot["weather"] = {
                **raw_snapshot.get("weather", {}),
                "temperatureC": weather.get("temperatureC"),
                "apparentTemperatureC": weather.get("apparentTemperatureC"),
                "heatIndexC": weather.get("heatIndexC"),
                "precipitationMm": weather.get("precipitationMm"),
                "weatherCode": weather.get("weatherCode"),
                "windSpeedKmh": weather.get("windSpeedKmh"),
                "observedAt": weather.get("observedAt"),
                "source": "Open-Meteo Forecast API",
                "sourceType": "near_realtime",
            }
        air_quality_records = ingestion_service.get_latest_records("air_quality")
        if air_quality_records:
            raw_snapshot["airQuality"] = dict(air_quality_records[0])

        live_heat_index = raw_snapshot.get("weather", {}).get("heatIndexC", 32.5)

        # Process zones through deterministic math engine with live heat index
        raw_zones = raw_snapshot.get("zones", [])
        gate_result = self._run_gate_snapshot()
        gates_by_zone: Dict[str, List[Dict[str, Any]]] = {}
        for gate in gate_result:
            gates_by_zone.setdefault(gate["zoneId"], []).append(
                {
                    "id": gate["gateId"],
                    "name": gate["gateName"],
                    "status": "Blocked" if gate["turnstileState"] == "blocked" else "Open",
                    "flowRate": gate["netInflowPerMin"],
                    "sourceType": gate["sourceType"],
                }
            )
        computed_zones = []
        for zone in raw_zones:
            enriched = self.compute_zone_metrics(zone, live_heat_index=live_heat_index)
            zone_id = enriched.get("id") or enriched.get("zoneId")
            enriched["gates"] = gates_by_zone.get(zone_id, [])
            enriched["exits"] = self._zone_exits(zone_id)
            computed_zones.append(enriched)
        raw_snapshot["zones"] = computed_zones

        # Recalculate summary totals
        watch = sum(1 for z in computed_zones if z.get("tier") == "watch")
        warning = sum(1 for z in computed_zones if z.get("tier") == "warning")
        critical = sum(1 for z in computed_zones if z.get("tier") == "critical")
        
        pi_values = [z.get("pressureIndex", 0) for z in computed_zones]
        mean_pi = int(round(sum(pi_values) / len(pi_values))) if pi_values else 0

        ttb_values = [z.get("timeToBreachMinutes") for z in computed_zones if z.get("timeToBreachMinutes") is not None]
        earliest_ttb = min(ttb_values) if ttb_values else None

        raw_snapshot["summary"] = {
            "pressureIndex": mean_pi,
            "watchZones": watch,
            "warningZones": warning,
            "criticalZones": critical,
            "earliestTimeToBreachMinutes": earliest_ttb,
            "reachableSlack": sum(z.get("slackCapacity", 0) for z in computed_zones),
        }

        # Backwards-compatibility fields for schemas.operations.OperationsSnapshot
        raw_snapshot["globalCriticality"] = "critical" if critical > 0 else ("warning" if warning > 0 else "normal")
        raw_snapshot["activeSurgeEvents"] = critical + warning
        raw_snapshot["networkPressureIndex"] = mean_pi
        raw_snapshot["meanFlowRate"] = 124.5

        # Persist computed zone states to Supabase zone_states
        client = get_supabase_client()
        if client:
            try:
                for z in computed_zones:
                    zid = z.get("id") or z.get("zoneId")
                    z_res = client.table("zones").select("id").eq("public_id", zid).execute()
                    if z_res.data:
                        client.table("zone_states").insert({
                            "zone_id": z_res.data[0]["id"],
                            "pressure_index": z.get("pressureIndex", 50),
                            "tier": z.get("tier", "normal"),
                            "utilization": z.get("utilizationPercent", 50.0),
                            "trend": 1.05,
                            "forecast": z.get("pressureIndex", 50) * 1.05,
                            "dependency_stress": 20.0,
                            "time_to_breach_minutes": z.get("timeToBreachMinutes"),
                            "slack_capacity": z.get("slackCapacity", 0)
                        }).execute()
            except Exception as e:
                logger.debug(f"Zone states sync to Supabase bypassed: {e}")

        raw_snapshot["timelineHorizons"] = geographic_service.get_simulation_horizons(include_geo=False)
        intelligence = operational_intelligence_service.derive(
            raw_snapshot,
            geographic_service.get_geographic_model(horizon_minutes=0),
        )
        raw_snapshot["derivedAlerts"] = intelligence["alerts"]
        raw_snapshot["recommendations"] = intelligence["recommendations"]
        raw_snapshot["intelligenceGeneratedAt"] = intelligence["generatedAt"]
        # Additive metadata lets clients distinguish configured/simulated inputs
        # from refreshed provider data without changing existing snapshot fields.
        raw_snapshot["sourceContext"] = ingestion_service.get_source_health()
        return raw_snapshot

    def _run_gate_snapshot(self) -> List[Dict[str, Any]]:
        _, records = self._gate_connector.build_records()
        return records

    @staticmethod
    def _zone_exits(zone_id: str | None) -> List[Dict[str, Any]]:
        exits = {
            "zone-ramkund": [
                {
                    "id": "exit-ramkund-east",
                    "name": "Ramkund East Exit",
                    "status": "Needs checking",
                    "checkedBy": None,
                    "sourceType": "simulated",
                }
            ],
            "zone-nashik-road": [
                {
                    "id": "exit-station-south",
                    "name": "Station South Exit",
                    "status": "Needs checking",
                    "checkedBy": None,
                    "sourceType": "simulated",
                }
            ],
        }
        return exits.get(zone_id or "", [])

    def get_zones(self) -> List[Dict[str, Any]]:
        snapshot = self.get_snapshot()
        return snapshot.get("zones", [])

    def get_zone(self, zone_id: str) -> Optional[Dict[str, Any]]:
        for z in self.get_zones():
            if z.get("id") == zone_id or z.get("zoneId") == zone_id:
                return z
        return None

    def get_timeline_horizons(self, include_geo: bool = False) -> List[Dict[str, Any]]:
        return geographic_service.get_simulation_horizons(include_geo=include_geo)

    def get_geographic_model(self, horizon_minutes: int = 0) -> Dict[str, Any]:
        return geographic_service.get_geographic_model(horizon_minutes=horizon_minutes)

    def get_intelligence(self) -> Dict[str, Any]:
        snapshot = self.get_snapshot()
        return {
            "generatedAt": snapshot["intelligenceGeneratedAt"],
            "alerts": snapshot["derivedAlerts"],
            "recommendations": snapshot["recommendations"],
        }

operations_service = OperationsService()
