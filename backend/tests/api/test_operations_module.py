import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_geographic_model_structure_and_nashik_bounds():
    """Validates that the geographic model returns genuine GeoJSON layers centered on Nashik."""
    res = client.get("/api/v1/operations/geographic-model?horizon=0")
    assert res.status_code == 200
    geo = res.json()

    # 1. Verify all 7 spatial layers are present
    assert "crowdClusters" in geo
    assert "crowdHeatPoints" in geo
    assert "trafficRoutes" in geo
    assert "publicCameras" in geo
    assert "accommodations" in geo
    assert "hospitals" in geo
    assert "resources" in geo

    # 2. Check FeatureCollection validity
    for layer_name in ["crowdClusters", "trafficRoutes", "publicCameras", "accommodations", "hospitals", "resources"]:
        layer = geo[layer_name]
        assert layer.get("type") == "FeatureCollection"
        assert "features" in layer
        assert len(layer["features"]) > 0

    # 3. Check coordinates are within genuine Nashik pilgrimage bounding box (lat: 19.9 - 20.1, lng: 73.7 - 73.9)
    clusters = geo["crowdClusters"]["features"]
    ramkund = next((c for c in clusters if c["id"] == "zone-ramkund"), None)
    assert ramkund is not None
    assert ramkund["properties"]["name"] == "Ramkund-Panchavati Ghats"
    assert ramkund["properties"]["density"] == "critical"
    assert ramkund["properties"]["estimatedPopulation"] == 18400

    # Coordinates in geometry should be in Nashik
    first_coord = ramkund["geometry"]["coordinates"][0][0]
    lng, lat = first_coord[0], first_coord[1]
    assert 73.7 <= lng <= 73.9
    assert 19.9 <= lat <= 20.1

    # 4. Check Traffic Routes LineStrings
    routes = geo["trafficRoutes"]["features"]
    rd12 = next((r for r in routes if r["id"] == "route-road-12"), None)
    assert rd12 is not None
    assert rd12["geometry"]["type"] == "LineString"
    assert len(rd12["geometry"]["coordinates"]) > 5
    assert rd12["properties"]["congestionPercent"] == 86
    assert rd12["properties"]["congestionLevel"] == "severe"

    # 5. Check Heat Points
    heat_pts = geo["crowdHeatPoints"]
    assert len(heat_pts) >= 15
    for pt in heat_pts:
        assert "position" in pt
        assert "weight" in pt
        assert 0 <= pt["weight"] <= 100

def test_geographic_model_horizon_projections():
    """Tests forward simulation projections across T+0, T+15, T+30, T+45, T+60."""
    horizons = [0, 15, 30, 45, 60]
    snapshots = {h: client.get(f"/api/v1/operations/geographic-model?horizon={h}").json() for h in horizons}

    # Extract Ramkund population across horizons
    rk_pops = [
        next(c for c in snapshots[h]["crowdClusters"]["features"] if c["id"] == "zone-ramkund")["properties"]["estimatedPopulation"]
        for h in horizons
    ]
    # T+0 (18400) -> T+15 (22400) -> T+30 (26100) -> T+45 (24800) -> T+60 (20200)
    assert rk_pops[0] == 18400
    assert rk_pops[1] > rk_pops[0]
    assert rk_pops[2] >= rk_pops[1]  # Peak at 30
    assert rk_pops[3] < rk_pops[2]   # Egress begins
    assert rk_pops[4] < rk_pops[3]   # Dispersal

    # Extract Road 12 congestion across horizons
    rd12_congs = [
        next(r for r in snapshots[h]["trafficRoutes"]["features"] if r["id"] == "route-road-12")["properties"]["congestionPercent"]
        for h in horizons
    ]
    # At T+15: Road 12 peaks at 94% before diversion kicks in
    assert rd12_congs[0] == 86
    assert rd12_congs[1] == 94
    assert rd12_congs[2] == 82
    assert rd12_congs[3] <= 65
    assert rd12_congs[4] <= 45

    # Check emergency corridor status on Road 12
    rd12_h15 = next(r for r in snapshots[15]["trafficRoutes"]["features"] if r["id"] == "route-road-12")
    assert rd12_h15["properties"]["emergencyCorridorStatus"] == "blocked"

    rd12_h60 = next(r for r in snapshots[60]["trafficRoutes"]["features"] if r["id"] == "route-road-12")
    assert rd12_h60["properties"]["emergencyCorridorStatus"] == "open"

    # Heat point weights scale up during peak
    heat_h0 = snapshots[0]["crowdHeatPoints"][0]["weight"]
    heat_h30 = snapshots[30]["crowdHeatPoints"][0]["weight"]
    assert heat_h30 >= heat_h0

def test_simulation_horizons_api():
    """Verifies the /timeline-horizons endpoint returns rich simulation data."""
    res = client.get("/api/v1/operations/timeline-horizons")
    assert res.status_code == 200
    horizons = res.json()
    assert len(horizons) == 5

    expected_minutes = [0, 15, 30, 45, 60]
    for i, h in enumerate(horizons):
        assert h["horizonMinutes"] == expected_minutes[i]
        assert "summary" in h
        assert "estimatedTotalCrowd" in h
        assert "criticalZonesCount" in h
        assert "trafficCongestion" in h
        assert "emergencyAccess" in h
        assert "projectedShortageBeds" in h
        # Backwards compatibility keys
        assert "timeLabel" in h
        assert "minutesOffset" in h
        assert "projectedPressureIndex" in h

    # Test include_geo=True embeds full geographic models
    res_geo = client.get("/api/v1/operations/timeline-horizons?include_geo=true")
    assert res_geo.status_code == 200
    horizons_with_geo = res_geo.json()
    assert "geographicData" in horizons_with_geo[0]
    assert "crowdClusters" in horizons_with_geo[0]["geographicData"]

def test_operations_snapshot_with_weather_and_indicators():
    """Verifies that /snapshot incorporates live weather and computed deterministic indicators."""
    res = client.get("/api/v1/operations/snapshot")
    assert res.status_code == 200
    snapshot = res.json()

    assert "weather" in snapshot
    w = snapshot["weather"]
    assert "temperatureC" in w
    assert "heatIndexC" in w
    assert w["heatIndexC"] > 20.0

    assert "summary" in snapshot
    s = snapshot["summary"]
    assert "pressureIndex" in s
    assert "earliestTimeToBreachMinutes" in s

    # Ensure timelineHorizons is attached
    assert "timelineHorizons" in snapshot
    assert len(snapshot["timelineHorizons"]) == 5
