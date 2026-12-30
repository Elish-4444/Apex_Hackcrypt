from typing import List, Literal, Optional
from pydantic import BaseModel, Field

class AgencyDirective(BaseModel):
    id: str
    agency: str
    callsign: str
    frequency: str
    leadUnit: str
    unitCount: int
    location: str
    action: str
    status: str
    milestoneChecked: bool
    timestamp: str
    operatorBadgeId: Optional[str] = None
    digitalSignature: Optional[str] = None
    idempotentOrderId: Optional[str] = None

class DirectiveToggleRequest(BaseModel):
    milestoneChecked: Optional[bool] = None
    status: Optional[str] = None

class DirectiveDispatchRequest(BaseModel):
    operatorBadgeId: str = Field(min_length=3, max_length=80)
    digitalSignature: str = Field(pattern=r"^[0-9a-fA-F]{64}$")
    idempotentOrderId: str = Field(min_length=3, max_length=120)

class IncidentClosureRequest(BaseModel):
    closureReason: Literal["crowd_cleared", "handed_over", "false_alert", "other"]
    closureNote: str = Field(min_length=3, max_length=1000)
    operatorBadgeId: str = Field(min_length=3, max_length=80)
    digitalSignature: str = Field(pattern=r"^[0-9a-fA-F]{64}$")

class ActiveIncident(BaseModel):
    id: str
    title: str
    zone: str
    severity: str
    crowdCount: int
    peakDensity: float
    startTime: str
    status: str
    selectedStrategy: str
    directives: List[AgencyDirective]

class IncidentCreateRequest(BaseModel):
    title: str
    zone: str
    severity: str = "warning"
    crowdCount: int = 1000
    peakDensity: float = 3.5
    selectedStrategy: str = "Standard Ingress Metering"
    directives: Optional[List[AgencyDirective]] = Field(default_factory=list)
