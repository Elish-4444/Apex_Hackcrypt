from typing import List, Dict, Any, Optional, Literal
from pydantic import BaseModel, Field

class ZoneGate(BaseModel):
    id: str
    name: str
    status: Literal["Open", "Blocked", "Needs checking"]
    flowRate: float

class ZoneExit(BaseModel):
    id: str
    name: str
    status: Literal["Open", "Blocked", "Needs checking"]
    checkedBy: Optional[str] = None

# Geometry Models
class GeoPointGeometry(BaseModel):
    type: Literal["Point"] = "Point"
    coordinates: List[float]  # [lng, lat]

class GeoLineStringGeometry(BaseModel):
    type: Literal["LineString"] = "LineString"
    coordinates: List[List[float]]  # [[lng, lat], ...]

class GeoPolygonGeometry(BaseModel):
    type: Literal["Polygon"] = "Polygon"
    coordinates: List[List[List[float]]]  # [[[lng, lat], ...]]

# Feature Properties
class CrowdClusterProperties(BaseModel):
    id: str
    name: str
    timestamp: str
    location: List[float]
    estimatedPopulation: int
    density: str  # low | moderate | high | severe | critical
    growthRate: str
    growthRatePercent: float
    velocityKmH: float
    direction: str
    origin: str
    destination: str
    probableCause: str
    confidence: float
    criticalThreshold: int
    timeToCriticalMinutes: Optional[int] = None
    impactBullets: List[str]
    forecastSummary: str

class TrafficRouteProperties(BaseModel):
    id: str
    roadName: str
    segmentDescription: str
    congestionLevel: str  # free | moderate | heavy | severe
    congestionPercent: int
    capacityVehiclesPerHour: int
    currentFlowVehiclesPerHour: int
    delayedBusesCount: int
    emergencyCorridorStatus: str  # open | at_risk | blocked
    isPrimaryProcessionRoute: Optional[bool] = None
    isDivertedRoute: Optional[bool] = None
    isPedestrianOnly: Optional[bool] = None

class PublicCameraProperties(BaseModel):
    id: str
    cameraCode: str
    name: str
    location: List[float]
    status: str  # online | warning | offline
    currentPedestrianCount: int
    crowdFlowSpeedKmh: float
    facingDirection: str
    coverageAngleDegrees: int
    zoneId: str

class AccommodationProperties(BaseModel):
    id: str
    name: str
    type: str  # hotel | lodge | dharamshala | hostel | temporary_shelter
    zoneId: str
    totalRooms: int
    occupiedRooms: int
    reservedRooms: int
    emergencyHeldRooms: int
    usableAvailableRooms: int
    totalBeds: int
    occupiedBeds: int
    availableBeds: int
    avgOccupancyPerRoom: float
    isEmergencyBufferActivated: bool
    contactNumber: str

class HospitalProperties(BaseModel):
    id: str
    name: str
    type: str  # hospital | trauma_center | first_aid_post
    emergencyCapacityBeds: int
    occupiedEmergencyBeds: int
    availableAmbulances: int
    corridorAccessStatus: str  # open | at_risk | blocked
    distanceFromHotspotKm: float
    transitTimeMinutes: int

class ResponseResourceProperties(BaseModel):
    id: str
    type: str  # police | traffic | medical | volunteer | transport | barricade
    label: str
    quantity: int
    availability: str  # available | deployed | standby
    deploymentTimeMinutes: int
    assignedZone: str

class CrowdHeatPoint(BaseModel):
    position: List[float]  # [lng, lat]
    weight: float

# Geographic Collection Model
class VantageGeographicModel(BaseModel):
    crowdClusters: Dict[str, Any]
    crowdHeatPoints: List[Dict[str, Any]]
    trafficRoutes: Dict[str, Any]
    publicCameras: Dict[str, Any]
    accommodations: Dict[str, Any]
    hospitals: Dict[str, Any]
    resources: Dict[str, Any]

# Simulation Horizon Model
class SimulationHorizon(BaseModel):
    id: str
    horizonMinutes: int  # 0, 15, 30, 45, 60
    label: str
    summary: str
    estimatedTotalCrowd: int
    criticalZonesCount: int
    trafficCongestion: str  # free | moderate | heavy | severe
    emergencyAccess: str  # open | at_risk | blocked
    visitorDemandBeds: int
    usableBedsSupply: int
    projectedShortageBeds: int
    geographicData: Optional[VantageGeographicModel] = None

    # Backwards compatibility fields for mock state and existing endpoints
    timeLabel: Optional[str] = None
    minutesOffset: Optional[int] = None
    projectedPressureIndex: Optional[int] = None
    projectedCrowd: Optional[int] = None
    tier: Optional[str] = None
    trafficImpact: Optional[str] = None
    predictedCrowd: Optional[int] = None

# Operations Telemetry & Snapshot Models
class TimelineForecast(BaseModel):
    label: str
    deltaMinutes: int
    expectedDensity: float
    confidenceScore: float
    containmentPosture: str

class ZoneTelemetry(BaseModel):
    zoneId: str
    label: str
    currentDensity: float
    capacityMax: int
    criticality: str
    inflowVelocity: float
    outflowVelocity: float
    activeSensors: int
    cameraIds: List[str]
    forecast: List[TimelineForecast]
    gates: List[ZoneGate] = Field(default_factory=list)
    exits: List[ZoneExit] = Field(default_factory=list)

class OperationsSnapshot(BaseModel):
    globalCriticality: str
    activeSurgeEvents: int
    meanFlowRate: float
    networkPressureIndex: int
    peakCongestionZone: Optional[str] = None
    zones: List[Dict[str, Any]]
    timelineHorizons: List[Dict[str, Any]]
    interventions: Optional[List[Dict[str, Any]]] = None
    activeResources: Optional[Dict[str, Any]] = None
    summary: Optional[Dict[str, Any]] = None
    weather: Optional[Dict[str, Any]] = None
