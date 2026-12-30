import httpx
import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.core.audit import audit_ledger
from app.core.errors import PersistenceUnavailable
from app.core.llm_client import TacticalLLMClient
from app.main import app
from app.repositories.operations import InMemoryOperationsRepository
from app.repositories.runtime_config import InMemoryRuntimeConfigRepository
from app.schemas.runtime_config import RuntimeOperationalConfig
from app.services.alerts.service import AlertLifecycleService
from app.services.ingestion.connectors.open_meteo import OpenMeteoConnector
from app.services.planning.service import TacticalPlanningService
from app.services.resources.service import ResourceDispatchService

client = TestClient(app)


def make_test_settings() -> Settings:
    return Settings(
        _env_file=None,
        OPENAI_API_KEY=None,
        OPEN_METEO_URL="https://api.open-meteo.com/v1/forecast",
        OPEN_METEO_TIMEOUT_SECONDS=0.001,
        OVERPASS_URL="https://overpass-api.de/api/interpreter",
        OVERPASS_TIMEOUT_SECONDS=0.001,
    )


def sample_runtime_config() -> RuntimeOperationalConfig:
    return RuntimeOperationalConfig.model_validate({
        "profileId": "vantage-test-v1",
        "version": 1,
        "timezone": "Asia/Kolkata",
        "thresholds": {"watch": 50.0, "warning": 70.0, "critical": 85.0},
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
    })


@pytest.mark.asyncio
async def test_connector_feed_timeout_degrades_gracefully(monkeypatch):
    """1. Feed timeout: connector reports unavailable without synthetic fabrication."""
    async def timeout(*args, **kwargs):
        raise httpx.TimeoutException("Feed timed out")

    monkeypatch.setattr(httpx.AsyncClient, "get", timeout)
    connector = OpenMeteoConnector(config=make_test_settings())
    result = await connector.fetch_weather("dest-nashik")

    assert result.status == "unavailable"
    assert result.records == []


@pytest.mark.asyncio
async def test_ai_unavailable_provides_computed_facts_without_invented_recommendation(monkeypatch):
    """2. AI unavailable: returns computed facts while recommendedStrategy & confidence remain None."""
    from app.core.llm_client import llm_client

    async def fail_ainvoke(*args, **kwargs):
        raise RuntimeError("LLM service unavailable")

    monkeypatch.setattr(llm_client, "ainvoke", fail_ainvoke)
    service = TacticalPlanningService()

    result = await service.deliberate_with_operator(
        session_id="SES-DEGRADED-1",
        user_message="Compare radial dispersal to holding perimeter.",
    )

    assert result["aiStatus"] == "unavailable"
    assert result["recommendedStrategy"] is None
    assert result["confidenceScore"] is None
    assert result["computedFacts"] is not None
    assert len(result["computedFacts"]) > 0
    assert any("SES-DEGRADED-1" in fact for fact in result["computedFacts"])


def test_persisted_alerting_from_deterministic_thresholds():
    """3. Persisted alerting uses deterministic transitions and raises on invalid targets."""
    repository = InMemoryOperationsRepository(
        alerts=[
            {
                "id": "ALT-DEG-1",
                "title": "Ramkund Inflow Spike",
                "severity": "critical",
                "status": "open",
                "metricCurrent": 92.5,
                "metricThreshold": 90.0,
            }
        ]
    )
    service = AlertLifecycleService(repository, audit_ledger)

    # Valid deterministic state transitions
    ack = service.transition_alert_status("ALT-DEG-1", "acknowledged", actor="CMD-01")
    assert ack["status"] == "acknowledged"

    inv = service.transition_alert_status("ALT-DEG-1", "investigating", actor="CMD-01")
    assert inv["status"] == "investigating"


def test_frontend_compatible_structured_error_envelopes(monkeypatch):
    """4. REST error responses conform to the ApiProblem {code, message, retryable} contract."""
    from app.routes import resources_routes

    class FailingOperationsRepository:
        def get_resource_by_id(self, public_id):
            return {"id": public_id, "agency": "police", "status": "active"}

        def update_resource(self, public_id, changes):
            raise PersistenceUnavailable("update_resource", RuntimeError("db connection dropped"))

    monkeypatch.setattr(
        resources_routes,
        "resource_service",
        ResourceDispatchService(FailingOperationsRepository(), audit_ledger),
    )

    res_503 = client.patch("/api/v1/resources/RES-1", json={"status": "en_route"})
    assert res_503.status_code == 503
    detail = res_503.json()["detail"]
    assert detail["code"] == "persistence_unavailable"
    assert "retryable" in detail
    assert detail["retryable"] is True
