import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.audit import audit_ledger
from app.repositories.operations import InMemoryOperationsRepository
from app.services.alerts.service import AlertLifecycleService
from app.services.incidents.service import IncidentDirectiveService
from app.services.authorization import AuthorizationVerifier
from app.services.operational_state import OperationalStateStore

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_services(monkeypatch):
    from app.routes import alerts_routes, incidents_routes

    repository = InMemoryOperationsRepository(
        alerts=[
            {"id": "ALT-API-1", "title": "Surge", "severity": "critical", "status": "open"},
            {"id": "ALT-API-2", "title": "Watch", "severity": "warning", "status": "open"},
        ]
    )
    monkeypatch.setattr(alerts_routes, "alert_service", AlertLifecycleService(repository, audit_ledger))
    verifier = AuthorizationVerifier(
        secret="incident-api-test",
        badge_resolver=lambda badge: badge == "MH-IPS-8841",
    )
    monkeypatch.setattr(
        incidents_routes,
        "incident_service",
        IncidentDirectiveService(
            repository,
            audit_ledger,
            verifier,
            OperationalStateStore(":memory:"),
        ),
    )
    yield

def test_alerts_endpoints_and_lifecycle():
    print("\n[TEST: test_alerts_endpoints_and_lifecycle]")
    print("  [INPUT]  GET /api/v1/alerts")
    res = client.get("/api/v1/alerts")
    assert res.status_code == 200
    alerts = res.json()
    assert len(alerts) > 0
    test_id = alerts[0]["id"]
    print(f"  [OUTPUT] Fetched {len(alerts)} alerts. Selected alert for lifecycle testing: '{test_id}' ('{alerts[0]['title']}')")

    # Filter by severity
    print("  [INPUT]  GET /api/v1/alerts?severity=critical")
    res_filtered = client.get("/api/v1/alerts?severity=critical")
    assert res_filtered.status_code == 200
    print(f"  [OUTPUT] Filtered Critical Alerts count: {len(res_filtered.json())}")
    for a in res_filtered.json():
        assert a["severity"] == "critical"

    # Valid patch to acknowledged
    print(f"  [INPUT]  PATCH /api/v1/alerts/{test_id}/status -> {{'status': 'acknowledged'}}")
    patch_res = client.patch(f"/api/v1/alerts/{test_id}/status", json={"status": "acknowledged"})
    assert patch_res.status_code == 200
    print(f"  [OUTPUT] HTTP {patch_res.status_code} -> status='{patch_res.json()['status']}'")
    assert patch_res.json()["status"] == "acknowledged"

    # Valid patch to investigating
    print(f"  [INPUT]  PATCH /api/v1/alerts/{test_id}/status -> {{'status': 'investigating'}}")
    patch_res2 = client.patch(f"/api/v1/alerts/{test_id}/status", json={"status": "investigating"})
    assert patch_res2.status_code == 200
    print(f"  [OUTPUT] HTTP {patch_res2.status_code} -> status='{patch_res2.json()['status']}'")
    assert patch_res2.json()["status"] == "investigating"

    # Valid patch to resolved
    print(f"  [INPUT]  PATCH /api/v1/alerts/{test_id}/status -> {{'status': 'resolved'}}")
    patch_res3 = client.patch(f"/api/v1/alerts/{test_id}/status", json={"status": "resolved"})
    assert patch_res3.status_code == 200
    print(f"  [OUTPUT] HTTP {patch_res3.status_code} -> status='{patch_res3.json()['status']}'")
    assert patch_res3.json()["status"] == "resolved"

    # Illegal transition: resolved -> open returns 400 Bad Request
    print(f"  [INPUT]  PATCH /api/v1/alerts/{test_id}/status -> {{'status': 'open'}} (Illegal from resolved)")
    illegal_res = client.patch(f"/api/v1/alerts/{test_id}/status", json={"status": "open"})
    print(f"  [OUTPUT] HTTP {illegal_res.status_code} -> detail='{illegal_res.json().get('detail')}'")
    assert illegal_res.status_code == 400
    assert "Illegal state transition" in illegal_res.json()["detail"]

def test_incident_creation_and_directive_update():
    inc_payload = {
        "title": "East Bank Surge Incident",
        "zone": "zone-ramkund",
        "severity": "critical",
        "crowdCount": 15000,
        "peakDensity": 4.8,
        "selectedStrategy": "Dynamic Sector Metering",
        "directives": [
            {
                "id": "DIR-API-01",
                "agency": "traffic",
                "callsign": "T-Unit-4",
                "frequency": "156.800 MHz",
                "leadUnit": "Inspector Patil",
                "unitCount": 6,
                "location": "Panchavati Outer Ring",
                "action": "Divert inbound vehicular traffic to Tapovan staging",
                "status": "pending_authorization",
                "milestoneChecked": False,
                "timestamp": "14:40"
            }
        ]
    }
    print("\n[TEST: test_incident_creation_and_directive_update]")
    print(f"  [INPUT]  POST /api/v1/incidents -> title='{inc_payload['title']}', zone='{inc_payload['zone']}'")
    create_res = client.post("/api/v1/incidents", json=inc_payload)
    assert create_res.status_code == 200
    created = create_res.json()
    assert "id" in created
    inc_id = created["id"]
    print(f"  [OUTPUT] HTTP {create_res.status_code} -> Created Incident: id='{inc_id}', status='{created.get('status')}'")

    # Dispatch cannot bypass the authorization boundary through the generic patch.
    toggle_body = {"milestoneChecked": True, "status": "dispatched"}
    print(f"  [INPUT]  PATCH /api/v1/incidents/{inc_id}/directives/DIR-API-01 -> {toggle_body}")
    toggle_res = client.patch(
        f"/api/v1/incidents/{inc_id}/directives/DIR-API-01",
        json=toggle_body
    )
    assert toggle_res.status_code == 403

    verifier = AuthorizationVerifier(
        secret="incident-api-test",
        badge_resolver=lambda badge: badge == "MH-IPS-8841",
    )
    signature = verifier.sign_dispatch(inc_id, "DIR-API-01", "ORDER-API-01", "MH-IPS-8841")
    dispatch_res = client.post(
        f"/api/v1/incidents/{inc_id}/directives/DIR-API-01/dispatch",
        json={
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": signature,
            "idempotentOrderId": "ORDER-API-01",
        },
    )
    assert dispatch_res.status_code == 200
    assert dispatch_res.json()["status"] == "dispatched"

    # Illegal directive status returns 400
    print(f"  [INPUT]  PATCH /api/v1/incidents/{inc_id}/directives/DIR-API-01 -> {{'status': 'invalid_status_xyz'}}")
    bad_toggle = client.patch(
        f"/api/v1/incidents/{inc_id}/directives/DIR-API-01",
        json={"status": "invalid_status_xyz"}
    )
    print(f"  [OUTPUT] HTTP {bad_toggle.status_code} -> detail='{bad_toggle.json().get('detail')}'")
    assert bad_toggle.status_code == 400
