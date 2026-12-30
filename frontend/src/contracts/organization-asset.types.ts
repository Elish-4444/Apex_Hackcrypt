// Core Organization & Asset Entities Specification (PRD §§ 3, 4, 7, 9)

export type OrganizationCategory = "government" | "private";

export interface OrganizationJurisdiction {
  jurisdictionCode: string;
  jurisdictionName: string;
  district: string;
  state: string;
  boundariesGeoJsonUrl?: string;
  subZones: string[];
}

export interface MonitoredZone {
  id: string;
  name: string;
  buildingId?: string;
  floorId?: string;
  capacityMax: number;
  currentDensity: number; // people/sqm
  status: "nominal" | "elevated" | "critical" | "evacuating";
  cameraIds: string[];
  sensorIds: string[];
}

export interface FloorPlanAsset {
  floorId: string;
  floorNumber: number;
  label: string; // e.g. "Ground Concourse", "Level 2 Sacred Deck"
  planImageUrl?: string;
  planSvgUrl?: string;
  zones: MonitoredZone[];
  evacuationRoutes: {
    id: string;
    label: string;
    flowCapacityPerHour: number;
    recommended: boolean;
    pathSvgCoordinates: string;
  }[];
}

export interface BuildingAsset {
  id: string;
  name: string;
  siteId: string;
  address: string;
  floors: FloorPlanAsset[];
}

export interface SitePremises {
  id: string;
  name: string;
  organizationId: string;
  category: "open_ground" | "indoor_facility" | "hybrid_complex";
  locationCoordinates: [number, number]; // [lng, lat]
  address: string;
  buildings: BuildingAsset[];
  openZones: MonitoredZone[];
}

export interface CameraDevice {
  id: string;
  label: string;
  streamUrl?: string;
  siteId: string;
  buildingId?: string;
  floorId?: string;
  zoneId: string;
  status: "online" | "intermittent" | "offline";
  fps: number;
  crowdCountEstimate: number;
  anomalyDetected: boolean;
}

export interface SensorDevice {
  id: string;
  label: string;
  type: "optical_turnstile" | "ir_beam" | "acoustic_decibel" | "thermal_sensor";
  siteId: string;
  zoneId: string;
  status: "online" | "offline";
  lastReading: string;
  lastPingAt: string;
}

export interface RoomGeometry {
  roomId: string;
  name: string;
  category: "room" | "corridor" | "entry_exit" | "ward" | "holding_area";
  svgPath: string;
  centerCoordinates: { x: number; y: number };
  dimensions: { width: number; height: number };
  capacityMax: number;
  currentOccupancy?: number;
  assignedCameraIds: string[];
  assignedSensorIds: string[];
}

export interface DevicePin {
  id: string;
  deviceType: "camera" | "sensor";
  label: string;
  subType?: string;
  roomId: string;
  coordinates: { x: number; y: number };
  streamUrl?: string;
  status: "online" | "offline";
}

export interface InteractiveFloorPlan {
  floorId: string;
  floorNumber: number;
  floorLabel: string;
  siteId: string;
  buildingId: string;
  viewBox: string;
  backgroundImageUrl?: string;
  rooms: RoomGeometry[];
  devicePins: DevicePin[];
  evacuationPaths?: string[];
}
