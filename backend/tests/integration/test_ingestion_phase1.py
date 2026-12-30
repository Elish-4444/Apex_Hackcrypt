import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.ingestion.connectors.accommodation import AccommodationConnector
from app.services.ingestion.connectors.gtfs import GTFSConnector
from app.services.routing.otp_adapter import OpenTripPlannerAdapter

client = TestClient(app)


# --------------------------------------------------------------------------
# Accommodation Inventory & Slack Tests (FR-DAT-01, FR-HOS-01)
# --------------------------------------------------------------------------

def test_accommodation_connector_metrics():
    conn = AccommodationConnector()
    records = conn.fetch_records()
    assert len(records) >= 8

    # Verify sector coverage
    sector_ids = {r["sectorId"] for r in records}
    assert "zone-ramkund" in sector_ids or "zone-panchavati" in sector_ids
    assert "zone-tapovan" in sector_ids
    assert "zone-cbs" in sector_ids
    assert "zone-nashik-road" in sector_ids

    # Verify bed accounting math: total = occupied + slack
    for r in records:
        assert r["totalCapacityBeds"] == r["occupiedBeds"] + r["availableSlackBeds"]
        assert 0.0 <= r["occupancyPercent"] <= 100.0
        assert r["provenance"] == "seeded_accommodation_inventory"
        assert r["sourceType"] == "simulated"


def test_accommodation_sector_summary_and_slack():
    conn = AccommodationConnector()
    summary = conn.get_sector_summary()
    assert len(summary) >= 4

    # Tapovan must have massive slack capacity (overflow grounds)
    tapovan_sector = next((s for s in summary if s["sectorId"] == "zone-tapovan"), None)
    assert tapovan_sector is not None
    assert tapovan_sector["availableSlackBeds"] >= 10000
    assert tapovan_sector["criticalSaturation"] is False


def test_accommodation_dynamic_occupancy_update():
    conn = AccommodationConnector()
    prop_id = "ACC-PANCH-001"
    initial = next(p for p in conn.fetch_records() if p["propertyId"] == prop_id)
    initial_occ = initial["occupiedBeds"]

    # Allocate 10 beds
    conn.update_occupancy(prop_id, delta_beds=10)
    updated = next(p for p in conn.fetch_records() if p["propertyId"] == prop_id)
    assert updated["occupiedBeds"] == initial_occ + 10
    assert updated["availableSlackBeds"] == initial["availableSlackBeds"] - 10


# --------------------------------------------------------------------------
# GTFS Transit Schedule & Route Tests (FR-DAT-02, FR-TRN-07)
# --------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_gtfs_connector_feed_extraction():
    conn = GTFSConnector()
    records = await conn.fetch_feed()
    assert len(records) >= 4

    for r in records:
        assert "routeId" in r
        assert "headwayMinutes" in r
        assert r["headwayMinutes"] > 0
        assert "hourlyCapacityPax" in r
        assert r["hourlyCapacityPax"] > 0
        assert r["corridorStatus"] in ("NORMAL", "CONGESTED")
        assert r["provenance"] in {"local_gtfs_archive", "seeded_gtfs_schedule"}
        assert r["sourceType"] == "static"


# --------------------------------------------------------------------------
# OTP 2.x Multimodal Routing Adapter Tests (OSS-01, FR-OPT-02)
# --------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_otp_adapter_plan_and_resilient_fallback():
    adapter = OpenTripPlannerAdapter(base_url="http://localhost:8080/otp/gtfs/v1")
    
    # Ramkund Sacred Basin to Tapovan Overflow Grounds (~2.5 km)
    ramkund_lat, ramkund_lon = 20.0078, 73.7915
    tapovan_lat, tapovan_lon = 19.9982, 73.8055

    plan = await adapter.plan_itinerary(
        from_lat=ramkund_lat,
        from_lon=ramkund_lon,
        to_lat=tapovan_lat,
        to_lon=tapovan_lon
    )

    assert plan["status"] == "SUCCESS"
    assert plan["durationMinutes"] > 0
    assert plan["walkDistanceMeters"] > 0
    assert plan["straightLineDistanceMeters"] > 1000
    assert len(plan["legs"]) >= 1


@pytest.mark.asyncio
async def test_otp_adapter_travel_time_matrix():
    adapter = OpenTripPlannerAdapter()
    origins = [
        {"lat": 20.0078, "lon": 73.7915},  # Ramkund
        {"lat": 20.0042, "lon": 73.7928}   # Panchavati
    ]
    destinations = [
        {"lat": 19.9982, "lon": 73.8055},  # Tapovan
        {"lat": 19.9972, "lon": 73.7845}   # CBS
    ]

    matrix = await adapter.get_travel_time_matrix(origins, destinations)
    assert len(matrix) == 2
    assert len(matrix[0]) == 2
    assert len(matrix[1]) == 2
    for row in matrix:
        for duration_min in row:
            assert duration_min > 0


# --------------------------------------------------------------------------
# Ingestion API Endpoints Integration Tests (Mounted in main.py)
# --------------------------------------------------------------------------

def test_api_ingestion_sources():
    res = client.get("/api/v1/ingestion/sources")
    assert res.status_code == 200
    data = res.json()
    assert "connectors" in data
    assert "accommodation" in data["connectors"]
    assert "gtfs_transit" in data["connectors"]
    assert "open_meteo" in data["connectors"]
    assert "otp2_multimodal_router" in data["connectors"]


def test_api_trigger_accommodation_ingestion_run():
    res = client.post("/api/v1/ingestion/runs", json={
        "source_id": "src-pms-nashik",
        "source_type": "accommodation",
        "provenance_kind": "observed"
    })
    assert res.status_code == 200
    run_data = res.json()
    assert run_data["status"] == "completed"
    assert run_data["recordsReceived"] >= 8
    assert run_data["recordsAccepted"] >= 8
    assert run_data["recordsRejected"] == 0


def test_api_trigger_gtfs_ingestion_run():
    res = client.post("/api/v1/ingestion/runs", json={
        "source_id": "src-citilinc-feed",
        "source_type": "gtfs",
        "provenance_kind": "observed"
    })
    assert res.status_code == 200
    run_data = res.json()
    assert run_data["status"] == "completed"
    assert run_data["recordsReceived"] >= 4
    assert run_data["recordsAccepted"] >= 4


def test_api_ingestion_runs_history():
    res = client.get("/api/v1/ingestion/runs")
    assert res.status_code == 200
    data = res.json()
    assert data["totalRuns"] >= 2
    assert len(data["runs"]) >= 2


def test_api_accommodation_slack_summary():
    res = client.get("/api/v1/ingestion/accommodation/summary")
    assert res.status_code == 200
    summary = res.json()
    assert summary["totalEventBeds"] > 25000
    assert summary["totalAvailableSlackBeds"] > 15000
    assert len(summary["sectors"]) >= 4


def test_api_routing_plan():
    res = client.post("/api/v1/routing/plan", json={
        "origin_lat": 20.0078,
        "origin_lon": 73.7915,
        "dest_lat": 19.9982,
        "dest_lon": 73.8055,
        "modes": "WALK,TRANSIT"
    })
    assert res.status_code == 200
    plan = res.json()
    assert plan["status"] == "SUCCESS"
    assert plan["durationMinutes"] > 0
    assert len(plan["legs"]) >= 1
