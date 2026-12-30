from datetime import datetime, timedelta, timezone

import pytest

from app.schemas.ingestion import ConnectorDiagnostics, ConnectorResult
from app.services.ingestion.service import IngestionService


class SequenceWeatherConnector:
    def __init__(self, results: list[ConnectorResult]) -> None:
        self._results = iter(results)

    async def fetch_weather(self, destination_id: str) -> ConnectorResult:
        return next(self._results)


class FixedAirQualityConnector:
    def __init__(self, result: ConnectorResult) -> None:
        self._result = result

    async def fetch_air_quality(self, destination_id: str) -> ConnectorResult:
        return self._result


class MutableClock:
    def __init__(self, now: datetime) -> None:
        self.now = now

    def __call__(self) -> datetime:
        return self.now


class RaisingWeatherConnector:
    async def fetch_weather(self, destination_id: str) -> ConnectorResult:
        raise AttributeError("provider returned a list instead of an object")


class RecordingOSMConnector:
    def __init__(self, at: datetime) -> None:
        self.at = at
        self.zone_ids: list[str | None] = []

    async def fetch_zone_geometries(self, zone_id: str | None) -> ConnectorResult:
        self.zone_ids.append(zone_id)
        return ConnectorResult(
            status="fresh",
            provenance="static",
            records=[{"zoneId": "osm-1"}, {"zoneId": "osm-2"}],
            observedAt=self.at,
            fetchedAt=self.at,
            lastSuccessAt=self.at,
        )


class RecordingAccommodationConnector:
    def __init__(self) -> None:
        self.sector_ids: list[str | None] = []

    def fetch_records(self, sector_id: str | None = None) -> list[dict]:
        self.sector_ids.append(sector_id)
        return [
            {"propertyId": "a", "provenance": "seeded_accommodation_inventory"},
            {"propertyId": "b", "provenance": "seeded_accommodation_inventory"},
        ]

    def get_sector_summary(self) -> list[dict]:
        return []


def weather_success(at: datetime) -> ConnectorResult:
    return ConnectorResult(
        status="fresh",
        provenance="near_realtime",
        records=[
            {
                "destinationId": "nashik-metro",
                "temperatureC": 28.0,
                "heatIndexC": 30.0,
                "observedAt": at.isoformat(),
            }
        ],
        observedAt=at,
        fetchedAt=at,
        lastSuccessAt=at,
    )


def unavailable(code: str, at: datetime) -> ConnectorResult:
    return ConnectorResult(
        status="unavailable",
        provenance="near_realtime",
        fetchedAt=at,
        diagnostics=ConnectorDiagnostics(code=code, message="provider down", retryable=True),
    )


@pytest.mark.asyncio
async def test_refresh_is_partial_when_one_provider_fails() -> None:
    at = datetime.now(timezone.utc)
    service = IngestionService(
        weather_connector=SequenceWeatherConnector([unavailable("weather_down", at)]),
        air_quality_connector=FixedAirQualityConnector(
            ConnectorResult(
                status="fresh",
                provenance="near_realtime",
                records=[{"usAqi": 65, "observedAt": at.isoformat()}],
                observedAt=at,
                fetchedAt=at,
                lastSuccessAt=at,
            )
        ),
    )

    result = await service.refresh_sources(["open_meteo", "air_quality"])

    assert result["status"] == "partial"
    assert result["sources"]["open_meteo"]["status"] == "unavailable"
    assert result["sources"]["air_quality"]["status"] == "fresh"
    assert service.get_latest_records("air_quality") == [
        {
            "usAqi": 65,
            "observedAt": at.isoformat(),
            "sourceType": "near_realtime",
        }
    ]


@pytest.mark.asyncio
async def test_failed_refresh_uses_recent_success_as_stale_data() -> None:
    at = datetime.now(timezone.utc)
    service = IngestionService(
        weather_connector=SequenceWeatherConnector(
            [weather_success(at), unavailable("weather_down", at)]
        )
    )

    first = await service.refresh_sources(["open_meteo"])
    second = await service.refresh_sources(["open_meteo"], force=True)

    assert first["sources"]["open_meteo"]["status"] == "fresh"
    assert second["status"] == "partial"
    assert second["sources"]["open_meteo"]["status"] == "stale"
    assert second["sources"]["open_meteo"]["diagnosticCode"] == "weather_down"
    assert service.get_latest_records("open_meteo")[0]["temperatureC"] == 28.0


@pytest.mark.asyncio
async def test_expired_cache_is_removed_from_latest_records_and_health() -> None:
    at = datetime(2026, 9, 26, 8, 0, tzinfo=timezone.utc)
    clock = MutableClock(at)
    service = IngestionService(
        weather_connector=SequenceWeatherConnector([weather_success(at)]),
        clock=clock,
    )
    await service.refresh_sources(["open_meteo"], force=True)

    clock.now = at + timedelta(hours=2)

    assert service.get_latest_records("open_meteo") == []
    health = service.get_source_health()["open_meteo"]
    assert health["status"] == "unavailable"
    assert health["diagnosticCode"] == "cached_data_expired"


@pytest.mark.asyncio
async def test_stale_source_retries_instead_of_becoming_fresh_from_cache() -> None:
    at = datetime.now(timezone.utc)
    connector = SequenceWeatherConnector(
        [weather_success(at), unavailable("weather_down", at), weather_success(at)]
    )
    service = IngestionService(weather_connector=connector)

    await service.refresh_sources(["open_meteo"], force=True)
    degraded = await service.refresh_sources(["open_meteo"], force=True)
    recovered = await service.refresh_sources(["open_meteo"])

    assert degraded["sources"]["open_meteo"]["status"] == "stale"
    assert recovered["sources"]["open_meteo"]["status"] == "fresh"
    assert recovered["sources"]["open_meteo"]["diagnosticCode"] is None


@pytest.mark.asyncio
async def test_connector_exception_isolated_and_other_sources_continue() -> None:
    at = datetime.now(timezone.utc)
    service = IngestionService(
        weather_connector=RaisingWeatherConnector(),
        air_quality_connector=FixedAirQualityConnector(
            ConnectorResult(
                status="fresh",
                provenance="near_realtime",
                records=[{"usAqi": 40, "observedAt": at.isoformat()}],
                observedAt=at,
                fetchedAt=at,
                lastSuccessAt=at,
            )
        ),
    )

    result = await service.refresh_sources(["open_meteo", "air_quality"], force=True)

    assert result["status"] == "partial"
    assert result["sources"]["open_meteo"]["status"] == "unavailable"
    assert result["sources"]["open_meteo"]["diagnosticCode"] == "connector_exception"
    assert result["sources"]["air_quality"]["status"] == "fresh"


@pytest.mark.asyncio
async def test_manual_ingestion_run_updates_cache_and_health() -> None:
    at = datetime.now(timezone.utc)
    service = IngestionService(
        weather_connector=SequenceWeatherConnector([weather_success(at)])
    )

    run = await service.trigger_run("src-weather", "open_meteo")

    assert run["status"] == "completed"
    assert service.get_source_health()["open_meteo"]["status"] == "fresh"
    assert service.get_latest_records("open_meteo")[0]["temperatureC"] == 28.0


@pytest.mark.asyncio
async def test_default_refresh_does_not_apply_crowd_zone_to_other_sources() -> None:
    at = datetime.now(timezone.utc)
    osm = RecordingOSMConnector(at)
    accommodation = RecordingAccommodationConnector()
    service = IngestionService(
        osm_connector=osm,
        accommodation_connector=accommodation,
    )

    result = await service.refresh_sources(
        ["osm_overpass", "accommodation"], force=True
    )

    assert result["status"] == "completed"
    assert osm.zone_ids == [None]
    assert accommodation.sector_ids == [None]
    assert len(service.get_latest_records("osm_overpass")) == 2
    assert len(service.get_latest_records("accommodation")) == 2


@pytest.mark.asyncio
async def test_all_run_preserves_partial_status_and_record_provenance() -> None:
    at = datetime.now(timezone.utc)
    service = IngestionService(
        weather_connector=SequenceWeatherConnector([unavailable("weather_down", at)]),
        air_quality_connector=FixedAirQualityConnector(unavailable("air_down", at)),
        osm_connector=RecordingOSMConnector(at),
        accommodation_connector=RecordingAccommodationConnector(),
    )

    run = await service.trigger_run("src-orchestrator", "all")

    assert run["status"] == "partial"
    assert run["sourceOutcomes"]["open_meteo"]["status"] == "unavailable"
    assert run["sourceOutcomes"]["air_quality"]["status"] == "unavailable"
    assert {record["provenanceKind"] for record in run["records"]} >= {
        "static",
        "simulated",
    }
