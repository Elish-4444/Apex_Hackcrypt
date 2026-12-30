from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_operational_telemetry_endpoints() -> None:
    gates = client.get("/api/v1/ingestion/gates/telemetry?step=4")
    cameras = client.get("/api/v1/ingestion/cameras/telemetry?step=4")
    hospitals = client.get("/api/v1/ingestion/hospitals/telemetry?step=4")

    assert gates.status_code == cameras.status_code == hospitals.status_code == 200
    assert gates.json()["provenance"] == "simulated"
    assert cameras.json()["records"]
    assert hospitals.json()["records"][0]["triageWaitMinutes"] > 0


def test_operation_zones_include_gates_and_exits() -> None:
    response = client.get("/api/v1/operations/zones/zone-ramkund")

    assert response.status_code == 200
    zone = response.json()
    assert zone["gates"]
    assert zone["exits"]
    assert {exit_["status"] for exit_ in zone["exits"]} <= {
        "Open",
        "Blocked",
        "Needs checking",
    }


def test_telemetry_step_validation() -> None:
    response = client.get("/api/v1/ingestion/gates/telemetry?step=-1")
    assert response.status_code == 422


def test_new_telemetry_is_cataloged_as_simulated() -> None:
    response = client.get("/api/v1/ingestion/source-catalog")
    catalog = {item["sourceType"]: item for item in response.json()["sources"]}

    assert catalog["gate_counter"]["classification"] == "simulated"
    assert catalog["camera_telemetry"]["classification"] == "simulated"
    assert catalog["hospital_telemetry"]["classification"] == "simulated"
