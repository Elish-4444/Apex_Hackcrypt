import type { TrafficRouteProperties } from "@/contracts/vantage-entities.types";
import type { GeoJsonFeatureCollection, GeoLineStringGeometry } from "@/contracts/geo.types";
import osrmRoutes from "./osrm-routes.json";

/**
 * Genuine Nashik Road Network with coordinates queried directly from OSRM OpenStreetMap routing graph.
 * These follow actual asphalt roads, turns, bridges, and intersections in Nashik.
 */
export const trafficRoutesGeoJson: GeoJsonFeatureCollection<GeoLineStringGeometry, TrafficRouteProperties> = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "route-road-12",
      geometry: {
        type: "LineString",
        coordinates: osrmRoutes.route12 as [number, number][],
      },
      properties: {
        id: "route-road-12",
        roadName: "Route 12 (Panchavati Karanja → Ramkund)",
        segmentDescription: "High-density pedestrian corridor along Panchavati road into sacred ghats",
        congestionLevel: "severe",
        congestionPercent: 86,
        capacityVehiclesPerHour: 1800,
        currentFlowVehiclesPerHour: 280,
        delayedBusesCount: 17,
        emergencyCorridorStatus: "at_risk",
        isPrimaryProcessionRoute: true,
      },
    },
    {
      type: "Feature",
      id: "route-old-bridge-split",
      geometry: {
        type: "LineString",
        coordinates: osrmRoutes.oldBridgeSplit as [number, number][],
      },
      properties: {
        id: "route-old-bridge-split",
        roadName: "Ahilyabai Holkar Bridge (Split Pedestrian Route)",
        segmentDescription: "Designated secondary pedestrian bridge over Godavari diverting crowd pressure",
        congestionLevel: "moderate",
        congestionPercent: 48,
        capacityVehiclesPerHour: 0,
        currentFlowVehiclesPerHour: 0,
        delayedBusesCount: 0,
        emergencyCorridorStatus: "open",
        isPedestrianOnly: true,
      },
    },
    {
      type: "Feature",
      id: "route-emergency-corridor",
      geometry: {
        type: "LineString",
        coordinates: osrmRoutes.greenCorridor as [number, number][],
      },
      properties: {
        id: "route-emergency-corridor",
        roadName: "Designated Green Corridor (District Civil Hospital → Ramkund)",
        segmentDescription: "Dedicated ambulance corridor connecting Civil Hospital via Tilak Wadi Road to Ramkund",
        congestionLevel: "free",
        congestionPercent: 15,
        capacityVehiclesPerHour: 1400,
        currentFlowVehiclesPerHour: 180,
        delayedBusesCount: 0,
        emergencyCorridorStatus: "open",
      },
    },
    {
      type: "Feature",
      id: "route-gangapur-arterial",
      geometry: {
        type: "LineString",
        coordinates: osrmRoutes.gangapurRadial as [number, number][],
      },
      properties: {
        id: "route-gangapur-arterial",
        roadName: "Gangapur Radial Arterial (Hotel Hub → Ramkund)",
        segmentDescription: "Connecting Taj Gateway / Radisson hotel belt to the pilgrimage basin",
        congestionLevel: "free",
        congestionPercent: 22,
        capacityVehiclesPerHour: 3200,
        currentFlowVehiclesPerHour: 1100,
        delayedBusesCount: 0,
        emergencyCorridorStatus: "open",
        isDivertedRoute: true,
      },
    },
    {
      type: "Feature",
      id: "route-station-express-spine",
      geometry: {
        type: "LineString",
        coordinates: osrmRoutes.stationSpine as [number, number][],
      },
      properties: {
        id: "route-station-express-spine",
        roadName: "Nashik Road Station – Panchavati Transit Spine",
        segmentDescription: "Primary arterial corridor carrying arriving train passengers to Ramkund ghats",
        congestionLevel: "heavy",
        congestionPercent: 74,
        capacityVehiclesPerHour: 2800,
        currentFlowVehiclesPerHour: 2350,
        delayedBusesCount: 8,
        emergencyCorridorStatus: "at_risk",
      },
    },
  ],
};
