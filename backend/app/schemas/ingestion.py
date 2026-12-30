from datetime import datetime
from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, Field


ConnectorStatus = Literal["fresh", "stale", "unavailable"]
ProvenanceKind = Literal[
    "observed",
    "near_realtime",
    "static",
    "derived",
    "predicted",
    "simulated",
    "synthetic",
    "manual",
    "cached",
]
RecordT = TypeVar("RecordT")


class ConnectorDiagnostics(BaseModel):
    code: str
    message: str
    retryable: bool


class ConnectorResult(BaseModel, Generic[RecordT]):
    status: ConnectorStatus
    provenance: ProvenanceKind
    records: list[RecordT] = Field(default_factory=list)
    observedAt: datetime | None = None
    fetchedAt: datetime
    lastSuccessAt: datetime | None = None
    diagnostics: ConnectorDiagnostics | None = None

    def __iter__(self):
        return iter(self.records)

    def __len__(self):
        return len(self.records)

    def __getitem__(self, item):
        return self.records[item]
