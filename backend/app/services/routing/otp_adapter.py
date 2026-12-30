import math
import time
import os
import json
import logging
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timezone
import httpx

logger = logging.getLogger(__name__)

ROAD_NETWORK_CACHE = None

def get_road_network() -> Dict[str, List[List[float]]]:
    global ROAD_NETWORK_CACHE
    if ROAD_NETWORK_CACHE is not None:
        return ROAD_NETWORK_CACHE
    data_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "osrm-routes.json")
    if os.path.exists(data_path):
        try:
            with open(data_path, "r", encoding="utf-8") as f:
                ROAD_NETWORK_CACHE = json.load(f)
                return ROAD_NETWORK_CACHE
        except Exception as e:
            logger.warning(f"Could not load osrm-routes.json: {e}")
    return {}

def snap_to_road_network(from_lat: float, from_lon: float, to_lat: float, to_lon: float) -> List[List[float]]:
    routes = get_road_network()
    if not routes:
        mid_lat = (from_lat + to_lat) / 2.0 + 0.0005
        mid_lon = (from_lon + to_lon) / 2.0 + 0.0003
        return [
            [round(from_lon, 6), round(from_lat, 6)],
            [round(mid_lon, 6), round(mid_lat, 6)],
            [round(to_lon, 6), round(to_lat, 6)]
        ]

    best_path = None
    best_dist = float("inf")

    for name, pts in routes.items():
        if len(pts) < 5:
            continue
        i_min = min(range(len(pts)), key=lambda i: (pts[i][0] - from_lon) ** 2 + (pts[i][1] - from_lat) ** 2)
        j_min = min(range(len(pts)), key=lambda j: (pts[j][0] - to_lon) ** 2 + (pts[j][1] - to_lat) ** 2)
        d_orig = math.sqrt((pts[i_min][0] - from_lon) ** 2 + (pts[i_min][1] - from_lat) ** 2)
        d_dest = math.sqrt((pts[j_min][0] - to_lon) ** 2 + (pts[j_min][1] - to_lat) ** 2)
        total_snap = d_orig + d_dest
        
        if total_snap < best_dist and abs(i_min - j_min) >= 3:
            best_dist = total_snap
            if i_min <= j_min:
                best_path = pts[i_min : j_min + 1]
            else:
                best_path = list(reversed(pts[j_min : i_min + 1]))

    if best_path and len(best_path) >= 3:
        coords = [[round(from_lon, 6), round(from_lat, 6)]]
        for p in best_path:
            coords.append([round(p[0], 6), round(p[1], 6)])
        coords.append([round(to_lon, 6), round(to_lat, 6)])
        return coords

    mid_lat = (from_lat + to_lat) / 2.0 + 0.0005
    mid_lon = (from_lon + to_lon) / 2.0 + 0.0003
    return [
        [round(from_lon, 6), round(from_lat, 6)],
        [round(mid_lon, 6), round(mid_lat, 6)],
        [round(to_lon, 6), round(to_lat, 6)]
    ]


def haversine_distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Computes great-circle distance between two GPS coordinates in meters."""
    R = 6371000.0  # Earth radius in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = math.sin(delta_phi / 2.0) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c


class OpenTripPlannerAdapter:
    """
    OpenTripPlanner (OTP 2.x) Multimodal Routing Adapter for Vantage (OSS-01, FR-OPT-02, FR-ATT-03).
    Interfaces with OTP2 GraphQL endpoint for pedestrian, bus, and multimodal travel plans.
    Includes automatic caching and seamless fallback to spatial Haversine modeling when OTP2 is offline.
    """

    def __init__(self, base_url: str = "http://localhost:8080/otp/routers/default/index/graphql", timeout_seconds: float = 1.0):
        self.base_url = base_url
        self.timeout_seconds = timeout_seconds
        self._cache: Dict[str, Dict[str, Any]] = {}
        self._last_failed_at: float = 0.0
        self._circuit_break_duration: float = 15.0

    def _cache_key(self, from_lat: float, from_lon: float, to_lat: float, to_lon: float, modes: str) -> str:
        return f"{round(from_lat, 4)}:{round(from_lon, 4)}->{round(to_lat, 4)}:{round(to_lon, 4)}:{modes}"

    async def check_health(self) -> Dict[str, Any]:
        """Checks if the OTP2 service is reachable and responsive."""
        try:
            async with httpx.AsyncClient(trust_env=False, timeout=1.0) as client:
                query = "{ agency { id name } }"
                resp = await client.post(self.base_url, json={"query": query})
                if resp.status_code == 200:
                    self._last_failed_at = 0.0
                    return {
                        "status": "HEALTHY",
                        "service": "OpenTripPlanner 2.x",
                        "endpoint": self.base_url,
                        "degraded": False
                    }
                return {
                    "status": "DEGRADED",
                    "httpCode": resp.status_code,
                    "service": "OpenTripPlanner 2.x",
                    "degraded": True
                }
        except Exception as e:
            self._last_failed_at = time.time()
            return {
                "status": "UNREACHABLE",
                "detail": str(e),
                "service": "OpenTripPlanner 2.x",
                "degraded": True
            }

    def _compute_spatial_fallback(
        self,
        from_lat: float,
        from_lon: float,
        to_lat: float,
        to_lon: float,
        dist_m: float,
        cache_k: str
    ) -> Dict[str, Any]:
        """Deterministic Spatial Fallback (Spec §3.3) aligned to real road network."""
        walking_speed_mps = 1.2
        walk_time_s = int(dist_m / walking_speed_mps)

        # Snap trajectory to real asphalt road network coordinates
        coordinates = snap_to_road_network(from_lat, from_lon, to_lat, to_lon)
        mid_lat = round((from_lat + to_lat) / 2.0, 6)
        mid_lon = round((from_lon + to_lon) / 2.0, 6)

        if dist_m > 1200:
            access_walk_m = 300.0
            transit_m = dist_m - 500.0
            egress_walk_m = 200.0
            transit_speed_mps = 5.5
            wait_time_s = 240
            bus_time_s = int(transit_m / transit_speed_mps)
            total_duration_s = int(access_walk_m / walking_speed_mps) + wait_time_s + bus_time_s + int(egress_walk_m / walking_speed_mps)

            legs = [
                {
                    "mode": "WALK",
                    "distance": access_walk_m,
                    "duration": int(access_walk_m / walking_speed_mps),
                    "from": {"name": "Origin Point", "lat": from_lat, "lon": from_lon},
                    "to": {"name": "Citilinc Feeder Stop", "lat": mid_lat, "lon": mid_lon}
                },
                {
                    "mode": "BUS",
                    "distance": transit_m,
                    "duration": bus_time_s,
                    "from": {"name": "Citilinc Feeder Stop", "lat": mid_lat, "lon": mid_lon},
                    "to": {"name": "Transit Destination Hub", "lat": mid_lat, "lon": mid_lon}
                },
                {
                    "mode": "WALK",
                    "distance": egress_walk_m,
                    "duration": int(egress_walk_m / walking_speed_mps),
                    "from": {"name": "Transit Destination Hub", "lat": mid_lat, "lon": mid_lon},
                    "to": {"name": "Destination Point", "lat": to_lat, "lon": to_lon}
                }
            ]
            final_duration_s = total_duration_s
            walk_distance = access_walk_m + egress_walk_m
        else:
            final_duration_s = walk_time_s
            walk_distance = dist_m
            legs = [{
                "mode": "WALK",
                "distance": dist_m,
                "duration": walk_time_s,
                "from": {"name": "Origin Point", "lat": from_lat, "lon": from_lon},
                "to": {"name": "Destination Point", "lat": to_lat, "lon": to_lon}
            }]

        fallback_result = {
            "status": "SUCCESS",
            "source": "ESTIMATED_HAVERSINE_FALLBACK",
            "degraded": True,
            "durationSeconds": final_duration_s,
            "durationMinutes": round(final_duration_s / 60.0, 1),
            "walkDistanceMeters": round(walk_distance, 1),
            "straightLineDistanceMeters": round(dist_m, 1),
            "legsCount": len(legs),
            "legs": legs,
            "coordinates": coordinates,
            "plannedAt": datetime.now(timezone.utc).isoformat()
        }
        self._cache[cache_k] = fallback_result
        return fallback_result

    async def plan_itinerary(
        self,
        from_lat: float,
        from_lon: float,
        to_lat: float,
        to_lon: float,
        modes: str = "WALK,TRANSIT"
    ) -> Dict[str, Any]:
        """
        Plans multimodal trip itinerary between two coordinates.
        Queries OTP2 GraphQL planConnection if reachable, falls back to deterministic model if unavailable.
        """
        cache_k = self._cache_key(from_lat, from_lon, to_lat, to_lon, modes)
        if cache_k in self._cache:
            return self._cache[cache_k]

        dist_m = haversine_distance_meters(from_lat, from_lon, to_lat, to_lon)

        # Circuit breaker check: if recently failed, jump straight to fallback
        import time as _t
        if _t.time() - self._last_failed_at < self._circuit_break_duration:
            return self._compute_spatial_fallback(from_lat, from_lon, to_lat, to_lon, dist_m, cache_k)

        # Attempt OTP2 GraphQL query
        graphql_query = """
        query PlanTrip($fromLat: Float!, $fromLon: Float!, $toLat: Float!, $toLon: Float!) {
          planConnection(
            origin: { location: { coordinate: { latitude: $fromLat, longitude: $fromLon } } }
            destination: { location: { coordinate: { latitude: $toLat, longitude: $toLon } } }
          ) {
            edges {
              node {
                itineraries {
                  duration
                  walkDistance
                  legs {
                    mode
                    distance
                    duration
                    from { name }
                    to { name }
                  }
                }
              }
            }
          }
        }
        """
        variables = {
            "fromLat": from_lat,
            "fromLon": from_lon,
            "toLat": to_lat,
            "toLon": to_lon
        }

        try:
            async with httpx.AsyncClient(trust_env=False, timeout=self.timeout_seconds) as client:
                resp = await client.post(self.base_url, json={"query": graphql_query, "variables": variables})
                if resp.status_code == 200:
                    data = resp.json().get("data", {})
                    edges = data.get("planConnection", {}).get("edges", [])
                    if edges:
                        first_node = edges[0].get("node", {})
                        itins = first_node.get("itineraries", [])
                        if itins:
                            best = itins[0]
                            result = {
                                "status": "SUCCESS",
                                "source": "OTP2_GRAPHQL",
                                "degraded": False,
                                "durationSeconds": best.get("duration", int(dist_m / 1.2)),
                                "durationMinutes": round(best.get("duration", int(dist_m / 1.2)) / 60.0, 1),
                                "walkDistanceMeters": round(best.get("walkDistance", dist_m), 1),
                                "straightLineDistanceMeters": round(dist_m, 1),
                                "legsCount": len(best.get("legs", [])),
                                "legs": best.get("legs", []),
                                "coordinates": [
                                    [round(from_lon, 6), round(from_lat, 6)],
                                    [round((from_lon + to_lon) / 2.0 + 0.0003, 6), round((from_lat + to_lat) / 2.0 + 0.0005, 6)],
                                    [round(to_lon, 6), round(to_lat, 6)]
                                ],
                                "plannedAt": datetime.now(timezone.utc).isoformat()
                            }
                            self._cache[cache_k] = result
                            return result
        except Exception as e:
            self._last_failed_at = _t.time()
            logger.info(f"OTP2 service unavailable ({e}); engaging deterministic spatial fallback.")

        return self._compute_spatial_fallback(from_lat, from_lon, to_lat, to_lon, dist_m, cache_k)

    async def get_travel_time_matrix(
        self,
        origins: List[Dict[str, float]],
        destinations: List[Dict[str, float]]
    ) -> List[List[float]]:
        """
        Computes travel times (in minutes) for an origin-destination matrix.
        Feeds directly into the Anti-Herding Allocator (FR-OPT-03).
        """
        matrix: List[List[float]] = []
        for orig in origins:
            row = []
            for dest in destinations:
                plan = await self.plan_itinerary(
                    from_lat=orig["lat"],
                    from_lon=orig["lon"],
                    to_lat=dest["lat"],
                    to_lon=dest["lon"]
                )
                row.append(plan["durationMinutes"])
            matrix.append(row)
        return matrix


# Singleton instance
_otp_adapter_instance = OpenTripPlannerAdapter()

def get_otp_adapter() -> OpenTripPlannerAdapter:
    return _otp_adapter_instance
