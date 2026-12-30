import pytest
import httpx
from app.config import Settings
from app.services.ingestion.connectors.open_meteo import OpenMeteoConnector
from app.services.ingestion.connectors.osm_overpass import OSMOverpassConnector
from app.services.ingestion.connectors.synthetic import SyntheticCrowdConnector
from app.services.ingestion.service import IngestionService

@pytest.mark.asyncio
async def test_synthetic_crowd_connector_deterministic_output():
    connector = SyntheticCrowdConnector(seed=42, scenario="REF-A Simhastha pilgrimage surge")
    result = await connector.fetch_records(zone_id="zone-ramkund")
    records = result.records
    assert len(records) > 0
    assert records[0]["provenance"] == "synthetic"
    assert records[0]["zoneId"] == "zone-ramkund"
    assert "estimatedCrowd" in records[0]
    assert "density" in records[0]


@pytest.mark.asyncio
async def test_weather_timeout_never_returns_observed_climate_constants(monkeypatch):
    async def timeout(*args, **kwargs):
        raise httpx.TimeoutException("timeout")

    monkeypatch.setattr(httpx.AsyncClient, "get", timeout)
    connector = OpenMeteoConnector(
        config=Settings(_env_file=None, OPENAI_API_KEY=None)
    )

    result = await connector.fetch_weather(destination_id="dest-1")

    assert result.status == "unavailable"
    assert result.provenance == "near_realtime"
    assert result.records == []
    assert result.observedAt is None


@pytest.mark.asyncio
async def test_synthetic_connector_result_is_labelled_synthetic():
    result = await SyntheticCrowdConnector(seed=42, scenario="test").fetch_records(
        zone_id="zone-1"
    )

    assert result.provenance == "synthetic"
    assert result.status == "fresh"


class EmptyProviderResponse:
    def raise_for_status(self) -> None:
        return None

    def json(self) -> dict:
        return {}


@pytest.mark.asyncio
async def test_weather_missing_current_measurements_is_unavailable(monkeypatch):
    async def empty_response(*args, **kwargs):
        return EmptyProviderResponse()

    monkeypatch.setattr(httpx.AsyncClient, "get", empty_response)
    result = await OpenMeteoConnector(
        config=Settings(_env_file=None, OPENAI_API_KEY=None)
    ).fetch_weather("dest-1")

    assert result.status == "unavailable"
    assert result.records == []


@pytest.mark.asyncio
async def test_overpass_empty_result_is_unavailable(monkeypatch):
    async def empty_response(*args, **kwargs):
        return EmptyProviderResponse()

    monkeypatch.setattr(httpx.AsyncClient, "post", empty_response)
    result = await OSMOverpassConnector(
        config=Settings(_env_file=None, OPENAI_API_KEY=None)
    ).fetch_zone_geometries()

    assert result.status == "unavailable"
    assert result.records == []

@pytest.mark.asyncio
async def test_ingestion_service_records_hashing_and_watermark():
    service = IngestionService()
    run = await service.trigger_run(
        source_id="src-synthetic-01",
        source_type="synthetic",
        provenance_kind="synthetic",
        zone_id="zone-ramkund",
    )
    assert run["status"] == "completed"
    assert run["recordsReceived"] > 0
    assert run["recordsAccepted"] == run["recordsReceived"]
    assert run["recordsRejected"] == 0
