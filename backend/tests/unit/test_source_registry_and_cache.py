from datetime import datetime, timedelta, timezone

import pytest

from app.schemas.ingestion import ConnectorResult
from app.services.ingestion.cache import ConnectorCache
from app.services.ingestion.connectors.accommodation import AccommodationConnector
from app.services.ingestion.connectors.gtfs import GTFSConnector
from app.services.ingestion.source_catalog import SOURCE_CATALOG


def test_source_catalog_does_not_claim_seeded_sources_are_live() -> None:
    assert SOURCE_CATALOG["open_meteo"].classification == "near_realtime"
    assert SOURCE_CATALOG["osm_overpass"].classification == "static"
    assert SOURCE_CATALOG["gtfs"].classification == "static"
    assert SOURCE_CATALOG["accommodation"].classification == "simulated"
    assert SOURCE_CATALOG["synthetic"].classification == "simulated"


@pytest.mark.asyncio
async def test_seeded_connectors_report_honest_provenance() -> None:
    gtfs = await GTFSConnector(gtfs_zip_path="missing.zip").fetch_feed()
    accommodation = AccommodationConnector().fetch_records()

    assert gtfs.provenance == "static"
    assert {record["sourceType"] for record in gtfs.records} == {"static"}
    assert {record["provenance"] for record in gtfs.records} == {"seeded_gtfs_schedule"}
    assert {record["sourceType"] for record in accommodation} == {"simulated"}
    assert {record["provenance"] for record in accommodation} == {"seeded_accommodation_inventory"}


def test_connector_cache_marks_old_success_stale_and_then_expires() -> None:
    cached_at = datetime(2026, 9, 26, 8, 0, tzinfo=timezone.utc)
    cache = ConnectorCache()
    result = ConnectorResult(
        status="fresh",
        provenance="observed",
        records=[{"temperatureC": 28.0}],
        observedAt=cached_at,
        fetchedAt=cached_at,
        lastSuccessAt=cached_at,
    )
    cache.set("open_meteo", result, fresh_for_seconds=600, stale_for_seconds=1800)

    fresh = cache.get("open_meteo", now=cached_at + timedelta(minutes=5))
    stale = cache.get("open_meteo", now=cached_at + timedelta(minutes=20))
    expired = cache.get("open_meteo", now=cached_at + timedelta(minutes=31))

    assert fresh is not None and fresh.status == "fresh"
    assert stale is not None and stale.status == "stale"
    assert stale.records == [{"temperatureC": 28.0}]
    assert expired is None
