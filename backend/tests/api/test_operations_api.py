import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_operations_snapshot_structure_and_metrics():
    print("\n[TEST: test_operations_snapshot_structure_and_metrics]")
    print("  [INPUT]  GET /api/v1/operations/snapshot")
    res = client.get("/api/v1/operations/snapshot")
    assert res.status_code == 200
    data = res.json()
    print(f"  [OUTPUT] HTTP {res.status_code} -> summary={data['summary']}, total_zones={len(data['zones'])}, globalCriticality='{data['globalCriticality']}'")
    assert "summary" in data
    assert "zones" in data
    assert len(data["zones"]) > 0
    assert "pressureIndex" in data["summary"]
    assert "activeSurgeEvents" in data

    first_zone = data["zones"][0]
    print(f"  [OUTPUT] Sample Zone '{first_zone.get('id')}': PI={first_zone.get('pressureIndex')}, tier='{first_zone.get('tier')}', slack={first_zone.get('slackCapacity')}")
    assert "pressureIndex" in first_zone
    assert "tier" in first_zone
    assert first_zone["tier"] in ["normal", "watch", "warning", "critical"]
    assert "slackCapacity" in first_zone

def test_operations_zones_list_and_single_zone():
    print("\n[TEST: test_operations_zones_list_and_single_zone]")
    print("  [INPUT]  GET /api/v1/operations/zones")
    res = client.get("/api/v1/operations/zones")
    assert res.status_code == 200
    zones = res.json()
    assert len(zones) > 0
    zone_id = zones[0].get("id") or zones[0].get("zoneId")
    print(f"  [OUTPUT] Total Zones Returned: {len(zones)}. Querying single zone: '{zone_id}'")

    print(f"  [INPUT]  GET /api/v1/operations/zones/{zone_id}")
    res_single = client.get(f"/api/v1/operations/zones/{zone_id}")
    assert res_single.status_code == 200
    single = res_single.json()
    print(f"  [OUTPUT] HTTP {res_single.status_code} -> name='{single.get('name')}', PI={single.get('pressureIndex')}, tier='{single.get('tier')}'")
    assert single.get("id") == zone_id or single.get("zoneId") == zone_id
    assert "pressureIndex" in single

def test_operations_zone_not_found():
    print("\n[TEST: test_operations_zone_not_found]")
    print("  [INPUT]  GET /api/v1/operations/zones/non-existent-zone-xyz")
    res = client.get("/api/v1/operations/zones/non-existent-zone-xyz")
    print(f"  [OUTPUT] HTTP {res.status_code} -> detail='{res.json().get('detail')}'")
    assert res.status_code == 404
    assert res.json()["detail"] == "Zone telemetry not found"

def test_operations_timeline_horizons():
    print("\n[TEST: test_operations_timeline_horizons]")
    print("  [INPUT]  GET /api/v1/operations/timeline-horizons")
    res = client.get("/api/v1/operations/timeline-horizons")
    assert res.status_code == 200
    horizons = res.json()
    print(f"  [OUTPUT] HTTP {res.status_code} -> Horizons count={len(horizons)}")
    for h in horizons[:3]:
        print(f"    - Horizon: {h.get('label') or h.get('timeOffset')}: {h.get('containmentPosture') or h.get('status')}")
    assert isinstance(horizons, list)
    assert len(horizons) > 0
