from typing import List, Optional, Dict, Any
from pydantic import BaseModel

class TimelineItem(BaseModel):
    timestamp: str
    description: str
    source: str

class ComplianceSignoff(BaseModel):
    signedBy: str
    signedAt: str
    digestHash: str

class IncidentReport(BaseModel):
    reportId: str
    incidentId: str
    incidentName: str
    organizationId: str
    environment: str
    startTime: str
    endTime: str
    peakCrowdCount: int
    peakDensitySqm: float
    criticalAlertCount: int
    authorizedStrategies: List[str]
    operatorBadgeId: str
    summaryExecutive: str
    timelineChronology: List[TimelineItem]
    complianceSignoff: ComplianceSignoff

class HistoricalEventRecord(BaseModel):
    id: str
    title: str
    type: str
    siteName: str
    dateStart: str
    dateEnd: str
    totalFootfallEstimate: int
    maxPressureIndex: int
    status: str
    reportId: Optional[str] = None
