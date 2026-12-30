from datetime import datetime
from typing import List, Literal, Optional, Any
from pydantic import BaseModel, Field

class MonitoredZone(BaseModel):
    id: str
    name: str
    capacityMax: int
    currentDensity: float
    status: str
    cameraIds: List[str]
    sensorIds: List[str]

class EvacuationRoute(BaseModel):
    id: str
    label: str
    flowCapacityPerHour: int
    recommended: bool
    pathSvgCoordinates: str

class FloorPlanAsset(BaseModel):
    floorId: str
    floorNumber: int
    label: str
    zones: List[MonitoredZone]
    evacuationRoutes: List[EvacuationRoute]

class BuildingAsset(BaseModel):
    id: str
    name: str
    siteId: str
    address: str
    floors: List[FloorPlanAsset]

class SitePremises(BaseModel):
    id: str
    name: str
    organizationId: str
    category: str
    locationCoordinates: List[float]
    address: str
    buildings: List[BuildingAsset]
    openZones: List[Any] = []

class DraftArea(BaseModel):
    id: str = Field(min_length=1, max_length=120)
    name: str = Field(min_length=1, max_length=160)
    safeLimit: Optional[int] = Field(default=None, gt=0)
    geometry: Optional[dict[str, Any]] = None

class DraftGate(BaseModel):
    id: str = Field(min_length=1, max_length=120)
    name: str = Field(min_length=1, max_length=160)
    areaId: str
    status: Literal["Open", "Blocked", "Needs checking"] = "Needs checking"
    checkedBy: Optional[str] = None
    checkedAt: Optional[datetime] = None

class DraftExit(BaseModel):
    id: str = Field(min_length=1, max_length=120)
    name: str = Field(min_length=1, max_length=160)
    areaId: str
    status: Literal["Open", "Blocked", "Needs checking"] = "Needs checking"
    checkedBy: Optional[str] = None
    checkedAt: Optional[datetime] = None

class DraftRoute(BaseModel):
    id: str = Field(min_length=1, max_length=120)
    name: str = Field(min_length=1, max_length=160)
    fromId: str
    toId: str
    status: Literal["Open", "Blocked", "Needs checking"] = "Needs checking"
    verifiedBy: Optional[str] = None
    verifiedAt: Optional[datetime] = None

class DraftCamera(BaseModel):
    id: str = Field(min_length=1, max_length=120)
    name: str = Field(min_length=1, max_length=160)
    areaId: str
    status: Literal["working", "camera_not_working", "camera_not_linked"] = "camera_not_linked"
    feedId: Optional[str] = None

class PremisesDraftCreate(BaseModel):
    siteId: str = Field(min_length=1, max_length=120)
    name: str = Field(min_length=1, max_length=160)
    areas: List[DraftArea] = Field(default_factory=list)
    gates: List[DraftGate] = Field(default_factory=list)
    exits: List[DraftExit] = Field(default_factory=list)
    routes: List[DraftRoute] = Field(default_factory=list)
    cameras: List[DraftCamera] = Field(default_factory=list)

class PremisesPublishRequest(BaseModel):
    draftId: str = Field(min_length=1, max_length=120)
    dutyOfficerConfirmed: bool
    operatorBadgeId: str = Field(min_length=3, max_length=80)
    digitalSignature: str = Field(pattern=r"^[0-9a-fA-F]{64}$")
