from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


RiskTier = Literal["normal", "watch", "warning", "critical"]
EventType = Literal[
    "religious_ritual",
    "cultural_festival",
    "protest",
    "public_gathering",
    "transit_surge",
]
MovementFlow = Literal[
    "stationary_congregation",
    "unidirectional_procession",
    "bidirectional_counterflow",
    "radial_dispersion",
]


class SimulationRequest(BaseModel):
    scenarioName: str = Field(min_length=3, max_length=120)
    zoneId: str | None = None
    horizonMinutes: int = Field(default=30, ge=0, le=180)
    crowdMultiplier: float = Field(default=1.0, ge=0.1, le=5.0)
    crowdDelta: int = Field(default=0, ge=-1_000_000, le=1_000_000)
    targetZoneCrowd: int | None = Field(default=None, ge=0, le=5_000_000, description="Explicit crowd count override")
    antiHerdingActive: bool = Field(default=False, description="Activate anti-herding capacity reallocation to Tapovan buffer")
    inflowMultiplier: float = Field(default=1.0, ge=0.0, le=5.0)
    outflowMultiplier: float = Field(default=1.0, ge=0.0, le=5.0)
    trafficCongestionPercent: int | None = Field(default=None, ge=0, le=100)
    transitCapacityMultiplier: float = Field(default=1.0, ge=0.1, le=3.0)
    accommodationDemandBeds: int | None = Field(default=None, ge=0, le=2_000_000)
    accommodationCapacityBeds: int | None = Field(default=None, ge=1, le=2_000_000)
    heatIndexDeltaC: float = Field(default=0.0, ge=-20.0, le=20.0)
    precipitationMm: float = Field(default=0.0, ge=0.0, le=500.0)
    availableResourcePercent: int = Field(default=100, ge=0, le=100)
    # Contextual and intent-aware parameters
    eventType: EventType = Field(default="religious_ritual", description="Context and nature of crowd gathering")
    eventIntensity: float = Field(default=0.5, ge=0.0, le=1.0, description="Criticality, severity, or volatility index (0.0 to 1.0)")
    movementFlow: MovementFlow = Field(default="unidirectional_procession", description="Dominant movement vector and crowd alignment")
    contextConstraints: list[str] = Field(default_factory=list, description="Contextual constraints such as non_redirectable, perimeter_cordon")
    locationName: str | None = Field(default=None, description="Descriptive or landmark location name")


class SimulationState(BaseModel):
    crowd: int
    safeCapacity: int
    surgeCapacity: int
    densityPeoplePerSqM: float
    walkingVelocityKmH: float = Field(default=3.5, description="Pedestrian flow velocity in km/h via Weidmann equation")
    crushPressureKPa: float = Field(default=0.0, description="Estimated Fruin/Helbing pedestrian crush pressure in kPa")
    flowRatePerMinute: float = Field(default=0.0, description="Pedestrians passing per minute")
    eventFrictionFactor: float = Field(default=1.0, description="Dynamic flow resistance factor based on event type & intensity")
    complianceRate: float = Field(default=0.90, description="Expected public compliance with redirection/advisories")
    activeMitigationMode: str = Field(default="standard", description="Applied strategy mode: e.g. metered_queue, perimeter_cordon, shaded_corridors")
    utilizationPercent: float
    netFlowPerMinute: float
    timeToBreachMinutes: int | None
    trafficCongestionPercent: int
    delayedBusesCount: int = Field(default=0, description="Delayed transit buses due to road network spillover")
    transitCapacityIndex: float
    heatIndexC: float
    airQualityIndex: int | None
    environmentalStressScore: float
    accommodationDemandBeds: int
    accommodationCapacityBeds: int
    accommodationPressurePercent: float
    bedShortageCount: int = Field(default=0, description="Projected unmet bed shortage in sector")
    antiHerdingShuttlesNeeded: int = Field(default=0, description="Recommended MSRTC feeder shuttles to divert surplus demand")
    antiHerdingTargetSector: str = Field(default="zone-tapovan", description="Primary slack accommodation sector")
    antiHerdingRebalanceActive: bool = Field(default=False, description="Whether anti-herding mitigation is currently active")
    availableResourcePercent: int
    emergencyResponseMinutes: float
    overallRiskScore: float
    overallRiskTier: RiskTier


class SimulationAlert(BaseModel):
    code: str
    severity: Literal["watch", "warning", "critical"]
    message: str
    evidence: list[str]


class SimulationRecommendation(BaseModel):
    priority: Literal["watch", "high", "immediate"]
    action: str
    reason: str
    routeVerificationRequired: bool = False


class SimulationResult(BaseModel):
    scenarioName: str
    horizonMinutes: int
    zoneId: str | None
    provenance: Literal["simulated"] = "simulated"
    baseline: SimulationState
    projected: SimulationState
    deltas: dict[str, float]
    alerts: list[SimulationAlert]
    recommendations: list[SimulationRecommendation]
    assumptions: list[str]
    inputSources: list[dict[str, str]]


class AntiHerdingOptimizationRequest(BaseModel):
    sourceZoneId: str = Field(default="zone-ramkund", description="Saturated origin zone")
    targetSectorId: str = Field(default="zone-tapovan", description="Target slack sector")
    simulatedCrowd: int | None = Field(default=None, ge=0, description="Crowd count at origin")


class AntiHerdingOptimizationResult(BaseModel):
    sourceZoneId: str
    sourceZoneName: str
    targetSectorId: str
    targetSectorName: str
    sourceCrowdBefore: int
    sourceCrowdAfter: int
    divertedCrowdCount: int
    feederShuttlesRequired: int
    coreBedShortageBefore: int
    coreBedShortageAfter: int
    slackBedsUtilized: int
    remainingSlackBedsInTarget: int
    timeToBreachExtensionMinutes: int
    transferArcCoordinates: list[list[float]] = Field(description="[[origin_lon, origin_lat], [target_lon, target_lat]]")
    mitigationStatus: str


class ContextExtractionResult(BaseModel):
    crowdSize: int
    congestionLevel: int
    eventType: EventType
    eventIntensity: float = Field(ge=0.0, le=1.0)
    movementFlow: MovementFlow
    locationName: str
    constraints: list[str] = Field(default_factory=list)
    intentSummary: str


class CauseIntelligenceSummary(BaseModel):
    eventLabel: str
    confidence: float
    summary: str


class ForecastTimeSeriesPoint(BaseModel):
    minuteOffset: int
    crowd: int
    congestion: int


class ForecastPayload(BaseModel):
    summary: str
    timeHorizonMinutes: int
    projectedPeakCrowd: int
    timeSeries: list[ForecastTimeSeriesPoint] = Field(default_factory=list)


class RecommendedActionItem(BaseModel):
    priority: Literal["watch", "high", "immediate"]
    action: str
    rationale: str
    routeVerificationRequired: bool = False


class ContextualLeftPanelData(BaseModel):
    title: str
    conditionTier: RiskTier
    timeToCriticalMinutes: int | None
    causeIntelligence: CauseIntelligenceSummary
    whyItMatters: list[str]
    forecast: ForecastPayload
    recommendedActions: list[RecommendedActionItem]


class ContextualSimulationRequest(BaseModel):
    query: str = Field(default="Tactical scenario plan", min_length=1, description="Natural language situational scenario or dispatch prompt")
    zoneId: str | None = Field(default="zone-ramkund", description="Primary focus sector")
    overrideCrowd: int | None = Field(default=None, ge=0, le=5_000_000)
    overrideCongestion: int | None = Field(default=None, ge=0, le=100)
    overrideEventType: EventType | None = None
    overrideEventIntensity: float | None = Field(default=None, ge=0.0, le=1.0)

    @field_validator("overrideCongestion", mode="before")
    @classmethod
    def clamp_congestion(cls, v: Any) -> int | None:
        if v is None:
            return None
        try:
            val = int(v)
            return min(100, max(0, val))
        except (ValueError, TypeError):
            return 50


class ContextualSimulationResult(BaseModel):
    query: str
    context: ContextExtractionResult
    geoJson: dict[str, Any] = Field(description="GeoJSON FeatureCollection representing affected and recommended routes")
    leftPanel: ContextualLeftPanelData
    metrics: dict[str, Any]
    toolsInvoked: list[str] = Field(default_factory=list)
    reasoningSummary: str
    synthesis: str | None = None
    mathematicalMetrics: dict[str, Any] | None = None
    officersAllocated: int | None = None
    estimatedClearanceMinutes: int | None = None
    reasoningSteps: list[str] = Field(default_factory=list)



