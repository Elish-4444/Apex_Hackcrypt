from typing import Dict, List

from pydantic import BaseModel, ConfigDict, Field, model_validator


class PressureThresholds(BaseModel):
    watch: float = Field(ge=0, le=100)
    warning: float = Field(ge=0, le=100)
    critical: float = Field(ge=0, le=100)

    @model_validator(mode="after")
    def validate_order(self) -> "PressureThresholds":
        if not self.watch < self.warning < self.critical:
            raise ValueError("pressure thresholds must increase")
        return self


class AlertThresholds(BaseModel):
    criticalDensityThreshold: float = Field(gt=0)
    dwellTimeMinutes: int = Field(gt=0)
    soundDecibelLimit: int = Field(gt=0)


class PressureWeights(BaseModel):
    utilization: float = Field(ge=0, le=1)
    trend: float = Field(ge=0, le=1)
    forecast: float = Field(ge=0, le=1)
    dependencyStress: float = Field(ge=0, le=1)

    @model_validator(mode="after")
    def validate_total(self) -> "PressureWeights":
        total = self.utilization + self.trend + self.forecast + self.dependencyStress
        if abs(total - 1.0) > 1e-9:
            raise ValueError("pressure weights must sum to 1")
        return self


class SourceFreshnessPolicy(BaseModel):
    freshForSeconds: int = Field(gt=0)
    staleForSeconds: int = Field(gt=0)

    @model_validator(mode="after")
    def validate_windows(self) -> "SourceFreshnessPolicy":
        if self.staleForSeconds <= self.freshForSeconds:
            raise ValueError("stale window must exceed fresh window")
        return self


class ForecastHorizonConfig(BaseModel):
    label: str = Field(min_length=1)
    minutesOffset: int = Field(ge=0)


class PlaybookDirective(BaseModel):
    agency: str = Field(min_length=1)
    action: str = Field(min_length=1)
    callsign: str | None = None


class ApprovedPlaybook(BaseModel):
    id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    directives: List[PlaybookDirective] = Field(min_length=1)


class RuntimeOperationalConfig(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    profileId: str = Field(min_length=1)
    version: int = Field(ge=1)
    timezone: str = Field(min_length=1)
    thresholds: PressureThresholds
    alertThresholds: AlertThresholds
    pressureWeights: PressureWeights
    sourcePolicies: Dict[str, SourceFreshnessPolicy]
    forecastHorizons: List[ForecastHorizonConfig] = Field(min_length=1)
    playbooks: List[ApprovedPlaybook] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_unique_ids(self) -> "RuntimeOperationalConfig":
        horizon_labels = [horizon.label for horizon in self.forecastHorizons]
        if len(horizon_labels) != len(set(horizon_labels)):
            raise ValueError("forecast horizon labels must be unique")
        playbook_ids = [playbook.id for playbook in self.playbooks]
        if len(playbook_ids) != len(set(playbook_ids)):
            raise ValueError("playbook ids must be unique")
        return self
