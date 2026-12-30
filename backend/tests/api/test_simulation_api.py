from fastapi.testclient import TestClient

from app.main import app
from app.services.ingestion.service import ingestion_service


client = TestClient(app)


def test_simulation_endpoint_returns_explainable_simulated_projection() -> None:
    response = client.post(
        "/api/v1/simulations/run",
        json={
            "scenarioName": "Demo surge",
            "zoneId": "zone-ramkund",
            "crowdMultiplier": 1.7,
            "inflowMultiplier": 1.5,
            "trafficCongestionPercent": 88,
            "availableResourcePercent": 55,
        },
    )

    assert response.status_code == 200
    payload = response.json()
    assert payload["provenance"] == "simulated"
    assert payload["projected"]["crowd"] > payload["baseline"]["crowd"]
    assert payload["assumptions"]
    assert payload["inputSources"]
    assert all("reason" in item for item in payload["recommendations"])


def test_simulation_endpoint_rejects_out_of_range_inputs() -> None:
    response = client.post(
        "/api/v1/simulations/run",
        json={
            "scenarioName": "Impossible multiplier",
            "crowdMultiplier": 0,
        },
    )

    assert response.status_code == 422


def test_operations_snapshot_exposes_truthful_source_context() -> None:
    response = client.get("/api/v1/operations/snapshot")

    assert response.status_code == 200
    source_context = response.json()["sourceContext"]
    assert source_context["synthetic"]["classification"] == "simulated"
    assert source_context["accommodation"]["classification"] == "simulated"
    assert source_context["gtfs"]["classification"] == "static"


def test_operations_snapshot_fuses_latest_environment_records(monkeypatch) -> None:
    records = {
        "open_meteo": [
                {
                    "temperatureC": 28.0,
                    "apparentTemperatureC": 29.7,
                    "heatIndexC": 30.2,
                    "precipitationMm": 0.0,
                    "observedAt": "2026-09-26T14:15:00",
                }
        ],
        "air_quality": [
                {
                    "usAqi": 65,
                    "category": "moderate",
                    "pm25UgM3": 9.8,
                    "observedAt": "2026-09-26T13:30:00",
                }
        ],
    }
    monkeypatch.setattr(
        ingestion_service,
        "get_latest_records",
        lambda source_type: records.get(source_type, []),
    )

    response = client.get("/api/v1/operations/snapshot")

    assert response.status_code == 200
    assert response.json()["weather"]["temperatureC"] == 28.0
    assert response.json()["weather"]["sourceType"] == "near_realtime"
    assert response.json()["airQuality"]["usAqi"] == 65


def test_health_does_not_claim_live_telemetry_before_refresh(monkeypatch) -> None:
    monkeypatch.setattr(ingestion_service, "_source_health", {})

    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["telemetryLive"] is False
    assert response.json()["freshSources"] == []
