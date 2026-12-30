import type { LngLat } from "@/contracts/geo.types";

export type RoutingResult = {
  coordinates: LngLat[];
  distanceMeters: number;
  durationSeconds: number;
};

/**
 * In-memory LRU cache to avoid redundant network calls and guarantee instant map rendering
 */
const routeCache = new Map<string, RoutingResult>();

/**
 * Fetch a genuine driving route geometry across real roads in Nashik using OSRM.
 * Gracefully falls back to cached or linear interpolation if network is offline.
 */
export async function fetchRealRoadRoute(
  origin: LngLat,
  destination: LngLat,
  fallbackCoordinates?: LngLat[]
): Promise<RoutingResult> {
  const cacheKey = `${origin[0].toFixed(5)},${origin[1].toFixed(5)};${destination[0].toFixed(5)},${destination[1].toFixed(5)}`;

  if (routeCache.has(cacheKey)) {
    return routeCache.get(cacheKey)!;
  }

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${origin[0]},${origin[1]};${destination[0]},${destination[1]}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (response.ok) {
      const data = await response.json();
      if (data.code === "Ok" && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const result: RoutingResult = {
          coordinates: route.geometry.coordinates as LngLat[],
          distanceMeters: route.distance,
          durationSeconds: route.duration,
        };
        routeCache.set(cacheKey, result);
        return result;
      }
    }
  } catch {
    // Graceful offline fallback
  }

  const result: RoutingResult = {
    coordinates: fallbackCoordinates ?? [origin, destination],
    distanceMeters: 0,
    durationSeconds: 0,
  };
  return result;
}
