import pytest
from app.services.ingestion.service import IngestionService
from app.services.ingestion.connectors.open_meteo import OpenMeteoConnector
from app.services.ingestion.connectors.osm_overpass import OSMOverpassConnector
from app.services.ingestion.connectors.gtfs import GTFSConnector

@pytest.mark.asyncio
async def test_open_meteo_connector_heat_index():
    print("\n[TEST: test_open_meteo_connector_heat_index]")
    connector = OpenMeteoConnector()
    print("  [INPUT]  Target Destination: 'nashik-metro' (lat: 19.9975, lon: 73.7898)")
    result = await connector.fetch_weather(destination_id="nashik-metro")
    if result.status == "unavailable":
        pytest.skip(f"Open-Meteo unavailable: {result.diagnostics.message}")
    records = result.records
    assert len(records) == 1
    rec = records[0]
    print(f"  [OUTPUT] Ingested Weather: temp={rec['temperatureC']}°C, rh={rec['relativeHumidity']}%, heatIndex={rec['heatIndexC']}°C, provenance='{rec['provenance']}'")
    assert rec["provenance"] == "open_meteo"
    assert rec["sourceType"] == "near_realtime"
    assert "temperatureC" in rec
    assert "heatIndexC" in rec
    assert rec["heatIndexC"] > 0

@pytest.mark.asyncio
async def test_osm_overpass_connector_boundaries():
    print("\n[TEST: test_osm_overpass_connector_boundaries]")
    connector = OSMOverpassConnector()
    result = await connector.fetch_zone_geometries()
    if result.status == "unavailable":
        pytest.skip(f"Overpass unavailable: {result.diagnostics.message}")
    zones = result.records
    print(f"  [OUTPUT] Ingested Zones Count: {len(zones)}")
    for z in zones[:5]:
        print(f"    - Zone: id='{z['zoneId']}', name='{z['name']}', placeType='{z.get('placeType')}', provenance='{z['provenance']}'")
    assert len(zones) >= 3
    assert all(z["zoneId"].startswith("osm-") for z in zones)
    assert all("name" in z and z["name"] for z in zones)
    assert all("boundary" in z and z["boundary"] is not None for z in zones)
    assert all(z["provenance"] == "static" for z in zones)
    assert any("Panchavati" in z["name"] for z in zones)

@pytest.mark.asyncio
async def test_gtfs_connector_vehicle_telemetry():
    print("\n[TEST: test_gtfs_connector_vehicle_telemetry]")
    connector = GTFSConnector()
    result = await connector.fetch_feed()
    records = result.records
    print(f"  [OUTPUT] Ingested Transit Records: {len(records)}")
    for r in records:
        print(f"    - Route: {r['routeId']}, Vehicle: {r['vehicleId']}, Occupancy: {r['occupancyPercent']}%, Delay: {r['delayMinutes']}m")
    assert len(records) >= 3
    assert all("routeId" in r and "occupancyPercent" in r for r in records)

@pytest.mark.asyncio
async def test_ingestion_service_deduplication_and_watermark_progression():
    print("\n[TEST: test_ingestion_service_deduplication_and_watermark_progression]")
    service = IngestionService()

    # First run
    input_run1 = {
        "source_id": "src-syn-01",
        "source_type": "synthetic",
        "zone_id": "zone-ramkund",
        "seed": 100,
        "step": 1,
        "timestamp": "2026-03-24T10:00:00Z"
    }
    print(f"  [INPUT RUN 1] {input_run1}")
    run1 = await service.trigger_run(**input_run1)
    print(f"  [OUTPUT RUN 1] status='{run1['status']}', accepted={run1['recordsAccepted']}, rejected={run1['recordsRejected']}")
    assert run1["status"] == "completed"
    assert run1["recordsAccepted"] == 1
    assert run1["recordsRejected"] == 0
    wm1 = service.get_watermark("src-syn-01")
    print(f"  [OUTPUT RUN 1] Watermark Advanced to: {wm1}")
    assert wm1 == "2026-03-24T10:00:00Z"

    # Duplicate run with identical seed, step, and timestamp
    print(f"  [INPUT RUN 2 - DUPLICATE] Re-triggering identical payload")
    run2 = await service.trigger_run(**input_run1)
    print(f"  [OUTPUT RUN 2 - DEDUPLICATION] status='{run2['status']}', accepted={run2['recordsAccepted']}, rejected={run2['recordsRejected']} (Detected SHA-256 duplicate)")
    assert run2["status"] == "completed"
    assert run2["recordsReceived"] == 1
    assert run2["recordsAccepted"] == 0
    assert run2["recordsRejected"] == 1

@pytest.mark.asyncio
async def test_ingestion_service_invalid_source_handled_gracefully():
    print("\n[TEST: test_ingestion_service_invalid_source_handled_gracefully]")
    service = IngestionService()
    invalid_input = {
        "source_id": "src-invalid",
        "source_type": "unsupported_source_type",
        "zone_id": "zone-nowhere"
    }
    print(f"  [INPUT]  {invalid_input}")
    run = await service.trigger_run(**invalid_input)
    print(f"  [OUTPUT] Gracefully Failed: status='{run['status']}', error='{run['errorDetail']}', accepted={run['recordsAccepted']}")
    assert run["status"] == "failed"
    assert "Unsupported source_type" in run["errorDetail"]
    assert run["recordsAccepted"] == 0
