from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_operations_intelligence_and_derived_alert_endpoints() -> None:
    intelligence = client.get("/api/v1/operations/intelligence")
    alerts = client.get("/api/v1/alerts/derived")

    assert intelligence.status_code == 200
    assert alerts.status_code == 200
    payload = intelligence.json()
    assert payload["generatedAt"]
    assert isinstance(payload["alerts"], list)
    assert isinstance(payload["recommendations"], list)
    assert alerts.json() == payload["alerts"]


def test_snapshot_contains_additive_derived_intelligence() -> None:
    response = client.get("/api/v1/operations/snapshot")

    assert response.status_code == 200
    assert isinstance(response.json()["derivedAlerts"], list)
    assert isinstance(response.json()["recommendations"], list)


def test_planning_session_contains_live_recommendations() -> None:
    response = client.post(
        "/api/v1/planning/sessions",
        json={"incidentId": "INC-2026-0001", "zoneId": "zone-ramkund"},
    )

    assert response.status_code == 200
    assert isinstance(response.json()["liveRecommendations"], list)
