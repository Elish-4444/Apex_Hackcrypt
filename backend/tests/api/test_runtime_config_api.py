from fastapi.testclient import TestClient

from app.main import app
from app.repositories.runtime_config import (
    RuntimeConfigConflict,
    RuntimeConfigUnavailable,
)
from tests.unit.test_runtime_config import valid_runtime_config


client = TestClient(app)


class ConflictingRuntimeConfigService:
    def get(self):
        raise RuntimeConfigUnavailable("missing")

    def update(self, config, expected_version: int):
        raise RuntimeConfigConflict("stale")


def test_runtime_config_update_requires_matching_version(monkeypatch) -> None:
    from app.routes import settings_routes

    monkeypatch.setattr(
        settings_routes,
        "runtime_config_service",
        ConflictingRuntimeConfigService(),
    )

    response = client.put(
        "/api/v1/settings/runtime",
        headers={"If-Match": '"3"'},
        json=valid_runtime_config(version=4),
    )

    assert response.status_code == 409
    assert response.json()["detail"]["code"] == "runtime_config_conflict"


def test_missing_runtime_config_is_service_unavailable(monkeypatch) -> None:
    from app.routes import settings_routes

    monkeypatch.setattr(
        settings_routes,
        "runtime_config_service",
        ConflictingRuntimeConfigService(),
    )

    response = client.get("/api/v1/settings/runtime")

    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "runtime_config_unavailable"
