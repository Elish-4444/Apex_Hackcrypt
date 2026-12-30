from typing import List, Optional
from pydantic import BaseModel

class ThresholdConfig(BaseModel):
    criticalDensityThreshold: float
    dwellTimeMinutes: int
    soundDecibelLimit: int

class AuditLogEntry(BaseModel):
    id: str
    timestamp: str
    operatorId: str
    action: str
    resource: str
    clearanceRequired: str
    cryptoSignature: str
    status: str

class AuditLogCreate(BaseModel):
    action: str
    resource: str
    clearanceRequired: str = "L2-Tactical"
    status: str = "AUTHORIZED"
