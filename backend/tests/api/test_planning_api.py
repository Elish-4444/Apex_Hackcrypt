import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_planning_session_rest_lifecycle():
    print("\n[TEST: test_planning_session_rest_lifecycle]")
    # 1. Create planning session
    create_body = {
        "incidentId": "INC-2026-0001",
        "zoneId": "zone-ramkund",
        "problemStatement": "Chokepoint density 6.8 ppl/m2 at sacred basin ghats"
    }
    print(f"  [INPUT]  POST /api/v1/planning/sessions -> {create_body}")
    create_res = client.post("/api/v1/planning/sessions", json=create_body)
    assert create_res.status_code == 200
    session = create_res.json()
    s_id = session["sessionId"]
    print(f"  [OUTPUT] HTTP {create_res.status_code} -> sessionId='{s_id}', status='{session['status']}', options_count={len(session['recommendedOptions'])}")
    assert "sessionId" in session
    assert session["status"] == "active_deliberation"
    assert len(session["recommendedOptions"]) == 3

    # 2. Get planning session
    print(f"  [INPUT]  GET /api/v1/planning/sessions/{s_id}")
    get_res = client.get(f"/api/v1/planning/sessions/{s_id}")
    assert get_res.status_code == 200
    assert get_res.json()["sessionId"] == s_id
    print(f"  [OUTPUT] HTTP {get_res.status_code} -> Fetched Session {s_id}")

    # 3. Authorize plan
    auth_body = {
        "selectedOptionId": "OPT-ALPHA",
        "operatorBadgeId": "BADGE-MH-POL-9921",
        "digitalSignature": "RSA-SIG-SHA256-4819aa9410"
    }
    print(f"  [INPUT]  POST /api/v1/planning/sessions/{s_id}/authorize -> {auth_body}")
    auth_res = client.post(f"/api/v1/planning/sessions/{s_id}/authorize", json=auth_body)
    assert auth_res.status_code == 200
    authorized_data = auth_res.json()
    print(f"  [OUTPUT] HTTP {auth_res.status_code} -> status='{authorized_data['status']}', selectedOption='{authorized_data['selectedOptionId']}', authorizedBy='{authorized_data['authorizedBy']}'")
    assert authorized_data["status"] == "authorized_executing"
    assert authorized_data["selectedOptionId"] == "OPT-ALPHA"
    assert "BADGE-MH-POL-9921" in authorized_data["authorizedBy"]

def test_planning_session_not_found():
    print("\n[TEST: test_planning_session_not_found]")
    print("  [INPUT]  GET /api/v1/planning/sessions/NON-EXISTENT-SESSION")
    res = client.get("/api/v1/planning/sessions/NON-EXISTENT-SESSION")
    print(f"  [OUTPUT] HTTP {res.status_code}")
    assert res.status_code == 404

def test_planning_websocket_interaction():
    print("\n[TEST: test_planning_websocket_interaction]")
    print("  [INPUT]  WebSocket Connect: /ws/v1/planning/PLAN-TEST-WS")
    with client.websocket_connect("/ws/v1/planning/PLAN-TEST-WS") as websocket:
        init_msg = websocket.receive_json()
        print(f"  [OUTPUT] WS Message 1: type='{init_msg.get('type')}', msg='{init_msg.get('message')}'")
        assert init_msg["type"] == "connection_established"
        assert init_msg["sessionId"] == "PLAN-TEST-WS"

        # Send chat message
        chat_input = {"type": "chat", "message": "What is the optimal evacuation path?"}
        print(f"  [INPUT]  WS Send: {chat_input}")
        websocket.send_json(chat_input)
        
        # Expect thinking and response
        thinking = websocket.receive_json()
        print(f"  [OUTPUT] WS Message 2: type='{thinking.get('type')}', status='{thinking.get('status')}'")
        assert thinking["type"] == "agent_thinking"

        reply = websocket.receive_json()
        reply_text = reply.get("text") or ""
        print(f"  [OUTPUT] WS Message 3: type='{reply.get('type')}', confidence={reply.get('confidenceScore')}, text='{reply_text[:80]}...'")
        assert reply["type"] == "chat_response"
        assert reply["aiStatus"] in {"available", "unavailable"}
        if reply["aiStatus"] == "available":
            assert len(reply_text) > 20
        else:
            assert reply_text == ""
        assert reply["confidenceScore"] is None
        assert reply["recommendedStrategy"] is None
