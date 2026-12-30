from typing import Generic, Literal, TypeVar

from pydantic import BaseModel, Field


AIDataT = TypeVar("AIDataT", bound=BaseModel)


class AIDiagnostics(BaseModel):
    code: str
    message: str
    retryable: bool


class AIResult(BaseModel, Generic[AIDataT]):
    status: Literal["available", "unavailable", "invalid_output"]
    data: AIDataT | None = None
    diagnostics: AIDiagnostics | None = None


class SituationAnalysis(BaseModel):
    summary: str = Field(min_length=1)
    computedFacts: list[str] = Field(min_length=1)
    confidenceScore: float | None = Field(default=None, ge=0, le=1)


class StrategyComparison(BaseModel):
    summary: str = Field(min_length=1)
    recommendedStrategy: str | None = None
    confidenceScore: float | None = Field(default=None, ge=0, le=1)


class CauseInference(BaseModel):
    cause: str = Field(min_length=1)
    supportingSignals: list[str] = Field(min_length=1)
    confidenceScore: float = Field(ge=0, le=1)


class IncidentDossier(BaseModel):
    markdown: str = Field(min_length=1)
