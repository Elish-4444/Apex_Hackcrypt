from typing import Dict, Any, List, Optional
import copy
import json
import logging
from pathlib import Path

from app.schemas.operations import VantageGeographicModel, SimulationHorizon

logger = logging.getLogger(__name__)

class GeographicService:
    """
    Geospatial Telemetry & Simulation Service for Vantage.
    Synthesizes genuine Nashik Geographic Models (OpenStreetMap, OSRM routes)
    and evaluates deterministic forward simulation horizons (T+0, T+15, T+30, T+45, T+60).
    """

    def __init__(self):
        self._spatial_data_path = Path(__file__).resolve().parent.parent.parent.parent / "data" / "geo" / "nashik_spatial.json"
        self._cached_base_model: Optional[Dict[str, Any]] = None

    def get_base_spatial_model(self) -> Dict[str, Any]:
        """Loads and caches the Nashik geographic baseline."""
        if self._cached_base_model is not None:
            return copy.deepcopy(self._cached_base_model)

        if self._spatial_data_path.exists():
            try:
                with open(self._spatial_data_path, "r", encoding="utf-8") as f:
                    self._cached_base_model = json.load(f)
                    return copy.deepcopy(self._cached_base_model)
            except Exception as e:
                logger.error(f"Failed to load nashik_spatial.json: {e}")

        # In case the spatial file is absent, construct a minimal valid GeoJSON model
        return {
            "crowdClusters": {"type": "FeatureCollection", "features": []},
            "crowdHeatPoints": [],
            "trafficRoutes": {"type": "FeatureCollection", "features": []},
            "publicCameras": {"type": "FeatureCollection", "features": []},
            "accommodations": {"type": "FeatureCollection", "features": []},
            "hospitals": {"type": "FeatureCollection", "features": []},
            "resources": {"type": "FeatureCollection", "features": []},
        }

    def get_geographic_model(self, horizon_minutes: int = 0) -> Dict[str, Any]:
        """
        Dynamically projects spatial telemetry (crowd heat points, cluster populations,
        arterial road congestion, and facility stress) for a given simulation horizon.
        """
        model = self.get_base_spatial_model()
        h = max(0, horizon_minutes)

        # 1. Horizon-specific multiplier curves
        if h <= 0:
            crowd_mult = 1.0
            heat_mult = 1.0
            rd12_cong = 86
            rd12_tier = "severe"
            rd12_corridor = "at_risk"
            rd12_buses = 17
            bridge_cong = 48
            bridge_tier = "moderate"
            green_cong = 15
        elif h <= 15:
            # Escalation to initial critical breach
            ratio = h / 15.0
            crowd_mult = 1.0 + (0.217 * ratio)  # ~1.22 at 15
            heat_mult = 1.0 + (0.20 * ratio)
            rd12_cong = int(round(86 + (8 * ratio)))  # 94%
            rd12_tier = "severe"
            rd12_corridor = "blocked"
            rd12_buses = int(round(17 + (7 * ratio)))  # 24 buses
            bridge_cong = int(round(48 + (14 * ratio)))  # 62%
            bridge_tier = "moderate"
            green_cong = int(round(15 + (3 * ratio)))  # 18%
        elif h <= 30:
            # Peak ritual wave / Shahi Snan climax
            ratio = (h - 15.0) / 15.0
            crowd_mult = 1.217 + (0.201 * ratio)  # ~1.42 at 30
            heat_mult = 1.20 + (0.15 * ratio)    # ~1.35 at 30
            rd12_cong = int(round(94 - (12 * ratio)))  # 82% as diversion takes effect
            rd12_tier = "heavy"
            rd12_corridor = "at_risk"
            rd12_buses = int(round(24 - (6 * ratio)))
            bridge_cong = int(round(62 + (16 * ratio)))  # 78% peak diversion
            bridge_tier = "heavy"
            green_cong = int(round(18 + (6 * ratio)))  # 24%
        elif h <= 45:
            # Egress wave toward transit corridors
            ratio = (h - 30.0) / 15.0
            crowd_mult = 1.418 - (0.07 * ratio)  # ~1.35 at 45
            heat_mult = 1.35 - (0.20 * ratio)    # ~1.15 at 45
            rd12_cong = int(round(82 - (18 * ratio)))  # 64%
            rd12_tier = "moderate"
            rd12_corridor = "open"
            rd12_buses = int(round(18 - (10 * ratio)))
            bridge_cong = int(round(78 - (26 * ratio)))  # 52%
            bridge_tier = "moderate"
            green_cong = int(round(24 - (5 * ratio)))  # 19%
        else:
            # Stabilization / Dispersal
            ratio = min(1.0, (h - 45.0) / 15.0)
            crowd_mult = 1.348 - (0.25 * ratio)  # ~1.10 at 60
            heat_mult = 1.15 - (0.25 * ratio)    # ~0.90 at 60
            rd12_cong = max(35, int(round(64 - (24 * ratio))))  # 40%
            rd12_tier = "moderate" if rd12_cong > 45 else "free"
            rd12_corridor = "open"
            rd12_buses = max(0, int(round(8 - (6 * ratio))))
            bridge_cong = max(25, int(round(52 - (22 * ratio))))  # 30%
            bridge_tier = "free"
            green_cong = max(10, int(round(19 - (4 * ratio))))  # 15%

        # 2. Update Crowd Heat Points
        if "crowdHeatPoints" in model and isinstance(model["crowdHeatPoints"], list):
            adjusted_heat = []
            for pt in model["crowdHeatPoints"]:
                base_w = float(pt.get("weight", 50))
                # Tapovan points buffer crowds during later horizons
                pos = pt.get("position", [0, 0])
                is_tapovan = (pos[1] > 20.04)
                if is_tapovan and h >= 30:
                    scaled_w = min(100, int(round(base_w * (1.0 + (0.45 * (h / 60.0))))))
                else:
                    scaled_w = min(100, max(5, int(round(base_w * heat_mult))))
                adjusted_heat.append({
                    "position": pos,
                    "weight": scaled_w
                })
            model["crowdHeatPoints"] = adjusted_heat

        # 3. Update Crowd Clusters
        if "crowdClusters" in model and "features" in model["crowdClusters"]:
            for feat in model["crowdClusters"]["features"]:
                props = feat.get("properties", {})
                cid = props.get("id")
                base_pop = props.get("estimatedPopulation", 10000)

                if cid == "zone-ramkund":
                    adj_pop = int(round(18400 * crowd_mult))
                    props["estimatedPopulation"] = adj_pop
                    props["density"] = "critical" if adj_pop >= 18000 else ("severe" if adj_pop >= 15000 else "high")
                    props["growthRatePercent"] = round(22.0 * (1.0 - (h / 60.0)), 1)
                    props["growthRate"] = f"{'+' if props['growthRatePercent'] >= 0 else ''}{props['growthRatePercent']}% / 15 min"
                    props["timeToCriticalMinutes"] = max(0, 11 - h) if h < 11 else (0 if h <= 35 else min(120, (h - 35) * 3))
                    if h >= 15 and h <= 35:
                        props["forecastSummary"] = "Critical capacity breach in progress; pedestrian spillover on Road 12 requires immediate barrier split."
                    elif h > 35:
                        props["forecastSummary"] = "Egress wave stabilizing sacred basin; crowd dissipating into secondary transit routes."
                elif cid == "zone-rail":
                    # Railway surge peaks slightly after Ramkund
                    rail_factor = 1.0 + (0.19 * (h / 30.0)) if h <= 30 else 1.19 - (0.22 * ((h - 30) / 30.0))
                    props["estimatedPopulation"] = int(round(base_pop * rail_factor))
                    props["timeToCriticalMinutes"] = max(5, 42 - int(h * 0.7))
                elif cid == "zone-tapovan":
                    # Tapovan absorbs diverted crowds over time
                    tap_factor = 1.0 + (0.47 * (h / 60.0))
                    props["estimatedPopulation"] = int(round(base_pop * tap_factor))
                    props["timeToCriticalMinutes"] = max(30, 120 - h)

        # 4. Update Traffic Routes
        if "trafficRoutes" in model and "features" in model["trafficRoutes"]:
            for feat in model["trafficRoutes"]["features"]:
                props = feat.get("properties", {})
                rid = props.get("id")
                if rid == "route-road-12":
                    props["congestionPercent"] = rd12_cong
                    props["congestionLevel"] = rd12_tier
                    props["emergencyCorridorStatus"] = rd12_corridor
                    props["delayedBusesCount"] = rd12_buses
                elif rid == "route-old-bridge-split":
                    props["congestionPercent"] = bridge_cong
                    props["congestionLevel"] = bridge_tier
                elif rid == "route-emergency-corridor":
                    props["congestionPercent"] = green_cong
                    props["emergencyCorridorStatus"] = "open"

        # 5. Update Public Cameras
        if "publicCameras" in model and "features" in model["publicCameras"]:
            for feat in model["publicCameras"]["features"]:
                props = feat.get("properties", {})
                base_count = props.get("currentPedestrianCount", 3000)
                props["currentPedestrianCount"] = int(round(base_count * crowd_mult))
                # Crowd flow velocity slows during peak congestion
                base_spd = props.get("crowdFlowSpeedKmh", 1.2)
                props["crowdFlowSpeedKmh"] = round(max(0.4, base_spd * (1.0 / max(1.0, (crowd_mult - 0.2)))), 1)

        # 6. Update Accommodations
        if "accommodations" in model and "features" in model["accommodations"]:
            for feat in model["accommodations"]["features"]:
                props = feat.get("properties", {})
                tot_beds = props.get("totalBeds", 300)
                # As horizon progresses, occupancy rises then plateaus
                occupancy_ratio = min(0.98, 0.75 + (0.18 * (h / 60.0)))
                props["occupiedBeds"] = int(round(tot_beds * occupancy_ratio))
                props["availableBeds"] = max(2, tot_beds - props["occupiedBeds"])

        # 7. Update Hospitals
        if "hospitals" in model and "features" in model["hospitals"]:
            for feat in model["hospitals"]["features"]:
                props = feat.get("properties", {})
                tot_beds = props.get("emergencyCapacityBeds", 50)
                hosp_ratio = min(0.95, 0.60 + (0.25 * (h / 30.0) if h <= 30 else 0.85 - (0.10 * ((h - 30) / 30.0))))
                props["occupiedEmergencyBeds"] = int(round(tot_beds * hosp_ratio))

        # 8. Update Response Resources
        if "resources" in model and "features" in model["resources"]:
            for feat in model["resources"]["features"]:
                props = feat.get("properties", {})
                rid = props.get("id")
                if rid == "res-barricade-bridge":
                    # Standby barrier force deploys when horizon >= 15m
                    props["availability"] = "deployed" if h >= 15 else "standby"
                    props["deploymentTimeMinutes"] = 0 if h >= 15 else 3

        return model

    def get_simulation_horizons(self, include_geo: bool = False) -> List[Dict[str, Any]]:
        """
        Returns the structured 5 simulation horizons (0, 15, 30, 45, 60 minutes)
        aligned with both PRD § 22 and legacy component contracts.
        """
        raw_steps = [
            {
                "id": "horizon-0",
                "horizonMinutes": 0,
                "label": "NOW",
                "timeLabel": "T+0m",
                "minutesOffset": 0,
                "summary": "Live observed condition: Ramkund at critical threshold with 11m to safe capacity breach. Road 12 at 86% congestion.",
                "estimatedTotalCrowd": 18400,
                "predictedCrowd": 18400,
                "projectedCrowd": 18400,
                "criticalZonesCount": 1,
                "trafficCongestion": "severe",
                "trafficImpact": "High",
                "emergencyAccess": "at_risk",
                "visitorDemandBeds": 8400,
                "usableBedsSupply": 8380,
                "projectedShortageBeds": 20,
                "projectedPressureIndex": 72,
                "tier": "warning",
            },
            {
                "id": "horizon-15",
                "horizonMinutes": 15,
                "label": "+15m",
                "timeLabel": "T+15m",
                "minutesOffset": 15,
                "summary": "Crowd expanding toward Road 12. Pedestrian spillover onto main vehicular corridor. 17 buses halted.",
                "estimatedTotalCrowd": 22400,
                "predictedCrowd": 22400,
                "projectedCrowd": 22400,
                "criticalZonesCount": 2,
                "trafficCongestion": "severe",
                "trafficImpact": "Severe",
                "emergencyAccess": "blocked",
                "visitorDemandBeds": 9200,
                "usableBedsSupply": 8380,
                "projectedShortageBeds": 820,
                "projectedPressureIndex": 78,
                "tier": "critical",
            },
            {
                "id": "horizon-30",
                "horizonMinutes": 30,
                "label": "+30m",
                "timeLabel": "T+30m",
                "minutesOffset": 30,
                "summary": "Peak Snan ritual wave. Secondary Old Bridge pedestrian split active; traffic diversion stabilizing Road 12.",
                "estimatedTotalCrowd": 26100,
                "predictedCrowd": 26100,
                "projectedCrowd": 26100,
                "criticalZonesCount": 2,
                "trafficCongestion": "heavy",
                "trafficImpact": "Severe",
                "emergencyAccess": "at_risk",
                "visitorDemandBeds": 9800,
                "usableBedsSupply": 9100,
                "projectedShortageBeds": 700,
                "projectedPressureIndex": 85,
                "tier": "critical",
            },
            {
                "id": "horizon-45",
                "horizonMinutes": 45,
                "label": "+45m",
                "timeLabel": "T+45m",
                "minutesOffset": 45,
                "summary": "Bathing cycle conclusion begins; egress wave concentrates toward railway artery and Gangapur lodging belt.",
                "estimatedTotalCrowd": 24800,
                "predictedCrowd": 24800,
                "projectedCrowd": 24800,
                "criticalZonesCount": 1,
                "trafficCongestion": "moderate",
                "trafficImpact": "High",
                "emergencyAccess": "open",
                "visitorDemandBeds": 9400,
                "usableBedsSupply": 9350,
                "projectedShortageBeds": 50,
                "projectedPressureIndex": 82,
                "tier": "critical",
            },
            {
                "id": "horizon-60",
                "horizonMinutes": 60,
                "label": "+60m",
                "timeLabel": "T+60m",
                "minutesOffset": 60,
                "summary": "Dispersal phase into accommodation belts and transit terminals.",
                "estimatedTotalCrowd": 20200,
                "predictedCrowd": 20200,
                "projectedCrowd": 20200,
                "criticalZonesCount": 0,
                "trafficCongestion": "moderate",
                "trafficImpact": "Moderate",
                "emergencyAccess": "open",
                "visitorDemandBeds": 8600,
                "usableBedsSupply": 9500,
                "projectedShortageBeds": 0,
                "projectedPressureIndex": 74,
                "tier": "warning",
            },
        ]

        horizons = []
        for step in raw_steps:
            h_data = copy.deepcopy(step)
            if include_geo:
                h_data["geographicData"] = self.get_geographic_model(step["horizonMinutes"])
            horizons.append(h_data)

        return horizons

geographic_service = GeographicService()
