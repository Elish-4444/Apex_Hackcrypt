import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.audit import audit_ledger
from app.repositories.operations import InMemoryOperationsRepository
from app.services.resources.service import ResourceDispatchService

client = TestClient(app)


@pytest.fixture(autouse=True)
def isolated_resource_service(monkeypatch):
    from app.routes import resources_routes

    repository = InMemoryOperationsRepository(resources=[{
        "id": "RES-API-1",
        "callsign": "Unit-1",
        "agency": "police",
        "type": "police",
        "status": "active",
        "assignedZoneId": "zone-ramkund",
    }])
    monkeypatch.setattr(
        resources_routes,
        "resource_service",
        ResourceDispatchService(repository, audit_ledger),
    )
    yield

def test_resources_list_and_filter():
    print("\n[TEST: test_resources_list_and_filter]")
    print("  [INPUT]  GET /api/v1/resources")
    res = client.get("/api/v1/resources")
    assert res.status_code == 200
    resources = res.json()
    assert len(resources) > 0
    print(f"  [OUTPUT] HTTP {res.status_code} -> Total Units: {len(resources)}")

    # Filter by agency
    print("  [INPUT]  GET /api/v1/resources?agency=police")
    res_filt = client.get("/api/v1/resources?agency=police")
    assert res_filt.status_code == 200
    print(f"  [OUTPUT] HTTP {res_filt.status_code} -> Filtered Police Units: {len(res_filt.json())}")
    for r in res_filt.json():
        assert "police" in r["agency"].lower() or r["type"] == "police"

def test_resource_detail_and_dispatch():
    print("\n[TEST: test_resource_detail_and_dispatch]")
    res = client.get("/api/v1/resources")
    first_id = res.json()[0]["id"]
    print(f"  [INPUT]  GET /api/v1/resources/{first_id}")

    res_single = client.get(f"/api/v1/resources/{first_id}")
    assert res_single.status_code == 200
    assert res_single.json()["id"] == first_id
    print(f"  [OUTPUT] HTTP {res_single.status_code} -> callsign='{res_single.json().get('callsign')}', status='{res_single.json().get('status')}', zone='{res_single.json().get('assignedZoneId')}'")

    # Valid dispatch patch
    dispatch_payload = {
        "status": "staged",
        "assignedZoneId": "zone-tapovan"
    }
    print(f"  [INPUT]  PATCH /api/v1/resources/{first_id} -> {dispatch_payload}")
    patch_res = client.patch(f"/api/v1/resources/{first_id}", json=dispatch_payload)
    assert patch_res.status_code == 200
    print(f"  [OUTPUT] HTTP {patch_res.status_code} -> status='{patch_res.json()['status']}', assignedZoneId='{patch_res.json()['assignedZoneId']}'")
    assert patch_res.json()["status"] == "staged"
    assert patch_res.json()["assignedZoneId"] == "zone-tapovan"

    # Illegal status returns 400
    print(f"  [INPUT]  PATCH /api/v1/resources/{first_id} -> {{'status': 'invalid_status'}}")
    bad_res = client.patch(f"/api/v1/resources/{first_id}", json={"status": "invalid_status"})
    print(f"  [OUTPUT] HTTP {bad_res.status_code} -> detail='{bad_res.json().get('detail')}'")
    assert bad_res.status_code == 400
    assert "Invalid resource status" in bad_res.json()["detail"]

    # Not found returns 404
    print("  [INPUT]  PATCH /api/v1/resources/non-existent-unit -> {'status': 'staged'}")
    not_found = client.patch("/api/v1/resources/non-existent-unit", json={"status": "staged"})
    print(f"  [OUTPUT] HTTP {not_found.status_code} -> detail='{not_found.json().get('detail')}'")
    assert not_found.status_code == 404
