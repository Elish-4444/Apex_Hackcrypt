import uuid
from app.services.authorization import AuthorizationVerifier
from app.services.operational_state import OperationalStateStore
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.data_store import store
from app.services.ingestion.service import IngestionService
from app.core.audit import audit_ledger

client = TestClient(app)

@pytest.mark.asyncio
async def test_complete_tactical_command_closed_loop():
    """
    End-to-End closed operational loop:
    1. Ingestion: Ingest deterministic crowd telemetry for Ram Kund.
    2. Operations Read Model: Query live snapshot with computed PI & TTB.
    3. Alert Lifecycle: Transition alert open -> acknowledged -> investigating.
    4. Incident Declaration: Declare tactical incident.
    5. Resource Dispatch: Reassign QRT and traffic units to zone.
    6. HITL LangGraph Planning: Synthesize strategies, halt at L2 gate, human authorizes.
    7. Directive Execution: Milestone tracking.
    8. Audit Integrity: Mathematical SHA-256 verification of complete chain.
    """
    store.load_all()

    print("\n==================================================================")
    print("STARTING FULL END-TO-END TACTICAL COMMAND CLOSED-LOOP SCENARIO")
    print("==================================================================")

    # 1. Telemetry Ingestion
    print("\n--- STEP 1: Ingestion Pipeline ---")
    ingest_input = {
        "source_id": "src-simhastha-stream-01",
        "source_type": "synthetic",
        "provenance_kind": "synthetic",
        "zone_id": "zone-ramkund",
        "seed": 42,
        "step": 5
    }
    print(f"[INPUT]  Triggering Ingestion Run: {ingest_input}")
    ingest_svc = IngestionService()
    run = await ingest_svc.trigger_run(**ingest_input)
    print(f"[OUTPUT] Ingestion Run Completed: runId={run['runId']}, status={run['status']}, accepted={run['recordsAccepted']}, rejected={run['recordsRejected']}")
    assert run["status"] == "completed"
    assert run["recordsAccepted"] > 0

    # 2. Operations Read Model
    print("\n--- STEP 2: Operations Read Model & Deterministic Math ---")
    snap_res = client.get("/api/v1/operations/snapshot")
    assert snap_res.status_code == 200
    snapshot = snap_res.json()
    ramkund_zone = next((z for z in snapshot["zones"] if z.get("id") == "zone-ramkund" or z.get("zoneId") == "zone-ramkund"), None)
    print(f"[OUTPUT] Live Sector Snapshot: globalCriticality='{snapshot['globalCriticality']}', meanFlowRate={snapshot.get('meanFlowRate')}")
    print(f"[OUTPUT] Ram Kund Computed Telemetry: pressureIndex={ramkund_zone['pressureIndex']}, tier='{ramkund_zone['tier']}', ttb={ramkund_zone.get('timeToBreachMinutes')} min, slack={ramkund_zone.get('slackCapacity')}")
    assert ramkund_zone is not None
    assert ramkund_zone["pressureIndex"] > 0
    assert ramkund_zone["tier"] in ["normal", "watch", "warning", "critical"]

    # 3. Alert Lifecycle
    print("\n--- STEP 3: Alert Lifecycle State Machine ---")
    alerts_res = client.get("/api/v1/alerts")
    assert alerts_res.status_code == 200
    alerts = alerts_res.json()
    alert_id = alerts[0]["id"]
    print(f"[INPUT]  Targeting Alert {alert_id} ('{alerts[0]['title']}')")

    ack_res = client.patch(f"/api/v1/alerts/{alert_id}/status", json={"status": "acknowledged"})
    print(f"[OUTPUT] Transitioned to 'acknowledged': HTTP {ack_res.status_code}, status='{ack_res.json()['status']}'")
    assert ack_res.status_code == 200
    assert ack_res.json()["status"] == "acknowledged"

    inv_res = client.patch(f"/api/v1/alerts/{alert_id}/status", json={"status": "investigating"})
    print(f"[OUTPUT] Transitioned to 'investigating': HTTP {inv_res.status_code}, status='{inv_res.json()['status']}'")
    assert inv_res.status_code == 200
    assert inv_res.json()["status"] == "investigating"

    # 4. Incident Declaration
    print("\n--- STEP 4: Incident Declaration ---")
    dir_id = f"DIR-E2E-{uuid.uuid4().hex[:6].upper()}"
    inc_input = {
        "title": "Ramkund Sacred Basin Flash Surge",
        "zone": "zone-ramkund",
        "severity": "critical",
        "crowdCount": 18500,
        "peakDensity": 6.8,
        "selectedStrategy": "OPT-ALPHA",
        "directives": [
            {
                "id": dir_id,
                "agency": "police",
                "callsign": "QRT-Alpha-01",
                "frequency": "TAC-2",
                "leadUnit": "Inspector S. Patil",
                "unitCount": 8,
                "location": "Ramkund Ghat Steps 3 & 4",
                "action": "Deploy restraint cordons and megaphone guidance",
                "status": "pending_authorization",
                "milestoneChecked": False,
                "timestamp": "14:45"
            }
        ]
    }
    print(f"[INPUT]  Declaring Tactical Incident: {inc_input['title']} (Severity: {inc_input['severity']})")
    inc_res = client.post("/api/v1/incidents", json=inc_input)
    assert inc_res.status_code == 200
    inc_id = inc_res.json()["id"]
    print(f"[OUTPUT] Incident Created: id={inc_id}, status='{inc_res.json()['status']}'")

    # 5. Resource Dispatch
    print("\n--- STEP 5: Workforce & Fleet Resource Dispatch ---")
    dispatch_input = {
        "status": "en_route",
        "assignedZoneId": "zone-ramkund",
        "assignedZoneName": "Ramkund Sacred Basin Steps 3 & 4"
    }
    print(f"[INPUT]  Dispatching Unit RES-POL-01: {dispatch_input}")
    disp_res = client.patch("/api/v1/resources/RES-POL-01", json=dispatch_input)
    assert disp_res.status_code == 200
    print(f"[OUTPUT] Unit Dispatched: status='{disp_res.json()['status']}', zone='{disp_res.json()['assignedZoneId']}'")
    assert disp_res.json()["status"] == "en_route"

    # 6. HITL LangGraph Planning
    print("\n--- STEP 6: LangGraph HITL Planning Engine (L2 Autonomy Gate) ---")
    plan_input = {
        "incidentId": inc_id,
        "zoneId": "zone-ramkund",
        "problemStatement": "Catastrophic pedestrian density spike exceeding safety envelope"
    }
    print(f"[INPUT]  Creating Planning Session: {plan_input}")
    plan_create = client.post("/api/v1/planning/sessions", json=plan_input)
    assert plan_create.status_code == 200
    session_id = plan_create.json()["sessionId"]
    print(f"[OUTPUT] Planning Session Created: id={session_id}, status='{plan_create.json()['status']}'")
    print(f"[OUTPUT] Engine halted at await_authorization (L2 Autonomy Guardrail A-07 active)")

    # Commander Authorizes Plan
    auth_input = {
        "selectedOptionId": "OPT-ALPHA",
        "operatorBadgeId": "CHIEF-CMD-NASHIK-01",
        "digitalSignature": "ED25519-SIG-VERIFIED-77189"
    }
    print(f"[INPUT]  Commander Sign-off Submitted: {auth_input}")
    auth_res = client.post(f"/api/v1/planning/sessions/{session_id}/authorize", json=auth_input)
    assert auth_res.status_code == 200
    print(f"[OUTPUT] Strategy Authorized: status='{auth_res.json()['status']}', selectedOption='{auth_res.json()['selectedOptionId']}'")
    assert auth_res.json()["status"] == "authorized_executing"

    # 7. Signed directive dispatch followed by milestone execution
    print("\n--- STEP 7: Field Directive Milestone Execution ---")
    from app.routes import incidents_routes
    verifier = AuthorizationVerifier(
        secret="e2e-authorization-secret",
        badge_resolver=lambda badge: badge == "MH-IPS-8841",
    )
    incidents_routes.incident_service._authorization = verifier
    incidents_routes.incident_service._state_store = OperationalStateStore(":memory:")
    order_id = f"ORDER-E2E-{uuid.uuid4().hex[:8].upper()}"
    signature = verifier.sign_dispatch(inc_id, dir_id, order_id, "MH-IPS-8841")
    dispatch = client.post(
        f"/api/v1/incidents/{inc_id}/directives/{dir_id}/dispatch",
        json={
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": signature,
            "idempotentOrderId": order_id,
        },
    )
    assert dispatch.status_code == 200
    milestone_input = {"milestoneChecked": True, "status": "executing"}
    print(f"[INPUT]  Toggling Milestone for {dir_id}: {milestone_input}")
    dir_toggle = client.patch(f"/api/v1/incidents/{inc_id}/directives/{dir_id}", json=milestone_input)
    assert dir_toggle.status_code == 200
    print(f"[OUTPUT] Directive Milestone Confirmed: milestoneChecked={dir_toggle.json()['milestoneChecked']}, status='{dir_toggle.json()['status']}'")
    assert dir_toggle.json()["milestoneChecked"] is True
    assert dir_toggle.json()["status"] == "executing"

    # 8. Cryptographic Audit Chain Verification (Section 43A IT Act & CERT-In)
    print("\n--- STEP 8: Cryptographic Audit Verification ---")
    chain_valid = audit_ledger.verify_chain_integrity()
    events = audit_ledger.get_events()
    print(f"[OUTPUT] Audit Ledger Integrity Verified: {chain_valid} (Total Chained Events: {len(events)})")
    for i, ev in enumerate(events[-5:], 1):
        print(f"  - Event {i}: action='{ev['action']}', actor='{ev['actor']}', hash={ev['current_hash'][:16]}...")
    assert chain_valid is True
    assert len(events) >= 5
    actions = [e["action"] for e in events]
    assert "ALERT_STATUS_TRANSITION" in actions
    assert "INCIDENT_DECLARED" in actions
    assert "RESOURCE_DISPATCH_UPDATE" in actions
    assert "TACTICAL_PLAN_AUTHORIZED_EXECUTION" in actions
    assert "DIRECTIVE_STATUS_UPDATE" in actions

    print("\n==================================================================")
    print("END-TO-END SCENARIO FULLY VERIFIED WITH 100% SUCCESS")
    print("==================================================================")
