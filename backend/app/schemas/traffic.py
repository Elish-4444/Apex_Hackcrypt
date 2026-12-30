"""Pydantic v2 contracts for VANTAGE PS-03 Urban Traffic Intelligence."""

from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field

Severity = Literal["normal", "watch", "warning", "critical"]
IncidentCategory = Literal[
    "accident",
    "sudden_stoppage",
    "abnormal_density",
    "blocked_road",
    "road_closure",
    "construction",
    "congestion_spike",
]
IncidentStatus = Literal["detected", "acknowledged", "mitigating", "resolved"]
ApprovalStatus = Literal["pending_approval", "approved", "rejected", "executed_simulated", "verified"]
EmergencyVehicleType = Literal["ambulance", "fire_tender", "rescue_unit"]
DataProvenance = Literal["simulated", "near_realtime", "static", "derived", "predicted"]
InterventionType = Literal[
    "signal_adjustment",
    "road_closure",
    "emergency_priority",
    "anti_herding_reroute",
    "green_wave_sync",
]


class SafetyConstraintsConfig(BaseModel):
    minGreenSec: int = Field(default=15, ge=10, le=45)
    maxGreenSec: int = Field(default=90, ge=45, le=120)
    yellowSec: int = Field(default=4, ge=3, le=6)
    allRedSec: int = Field(default=2, ge=1, le=5)
    downstreamSpilloverCapPct: float = Field(default=85.0, ge=60.0, le=98.0)


class SignalPhasePlan(BaseModel):
    currentCycleSec: int
    currentNsGreenSec: int
    currentEwGreenSec: int
    recommendedCycleSec: int
    recommendedNsGreenSec: int
    recommendedEwGreenSec: int
    yellowSec: int
    allRedSec: int
    flowRatioY: float
    spilloverGuardTriggered: bool
    safetyBoundsOk: bool
    deltaNsSec: int
    deltaEwSec: int
    rationale: list[str] = Field(default_factory=list)


class IntersectionState(BaseModel):
    id: str
    name: str
    code: str
    corridor: str
    coordinates: list[float]  # [lon, lat]
    volumeVehPerHr: int
    capacityVehPerHr: int
    vcRatio: float
    queueLengthVeh: int
    queueLengthMeters: int
    avgSpeedKmh: float
    freeFlowSpeedKmh: float
    congestionPct: int
    predicted15mPct: int
    predicted30mPct: int
    predicted60mPct: int
    tcpi: float
    tier: Severity
    timeToGridlockMin: int | None
    activePhase: Literal["NS", "EW", "PREEMPT_NS", "PREEMPT_EW"]
    signalPlan: SignalPhasePlan
    connectedDownstream: list[str] = Field(default_factory=list)
    greenWaveGroup: str | None = None
    greenWaveOffsetSec: int = 0
    hasIncident: bool = False
    emergencyPriorityActive: bool = False
    provenance: DataProvenance = "simulated"


class CorridorSegment(BaseModel):
    id: str
    name: str
    fromIntersectionId: str
    toIntersectionId: str
    coordinates: list[list[float]]  # [[lon, lat], ...]
    distanceKm: float
    lanes: int
    capacityVehPerHr: int
    volumeVehPerHr: int
    freeFlowSpeedKmh: float
    currentSpeedKmh: float
    travelTimeMin: float
    freeFlowTimeMin: float
    congestionPct: int
    predicted15mPct: int
    predicted30mPct: int
    predicted60mPct: int
    status: Severity
    isClosed: bool = False
    emergencyReserved: bool = False
    greenWaveGroup: str | None = None
    provenance: DataProvenance = "simulated"


class TrafficIncident(BaseModel):
    id: str
    title: str
    location: str
    intersectionId: str | None = None
    corridorId: str | None = None
    coordinates: list[float]  # [lon, lat]
    category: IncidentCategory
    severity: Severity
    detectedAt: str
    confidence: float = Field(ge=0.0, le=1.0)
    status: IncidentStatus
    recommendedResponse: str
    acknowledgedBy: str | None = None
    source: str = "cctv_cv_sim"
    provenance: DataProvenance = "simulated"


class CreateIncidentRequest(BaseModel):
    title: str = Field(min_length=4, max_length=120)
    location: str = Field(min_length=3, max_length=160)
    intersectionId: str | None = None
    corridorId: str | None = None
    category: IncidentCategory = "accident"
    severity: Severity = "warning"
    confidence: float = Field(default=0.88, ge=0.1, le=1.0)
    recommendedResponse: str | None = None


class IncidentActionRequest(BaseModel):
    operator: str = Field(default="Duty Traffic Controller", min_length=2, max_length=80)
    note: str = Field(default="", max_length=280)


class EmergencyUnit(BaseModel):
    id: str
    callsign: str
    vehicleType: EmergencyVehicleType
    status: Literal["en_route", "dispatched", "awaiting_corridor_approval", "arrived", "standby"]
    originName: str
    destinationHospital: str
    currentCoordinates: list[float]
    destinationCoordinates: list[float]
    priorityCorridorId: str | None = None
    baselineEtaMin: float
    corridorEtaMin: float
    etaSavedMin: float
    intersectionsInPath: list[str] = Field(default_factory=list)
    routeCoordinates: list[list[float]] = Field(default_factory=list)
    approvalStatus: ApprovalStatus = "pending_approval"
    provenance: DataProvenance = "simulated"


class CorridorCoordinationGroup(BaseModel):
    id: str
    name: str
    direction: str
    progressionSpeedKmh: int
    cycleSec: int
    intersectionIds: list[str]
    offsets: list[dict[str, Any]]
    estimatedStopReductionPct: float
    downstreamRisk: Severity
    approvalStatus: ApprovalStatus = "pending_approval"


class RouteAlternative(BaseModel):
    routeId: str
    label: str
    corridorIds: list[str]
    corridorNames: list[str]
    coordinates: list[list[float]]
    distanceKm: float
    capacityVehPerHr: int
    currentDensityPct: int
    predicted30mPct: int
    estimatedTravelTimeMin: float
    recommendedSplitPct: float
    emergencyCorridorConflict: bool
    role: Literal["primary_balanced", "secondary_alternate", "tertiary_relief"]
    explanation: str


class AntiHerdingPlanResponse(BaseModel):
    originName: str
    destinationName: str
    totalDivertedVehPerHr: int
    herdingRiskAvoided: str
    alternatives: list[RouteAlternative]
    provenance: DataProvenance = "simulated"


class SimulationRunRequest(BaseModel):
    scenarioName: str = Field(default="Counterfactual Test", min_length=3, max_length=120)
    interventionType: InterventionType
    targetIntersectionId: str | None = None
    targetCorridorId: str | None = None
    greenDeltaSec: int = Field(default=15, ge=-30, le=35)
    demandMultiplier: float = Field(default=1.0, ge=0.5, le=1.8)
    rerouteSplitPct: float = Field(default=35.0, ge=0.0, le=60.0)
    emergencyPriorityEnabled: bool = False
    greenWaveEnabled: bool = False
    roadClosed: bool = False
    weatherFrictionPct: float = Field(default=0.0, ge=0.0, le=40.0)


class SimulationMetrics(BaseModel):
    avgTravelTimeMin: float
    estimatedQueueVeh: int
    estimatedQueueMeters: int
    totalDelayVehMin: float
    throughputVehPerHr: int
    emergencyEtaMin: float
    downstreamCongestionPct: float
    estimatedFuelDeltaPct: float
    estimatedCo2DeltaPct: float


class SimulationRunResponse(BaseModel):
    scenarioId: str
    scenarioName: str
    interventionType: InterventionType
    targetLabel: str
    baseline: SimulationMetrics
    proposed: SimulationMetrics
    deltas: dict[str, float]
    safetyCheckPassed: bool
    warnings: list[str] = Field(default_factory=list)
    recommendation: str
    assumptions: list[str] = Field(default_factory=list)
    provenance: DataProvenance = "simulated"
    createdAt: str


class ApprovalQueueItem(BaseModel):
    id: str
    kind: Literal["signal_optimization", "green_wave_sync", "emergency_corridor", "anti_herding_reroute"]
    title: str
    targetId: str
    reason: str
    predictedOutcome: str
    confidence: float
    safetyConstraints: list[str]
    approvalStatus: ApprovalStatus
    executionStatus: Literal["not_executed", "executing_simulated", "verified", "halted_rejected"]
    proposedAt: str
    decidedBy: str | None = None
    decidedAt: str | None = None
    auditHash: str | None = None


class ApprovalDecisionRequest(BaseModel):
    decision: Literal["approve", "reject", "verify"]
    operator: str = Field(default="Chief Traffic Controller", min_length=2, max_length=80)
    note: str = Field(default="", max_length=300)


class DataSourceHealth(BaseModel):
    sourceId: str
    category: str
    provider: str
    status: Literal["simulated_active", "healthy", "degraded", "unavailable"]
    classification: DataProvenance
    freshnessLabel: str
    latencyMs: int | None = None
    coverage: str
    recordsPerMin: int
    limitation: str


class TrafficDashboardSnapshot(BaseModel):
    generatedAt: str
    city: str
    simulationMode: bool
    overallCongestionPct: int
    avgNetworkSpeedKmh: float
    activeIncidentsCount: int
    criticalIntersectionsCount: int
    activeEmergencyCount: int
    pendingApprovalsCount: int
    corridorsCoordinatedCount: int
    predictedPeak30mPct: int
    aiCognitionMode: Literal["deterministic_fast_path", "dual_cognition_llm"]
    weather: dict[str, Any]
    benchmarkReference: dict[str, Any]
    intersections: list[IntersectionState]
    corridors: list[CorridorSegment]
    incidents: list[TrafficIncident]
    emergencyUnits: list[EmergencyUnit]
    coordinationGroups: list[CorridorCoordinationGroup]
    approvals: list[ApprovalQueueItem]
    historicalSeries: list[dict[str, Any]]
    alerts: list[dict[str, Any]]
    sourceHealth: list[DataSourceHealth]
