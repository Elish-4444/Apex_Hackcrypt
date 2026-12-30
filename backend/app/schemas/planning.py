from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field

class StrategicOption(BaseModel):
    id: str
    title: str
    subtitle: str
    riskScore: int
    containmentEtaMinutes: int
    resourceCommitmentPercentage: int
    interventions: List[str]
    reversibility: str
    tradeoffs: List[str]

class PlanningSessionCreate(BaseModel):
    incidentId: str
    zoneId: Optional[str] = None
    problemStatement: Optional[str] = None

class PlanningSession(BaseModel):
    sessionId: str
    incidentId: str
    zoneId: str
    problemStatement: str
    status: str
    recommendedOptions: List[StrategicOption]
    selectedOptionId: Optional[str] = None
    authorizedAt: Optional[str] = None
    authorizedBy: Optional[str] = None
    liveRecommendations: List[Dict[str, Any]] = Field(default_factory=list)

class AuthorizePlanRequest(BaseModel):
    selectedOptionId: str
    operatorBadgeId: str
    digitalSignature: str
