import pytest
from pydantic import ValidationError

from app.repositories.runtime_config import (
    InMemoryRuntimeConfigRepository,
    RuntimeConfigConflict,
)
from app.schemas.runtime_config import RuntimeOperationalConfig


def valid_runtime_config(version: int = 1) -> dict:
    return {
        "profileId": "vantage-test-v1",
        "version": version,
        "timezone": "Asia/Kolkata",
        "thresholds": {"watch": 50, "warning": 70, "critical": 85},
        "alertThresholds": {
            "criticalDensityThreshold": 4.5,
            "dwellTimeMinutes": 12,
            "soundDecibelLimit": 95,
        },
        "pressureWeights": {
            "utilization": 0.5,
            "trend": 0.2,
            "forecast": 0.2,
            "dependencyStress": 0.1,
        },
        "sourcePolicies": {
            "open_meteo": {"freshForSeconds": 900, "staleForSeconds": 3600}
        },
        "forecastHorizons": [
            {"label": "T+15m", "minutesOffset": 15},
            {"label": "T+30m", "minutesOffset": 30},
        ],
        "playbooks": [
            {
                "id": "PLAYBOOK-1",
                "title": "Meter ingress",
                "directives": [
                    {"agency": "traffic", "action": "Meter inbound traffic"}
                ],
            }
        ],
    }


def test_runtime_config_rejects_invalid_threshold_order() -> None:
    payload = valid_runtime_config()
    payload["thresholds"] = {"watch": 70, "warning": 50, "critical": 40}

    with pytest.raises(ValidationError, match="must increase"):
        RuntimeOperationalConfig.model_validate(payload)


def test_runtime_config_rejects_weights_that_do_not_sum_to_one() -> None:
    payload = valid_runtime_config()
    payload["pressureWeights"]["utilization"] = 0.9

    with pytest.raises(ValidationError, match="sum to 1"):
        RuntimeOperationalConfig.model_validate(payload)


def test_update_rejects_stale_version() -> None:
    repository = InMemoryRuntimeConfigRepository()
    initial = RuntimeOperationalConfig.model_validate(valid_runtime_config())
    repository.create("org-1", "event-1", initial)

    with pytest.raises(RuntimeConfigConflict):
        repository.update(
            "org-1",
            "event-1",
            RuntimeOperationalConfig.model_validate(valid_runtime_config(version=4)),
            expected_version=3,
        )


def test_update_increments_version() -> None:
    repository = InMemoryRuntimeConfigRepository()
    initial = RuntimeOperationalConfig.model_validate(valid_runtime_config())
    repository.create("org-1", "event-1", initial)

    updated = repository.update(
        "org-1",
        "event-1",
        initial,
        expected_version=1,
    )

    assert updated.version == 2
