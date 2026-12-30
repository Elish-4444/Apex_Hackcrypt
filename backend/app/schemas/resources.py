from typing import List, Optional
from pydantic import BaseModel

class FieldResourceUnit(BaseModel):
    id: str
    callsign: str
    type: str
    agency: str
    leadOfficer: str
    personnelCount: int
    assignedZoneId: str
    assignedZoneName: str
    status: str
    radioChannel: str
    signalReadiness: int
    specialEquipment: List[str]
    lastCheckIn: str

class ResourceStatusUpdate(BaseModel):
    status: Optional[str] = None
    assignedZoneId: Optional[str] = None
    assignedZoneName: Optional[str] = None
