from typing import Optional
from pydantic import BaseModel

class OperationalAlert(BaseModel):
    id: str
    title: str
    category: str
    severity: str
    timestamp: str
    locationName: str
    zoneId: str
    metricCurrent: float
    metricThreshold: float
    metricUnit: str
    status: str

class AlertStatusUpdate(BaseModel):
    status: str
