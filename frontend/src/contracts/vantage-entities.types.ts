/**
 * Core Vantage Domain Entities strictly aligned with PRD .md
 */
import type { GeoJsonFeatureCollection, GeoLineStringGeometry, GeoPointGeometry, GeoPolygonGeometry, LngLat } from "./geo.types";

export type DensityLevel = "low" | "moderate" | "high" | "severe" | "critical";

export type TrafficSeverity = "free" | "moderate" | "heavy" | "severe";

export type EmergencyCorridorState = "open" | "at_risk" | "blocked";

export type AccommodationType = "hotel" | "lodge" | "dharamshala" | "hostel" | "temporary_shelter";

export type FacilityTier = "normal" | "watch" | "warning" | "critical";

/**
 * Crowd Cluster (PRD § 26)
 */
export type CrowdClusterProperties = {
  id: string;
  name: string;
  timestamp: string;
  location: LngLat;
  estimatedPopulation: number;
  density: DensityLevel;
  growthRate: string; // e.g. "+22% / 15 min"
  growthRatePercent: number;
  velocityKmH: number;
  direction: string;
  origin: string;
  destination: string;
  probableCause: string;
  confidence: number;
  criticalThreshold: number;
  timeToCriticalMinutes: number | null;
  impactBullets: string[];
  forecastSummary: string;
};

export type CrowdClusterFeature = {
  type: "Feature";
  id: string;
  geometry: GeoPolygonGeometry;
  properties: CrowdClusterProperties;
};

/**
 * Traffic Route & Road Segment (PRD §§ 10, 21, 26)
 */
export type TrafficRouteProperties = {
  id: string;
  roadName: string;
  segmentDescription: string;
  congestionLevel: TrafficSeverity;
  congestionPercent: number; // e.g. 86%
  capacityVehiclesPerHour: number;
  currentFlowVehiclesPerHour: number;
  delayedBusesCount: number;
  emergencyCorridorStatus: EmergencyCorridorState;
  isPrimaryProcessionRoute?: boolean;
  isDivertedRoute?: boolean;
  isPedestrianOnly?: boolean;
};

export type TrafficRouteFeature = {
  type: "Feature";
  id: string;
  geometry: GeoLineStringGeometry;
  properties: TrafficRouteProperties;
};

/**
 * Public Camera (PRD §§ 3, 25)
 */
export type PublicCameraProperties = {
  id: string;
  cameraCode: string;
  name: string;
  location: LngLat;
  status: "online" | "warning" | "offline";
  currentPedestrianCount: number;
  crowdFlowSpeedKmh: number;
  facingDirection: string;
  coverageAngleDegrees: number;
  zoneId: string;
};

export type PublicCameraFeature = {
  type: "Feature";
  id: string;
  geometry: GeoPointGeometry;
  properties: PublicCameraProperties;
};

/**
 * Accommodation Facility (Hotels, Lodges, Dharamshalas - PRD §§ 12, 14, 15, 26)
 */
export type AccommodationProperties = {
  id: string;
  name: string;
  type: AccommodationType;
  zoneId: string;
  totalRooms: number;
  occupiedRooms: number;
  reservedRooms: number;
  emergencyHeldRooms: number;
  usableAvailableRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  avgOccupancyPerRoom: number;
  isEmergencyBufferActivated: boolean;
  contactNumber: string;
};

export type AccommodationFeature = {
  type: "Feature";
  id: string;
  geometry: GeoPointGeometry;
  properties: AccommodationProperties;
};

/**
 * Hospital / Medical Post (PRD §§ 8, 19, 25)
 */
export type HospitalProperties = {
  id: string;
  name: string;
  type: "hospital" | "trauma_center" | "first_aid_post";
  emergencyCapacityBeds: number;
  occupiedEmergencyBeds: number;
  availableAmbulances: number;
  corridorAccessStatus: EmergencyCorridorState;
  distanceFromHotspotKm: number;
  transitTimeMinutes: number;
};

export type HospitalFeature = {
  type: "Feature";
  id: string;
  geometry: GeoPointGeometry;
  properties: HospitalProperties;
};

/**
 * Response Resources (PRD §§ 19, 26)
 */
export type ResponseResourceProperties = {
  id: string;
  type: "police" | "traffic" | "medical" | "volunteer" | "transport" | "barricade";
  label: string;
  quantity: number;
  availability: "available" | "deployed" | "standby";
  deploymentTimeMinutes: number;
  assignedZone: string;
};

export type ResponseResourceFeature = {
  type: "Feature";
  id: string;
  geometry: GeoPointGeometry;
  properties: ResponseResourceProperties;
};

/**
 * Heatmap point representation
 */
export type CrowdHeatPoint = {
  position: LngLat;
  weight: number; // 0 - 100
};

/**
 * Complete Geographic Collection for a Simulation State
 */
export type VantageGeographicModel = {
  crowdClusters: GeoJsonFeatureCollection<GeoPolygonGeometry, CrowdClusterProperties>;
  crowdHeatPoints: CrowdHeatPoint[];
  trafficRoutes: GeoJsonFeatureCollection<GeoLineStringGeometry, TrafficRouteProperties>;
  publicCameras: GeoJsonFeatureCollection<GeoPointGeometry, PublicCameraProperties>;
  accommodations: GeoJsonFeatureCollection<GeoPointGeometry, AccommodationProperties>;
  hospitals: GeoJsonFeatureCollection<GeoPointGeometry, HospitalProperties>;
  resources: GeoJsonFeatureCollection<GeoPointGeometry, ResponseResourceProperties>;
};

/**
 * Simulation Horizon State (PRD §§ 22, 23)
 */
export type SimulationHorizon = {
  id: string;
  horizonMinutes: number; // 0, 15, 30, 45, 60
  label: string;
  summary: string;
  estimatedTotalCrowd: number;
  criticalZonesCount: number;
  trafficCongestion: TrafficSeverity;
  emergencyAccess: EmergencyCorridorState;
  visitorDemandBeds: number;
  usableBedsSupply: number;
  projectedShortageBeds: number;
  geographicData: VantageGeographicModel;
};

/**
 * Crowd Gathering Causes (PRD § 11)
 */
export type CrowdCauseType =
  | "religious_pilgrimage"
  | "festival_procession"
  | "temple_darshan"
  | "commuter_transit"
  | "political_gathering"
  | "cultural_concert"
  | "unregistered_protest"
  | "emergency_evacuation"
  | "unknown";

/**
 * Crowd Cause Intelligence & Evidentiary Signals (PRD § 11)
 */
export type CrowdCauseIntelligence = {
  inferredCause: CrowdCauseType;
  inferredCauseLabel: string;
  confidencePercent: number;
  isOperatorOverridden: boolean;
  operatorAssignedCause?: CrowdCauseType;
  operatorNotes?: string;
  supportingSignals: {
    id: string;
    signalType: "cctv_flow" | "transit_surge" | "calendar_match" | "acoustic_sensor" | "social_telemetry";
    label: string;
    value: string;
    confidenceImpact: "+high" | "+moderate" | "neutral";
  }[];
};

/**
 * Interactive Context Interview for Human-In-The-Loop Response Planning (PRD § 20)
 */
export type ResponseContextForm = {
  zoneId: string;
  zoneName: string;
  cause: CrowdCauseType;
  expectedDurationMinutes: number; // 15 to 360
  availablePersonnel: {
    policeOfficers: number;
    trafficMarshals: number;
    paramedicsAmbulances: number;
    volunteers: number;
  };
  operationalConstraints: {
    allowVehicularRestriction: boolean;
    requireHospitalGreenCorridor: boolean;
    allowFootbridgeClosure: boolean;
    activateEmergencyBufferBeds: boolean;
  };
  commanderIntentNotes?: string;
};

/**
 * Actionable Strategy synthesized by AI with trade-off analytics (PRD § 21)
 */
export type ResponseStrategyOption = {
  id: string;
  strategyNumber: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  subtitle: string;
  category: "crowd_split" | "traffic_reroute" | "lane_reallocation" | "transit_hold" | "accommodation_buffer";
  description: string;
  recommendedRole: "primary" | "alternative" | "aggressive";
  confidenceScore: number;
  keyActions: string[];
  impactScorecard: {
    peakDensityReductionPercent: number; // e.g. -31%
    criticalZonesDelta: { from: number; to: number }; // e.g. 3 -> 1
    delayedBusesDelta: number; // e.g. +12
    timeToCriticalExtensionMinutes: number; // e.g. +45 min
    workforceRequired: number; // e.g. 42
  };
  affectedCorridors: string[];
};

/**
 * Multi-Agency Execution Directive (PRD §§ 23, 26)
 */
export type AgencyDepartment = "police" | "traffic" | "transit" | "medical" | "accommodations";

export type AgencyDirective = {
  id: string;
  department: AgencyDepartment;
  departmentLabel: string;
  actionTitle: string;
  location: string;
  instruction: string;
  priority: "critical" | "high" | "standard";
  status: "pending_authorization" | "dispatched" | "acknowledged" | "executing" | "completed";
  assignedUnits: string;
  dispatchedAt?: string;
};
