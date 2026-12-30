"""API integration tests for VANTAGE PS-03 /api/v1/traffic endpoints."""

from fastapi.testclient import TestClient

from app.core.audit import audit_ledger
from app.main import app
from app.services.traffic.service import traffic_service

client = TestClient(app)


def setup_function() -> None:
    traffic_service.reset_state()
    audit_ledger.clear()


def test_traffic_snapshot_contract_and_provenance():
    res = client.get("/api/v1/traffic/snapshot")
    assert res.status_code == 200
    data = res.json()
    assert data["simulationMode"] is True
    assert len(data["intersections"]) == 10
    assert len(data["corridors"]) == 14
    assert len(data["sourceHealth"]) == 10
    assert data["benchmarkReference"]["isVantageResult"] is False
    assert all(i["provenance"] == "simulated" for i in data["intersections"])


def test_traffic_map_geojson_horizons():
    now = client.get("/api/v1/traffic/map-geojson?horizon=0")
    pred30 = client.get("/api/v1/traffic/map-geojson?horizon=30")
    assert now.status_code == 200 and pred30.status_code == 200
    assert now.json()["type"] == "FeatureCollection"
    assert len(now.json()["features"]) == 24  # 14 corridors + 10 intersections


def test_incident_lifecycle_and_audit_trail():
    created = client.post(
        "/api/v1/traffic/incidents",
        json={
            "title": "Waterlogging blocking northbound lane",
            "location": "Matunga Flyover North",
            "intersectionId": "int-matunga-king",
            "corridorId": "cor-dadar-matunga",
            "category": "road_closure",
            "severity": "critical",
        },
    )
    assert created.status_code == 200
    inc_id = created.json()["id"]

    ack = client.post(
        f"/api/v1/traffic/incidents/{inc_id}/acknowledge",
        json={"operator": "Insp. Kulkarni", "note": "Barricades staged"},
    )
    assert ack.status_code == 200
    assert ack.json()["status"] == "acknowledged"

    resolved = client.post(
        f"/api/v1/traffic/incidents/{inc_id}/resolve",
        json={"operator": "Insp. Kulkarni", "note": "Lane reopened"},
    )
    assert resolved.status_code == 200
    assert resolved.json()["status"] == "resolved"

    audit = client.get("/api/v1/traffic/audit-trail").json()
    assert audit["chainValid"] is True
    assert audit["eventCount"] >= 3


def test_anti_herding_routes():
    res = client.get("/api/v1/traffic/anti-herding-routes")
    assert res.status_code == 200
    data = res.json()
    assert len(data["alternatives"]) == 3
    total_split = sum(alt["recommendedSplitPct"] for alt in data["alternatives"])
    assert abs(total_split - 100.0) < 0.2


def test_counterfactual_simulation_and_safety_check():
    sim_ok = client.post(
        "/api/v1/traffic/simulations/counterfactual",
        json={
            "scenarioName": "Anti-Herding 40% Split Test",
            "interventionType": "anti_herding_reroute",
            "targetIntersectionId": "int-bandra-kalanagar",
            "rerouteSplitPct": 40.0,
        },
    )
    assert sim_ok.status_code == 200
    assert sim_ok.json()["safetyCheckPassed"] is True
    assert sim_ok.json()["deltas"]["totalDelayVehMin"] < 0

    sim_breach = client.post(
        "/api/v1/traffic/simulations/counterfactual",
        json={
            "scenarioName": "Unsafe Green Extension Test",
            "interventionType": "signal_adjustment",
            "targetIntersectionId": "int-dadar-tt",
            "greenDeltaSec": 35,
        },
    )
    assert sim_breach.status_code == 200
    assert sim_breach.json()["safetyCheckPassed"] is False


def test_human_approval_gate_enforces_audit_hash():
    res = client.post(
        "/api/v1/traffic/approvals/APR-EMRG-01/decide",
        json={
            "decision": "approve",
            "operator": "ACP Traffic Control",
            "note": "Verified cross-street clearance",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["approvalStatus"] == "approved"
    assert body["executionStatus"] == "executing_simulated"
    assert body["auditHash"] and len(body["auditHash"]) == 64

    audit = client.get("/api/v1/traffic/audit-trail").json()
    assert audit["chainValid"] is True
    assert audit["eventCount"] == 1


def test_safety_constraints_update():
    res = client.put(
        "/api/v1/traffic/settings/safety-constraints",
        json={
            "minGreenSec": 18,
            "maxGreenSec": 85,
            "yellowSec": 4,
            "allRedSec": 2,
            "downstreamSpilloverCapPct": 82.0,
        },
    )
    assert res.status_code == 200
    assert res.json()["minGreenSec"] == 18
    assert res.json()["maxGreenSec"] == 85
