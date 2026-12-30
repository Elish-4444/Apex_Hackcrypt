import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_root_and_health():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["service"] == "Vantage Command Core Backend"

    res_h = client.get("/health")
    assert res_h.status_code == 200
    assert res_h.json()["status"] == "ok"

def test_auth_login_valid():
    res = client.post("/api/v1/auth/login", json={
        "email": "police@vantage.gov.in",
        "password": "password123"
    })
    assert res.status_code == 200
    data = res.json()
    assert "accessToken" in data
    assert data["user"]["email"] == "police@vantage.gov.in"
    assert data["user"]["role"] == "Duty Commander"

def test_auth_login_invalid():
    res = client.post("/api/v1/auth/login", json={
        "email": "police@vantage.gov.in",
        "password": "wrongpassword"
    })
    assert res.status_code == 401

def test_operations_snapshot():
    res = client.get("/api/v1/operations/snapshot")
    assert res.status_code == 200
    data = res.json()
    assert "zones" in data
    assert len(data["zones"]) > 0

def test_alerts_endpoints():
    res = client.get("/api/v1/alerts")
    assert res.status_code == 200
    alerts = res.json()
    assert len(alerts) > 0
    first_id = alerts[0]["id"]

    res_single = client.get(f"/api/v1/alerts/{first_id}")
    assert res_single.status_code == 200
    assert res_single.json()["id"] == first_id

    # Test status update
    res_patch = client.patch(f"/api/v1/alerts/{first_id}/status", json={"status": "acknowledged"})
    assert res_patch.status_code == 200
    assert res_patch.json()["status"] == "acknowledged"

def test_incidents_and_directives():
    res = client.get("/api/v1/incidents")
    assert res.status_code == 200
    incidents = res.json()
    assert len(incidents) > 0
    inc = next((i for i in incidents if i.get("directives")), None)
    assert inc is not None, "Expected at least one incident with directives"
    inc_id = inc["id"]
    dir_id = inc["directives"][0]["id"]

    # Toggle milestone
    res_toggle = client.patch(f"/api/v1/incidents/{inc_id}/directives/{dir_id}", json={
        "milestoneChecked": True
    })
    assert res_toggle.status_code == 200
    assert res_toggle.json()["milestoneChecked"] is True

def test_resources_endpoints():
    res = client.get("/api/v1/resources")
    assert res.status_code == 200
    units = res.json()
    assert len(units) >= 10
    assert units[0]["id"] == "RES-POL-01"

def test_premises_endpoints():
    res = client.get("/api/v1/premises")
    assert res.status_code == 200
    sites = res.json()
    assert len(sites) > 0
    assert sites[0]["id"] == "site-apollo-nashik"

def test_planning_session_and_authorize():
    res_create = client.post("/api/v1/planning/sessions", json={
        "incidentId": "INC-2026-0924-A1",
        "zoneId": "zone-ramkund"
    })
    assert res_create.status_code == 200
    session_data = res_create.json()
    assert "sessionId" in session_data
    assert len(session_data["recommendedOptions"]) == 3

    session_id = session_data["sessionId"]
    res_auth = client.post(f"/api/v1/planning/sessions/{session_id}/authorize", json={
        "selectedOptionId": "OPT-ALPHA",
        "operatorBadgeId": "MH-IPS-8841",
        "digitalSignature": "test-crypto-signature"
    })
    assert res_auth.status_code == 200
    assert res_auth.json()["status"] == "authorized_executing"
    assert res_auth.json()["selectedOptionId"] == "OPT-ALPHA"

def test_reports_and_history():
    res_rep = client.get("/api/v1/reports")
    assert res_rep.status_code == 200
    assert len(res_rep.json()) > 0

    res_hist = client.get("/api/v1/history")
    assert res_hist.status_code == 200
    assert len(res_hist.json()) > 0

def test_settings_and_thresholds():
    res_settings = client.get("/api/v1/settings")
    assert res_settings.status_code == 200

    res_put = client.put("/api/v1/settings/thresholds", json={
        "criticalDensityThreshold": 5.0,
        "dwellTimeMinutes": 15,
        "soundDecibelLimit": 95
    })
    assert res_put.status_code == 200
    assert res_put.json()["criticalDensityThreshold"] == 5.0

def test_planning_websocket():
    with client.websocket_connect("/ws/v1/planning/TEST-SESSION-001") as websocket:
        init_data = websocket.receive_json()
        assert init_data["type"] == "connection_established"
        assert init_data["sessionId"] == "TEST-SESSION-001"

        # Send ping
        websocket.send_json({"type": "ping"})
        pong_data = websocket.receive_json()
        assert pong_data["type"] == "pong"

        # Send chat message
        websocket.send_json({"type": "chat", "message": "Verify bridge cordon"})
        thinking_data = websocket.receive_json()
        assert thinking_data["type"] == "agent_thinking"
        response_data = websocket.receive_json()
        assert response_data["type"] == "chat_response"
        assert "confidenceScore" in response_data

