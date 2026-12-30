export type Severity = "normal" | "watch" | "warning" | "critical";
export type IncidentCategory =
  | "accident"
  | "sudden_stoppage"
  | "abnormal_density"
  | "blocked_road"
  | "road_closure"
  | "construction"
  | "congestion_spike";
export type IncidentStatus = "detected" | "acknowledged" | "mitigating" | "resolved";
export type ApprovalStatus =
  | "pending_approval"
  | "approved"
  | "rejected"
  | "executed_simulated"
  | "verified";
export type DataProvenance = "simulated" | "near_realtime" | "static" | "derived" | "predicted";
export type InterventionType =
  | "signal_adjustment"
  | "road_closure"
  | "emergency_priority"
  | "anti_herding_reroute"
  | "green_wave_sync";

export type TrafficNavView =
  | "overview"
  | "map"
  | "incidents"
  | "signals"
  | "corridors"
  | "simulation"
  | "routing"
  | "analytics"
  | "settings";

export interface SafetyConstraintsConfig {
  minGreenSec: number;
  maxGreenSec: number;
  yellowSec: number;
  allRedSec: number;
  downstreamSpilloverCapPct: number;
}

export interface SignalPhasePlan {
  currentCycleSec: number;
  currentNsGreenSec: number;
  currentEwGreenSec: number;
  recommendedCycleSec: number;
  recommendedNsGreenSec: number;
  recommendedEwGreenSec: number;
  yellowSec: number;
  allRedSec: number;
  flowRatioY: number;
  spilloverGuardTriggered: boolean;
  safetyBoundsOk: boolean;
  deltaNsSec: number;
  deltaEwSec: number;
  rationale: string[];
}

export interface IntersectionState {
  id: string;
  name: string;
  code: string;
  corridor: string;
  coordinates: [number, number];
  volumeVehPerHr: number;
  capacityVehPerHr: number;
  vcRatio: number;
  queueLengthVeh: number;
  queueLengthMeters: number;
  avgSpeedKmh: number;
  freeFlowSpeedKmh: number;
  congestionPct: number;
  predicted15mPct: number;
  predicted30mPct: number;
  predicted60mPct: number;
  tcpi: number;
  tier: Severity;
  timeToGridlockMin: number | null;
  activePhase: "NS" | "EW" | "PREEMPT_NS" | "PREEMPT_EW";
  signalPlan: SignalPhasePlan;
  connectedDownstream: string[];
  greenWaveGroup: string | null;
  greenWaveOffsetSec: number;
  hasIncident: boolean;
  emergencyPriorityActive: boolean;
  provenance: DataProvenance;
}

export interface CorridorSegment {
  id: string;
  name: string;
  fromIntersectionId: string;
  toIntersectionId: string;
  coordinates: [number, number][];
  distanceKm: number;
  lanes: number;
  capacityVehPerHr: number;
  volumeVehPerHr: number;
  freeFlowSpeedKmh: number;
  currentSpeedKmh: number;
  travelTimeMin: number;
  freeFlowTimeMin: number;
  congestionPct: number;
  predicted15mPct: number;
  predicted30mPct: number;
  predicted60mPct: number;
  status: Severity;
  isClosed: boolean;
  emergencyReserved: boolean;
  greenWaveGroup: string | null;
  provenance: DataProvenance;
}

export interface TrafficIncident {
  id: string;
  title: string;
  location: string;
  intersectionId: string | null;
  corridorId: string | null;
  coordinates: [number, number];
  category: IncidentCategory;
  severity: Severity;
  detectedAt: string;
  confidence: number;
  status: IncidentStatus;
  recommendedResponse: string;
  acknowledgedBy: string | null;
  source: string;
  provenance: DataProvenance;
}

export interface EmergencyUnit {
  id: string;
  callsign: string;
  vehicleType: "ambulance" | "fire_tender" | "rescue_unit";
  status: "en_route" | "dispatched" | "awaiting_corridor_approval" | "arrived" | "standby";
  originName: string;
  destinationHospital: string;
  currentCoordinates: [number, number];
  destinationCoordinates: [number, number];
  priorityCorridorId: string | null;
  baselineEtaMin: number;
  corridorEtaMin: number;
  etaSavedMin: number;
  intersectionsInPath: string[];
  routeCoordinates: [number, number][];
  approvalStatus: ApprovalStatus;
  provenance: DataProvenance;
}

export interface CorridorCoordinationGroup {
  id: string;
  name: string;
  direction: string;
  progressionSpeedKmh: number;
  cycleSec: number;
  intersectionIds: string[];
  offsets: {
    intersectionId: string;
    code: string;
    name: string;
    offsetSec: number;
    recommendedNsGreenSec: number;
    congestionPct: number;
  }[];
  estimatedStopReductionPct: number;
  downstreamRisk: Severity;
  approvalStatus: ApprovalStatus;
}

export interface RouteAlternative {
  routeId: string;
  label: string;
  corridorIds: string[];
  corridorNames: string[];
  coordinates: [number, number][];
  distanceKm: number;
  capacityVehPerHr: number;
  currentDensityPct: number;
  predicted30mPct: number;
  estimatedTravelTimeMin: number;
  recommendedSplitPct: number;
  emergencyCorridorConflict: boolean;
  role: "primary_balanced" | "secondary_alternate" | "tertiary_relief";
  explanation: string;
}

export interface AntiHerdingPlanResponse {
  originName: string;
  destinationName: string;
  totalDivertedVehPerHr: number;
  herdingRiskAvoided: string;
  alternatives: RouteAlternative[];
  provenance: DataProvenance;
}

export interface SimulationMetrics {
  avgTravelTimeMin: number;
  estimatedQueueVeh: number;
  estimatedQueueMeters: number;
  totalDelayVehMin: number;
  throughputVehPerHr: number;
  emergencyEtaMin: number;
  downstreamCongestionPct: number;
  estimatedFuelDeltaPct: number;
  estimatedCo2DeltaPct: number;
}

export interface SimulationRunResponse {
  scenarioId: string;
  scenarioName: string;
  interventionType: InterventionType;
  targetLabel: string;
  baseline: SimulationMetrics;
  proposed: SimulationMetrics;
  deltas: Record<string, number>;
  safetyCheckPassed: boolean;
  warnings: string[];
  recommendation: string;
  assumptions: string[];
  provenance: DataProvenance;
  createdAt: string;
}

export interface ApprovalQueueItem {
  id: string;
  kind: "signal_optimization" | "green_wave_sync" | "emergency_corridor" | "anti_herding_reroute";
  title: string;
  targetId: string;
  reason: string;
  predictedOutcome: string;
  confidence: number;
  safetyConstraints: string[];
  approvalStatus: ApprovalStatus;
  executionStatus: "not_executed" | "executing_simulated" | "verified" | "halted_rejected";
  proposedAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  auditHash: string | null;
}

export interface DataSourceHealth {
  sourceId: string;
  category: string;
  provider: string;
  status: "simulated_active" | "healthy" | "degraded" | "unavailable";
  classification: DataProvenance;
  freshnessLabel: string;
  latencyMs: number | null;
  coverage: string;
  recordsPerMin: number;
  limitation: string;
}

export interface AuditEventRecord {
  sequence: number;
  timestamp: string;
  action: string;
  actor: string;
  resource: string;
  payload: Record<string, unknown>;
  previous_hash: string;
  current_hash: string;
}

export interface AuditTrailResponse {
  chainValid: boolean;
  eventCount: number;
  events: AuditEventRecord[];
}

export interface TrafficDashboardSnapshot {
  generatedAt: string;
  city: string;
  simulationMode: boolean;
  overallCongestionPct: number;
  avgNetworkSpeedKmh: number;
  activeIncidentsCount: number;
  criticalIntersectionsCount: number;
  activeEmergencyCount: number;
  pendingApprovalsCount: number;
  corridorsCoordinatedCount: number;
  predictedPeak30mPct: number;
  aiCognitionMode: "deterministic_fast_path" | "dual_cognition_llm";
  weather: {
    temperatureC: number;
    precipitationMm: number;
    windSpeedKmh: number;
    weatherFrictionPct: number;
    source: string;
    provenance: string;
  };
  benchmarkReference: {
    source: string;
    city: string;
    isVantageResult: boolean;
    avgCongestionLevelPct: number;
    annualRushHourTimeLostHours: number;
    eveningRushHourAvgSpeedKmh: number;
    globalRank: number;
    indiaRank: number;
    disclaimer: string;
  };
  intersections: IntersectionState[];
  corridors: CorridorSegment[];
  incidents: TrafficIncident[];
  emergencyUnits: EmergencyUnit[];
  coordinationGroups: CorridorCoordinationGroup[];
  approvals: ApprovalQueueItem[];
  historicalSeries: {
    time: string;
    historicalPct: number;
    currentPct: number | null;
    predictedPct: number | null;
    avgSpeedKmh: number;
  }[];
  alerts: {
    id: string;
    severity: Severity;
    motif: string;
    title: string;
    detail: string;
    targetId: string;
  }[];
  sourceHealth: DataSourceHealth[];
}
