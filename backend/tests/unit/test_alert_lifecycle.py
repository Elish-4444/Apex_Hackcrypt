import pytest
from app.services.alerts.service import AlertLifecycleService
from app.services.incidents.service import IncidentDirectiveService
from app.services.authorization import AuthorizationVerifier
from app.services.operational_state import OperationalStateStore
from app.core.audit import audit_ledger
from app.repositories.operations import InMemoryOperationsRepository

def test_alert_valid_state_transitions():
    service = AlertLifecycleService(
        repository=InMemoryOperationsRepository(
            alerts=[{"id": "ALT-1", "title": "Test", "status": "open"}]
        )
    )
    alerts = service.get_alerts()
    assert len(alerts) > 0
    test_id = alerts[0]["id"]

    print("\n[TEST: test_alert_valid_state_transitions]")
    print(f"  [INPUT]  Target Alert ID: {test_id} (Initial status: open)")

    # open -> acknowledged
    res1 = service.transition_alert_status(test_id, "acknowledged", actor="Duty Commander Patil")
    print(f"  [STEP 1] Transition to 'acknowledged' -> Output Status: {res1['status']}")
    assert res1["status"] == "acknowledged"

    # acknowledged -> investigating
    res2 = service.transition_alert_status(test_id, "investigating", actor="Duty Commander Patil")
    print(f"  [STEP 2] Transition to 'investigating' -> Output Status: {res2['status']}")
    assert res2["status"] == "investigating"

    # investigating -> resolved
    res3 = service.transition_alert_status(test_id, "resolved", actor="Duty Commander Patil")
    print(f"  [STEP 3] Transition to 'resolved' -> Output Status: {res3['status']}")
    assert res3["status"] == "resolved"

    # Verify audit ledger
    chain_valid = audit_ledger.verify_chain_integrity()
    last_event = audit_ledger.get_events()[-1]
    print(f"  [OUTPUT] SHA-256 Audit Chain Valid: {chain_valid}")
    print(f"  [OUTPUT] Latest Audit Hash: {last_event['current_hash']}")
    print(f"  [OUTPUT] Chained Previous Hash: {last_event['previous_hash']}")
    assert chain_valid is True

def test_alert_illegal_state_transition_raises_value_error():
    service = AlertLifecycleService(
        repository=InMemoryOperationsRepository(
            alerts=[{"id": "ALT-1", "title": "Test", "status": "resolved"}]
        )
    )
    alerts = service.get_alerts()
    test_id = alerts[0]["id"]

    print("\n[TEST: test_alert_illegal_state_transition_raises_value_error]")
    print(f"  [INPUT]  Target Alert ID: {test_id} (Status: resolved), Attempting Illegal Transition to: 'open'")

    with pytest.raises(ValueError) as excinfo:
        service.transition_alert_status(test_id, "open")
    
    print(f"  [OUTPUT] Correctly Rejected with ValueError: \"{excinfo.value}\"")
    assert "Illegal state transition" in str(excinfo.value)


def test_alert_transition_uses_isolated_persisted_state():
    repository = InMemoryOperationsRepository(
        alerts=[{"id": "ALT-1", "title": "Test", "status": "open"}]
    )
    service = AlertLifecycleService(repository=repository, audit=audit_ledger)

    service.transition_alert_status("ALT-1", "acknowledged", actor="CMD-1")
    service.transition_alert_status("ALT-1", "investigating", actor="CMD-1")
    result = service.transition_alert_status("ALT-1", "resolved", actor="CMD-1")

    assert result["status"] == "resolved"

def test_incident_and_directive_lifecycle():
    verifier = AuthorizationVerifier(
        secret="unit-authorization-secret", badge_resolver=lambda badge: True
    )
    service = IncidentDirectiveService(
        repository=InMemoryOperationsRepository(),
        authorization=verifier,
        state_store=OperationalStateStore(":memory:"),
    )
    inc_payload = {
        "title": "Ram Kund Bridge 2 Chokepoint",
        "zone": "zone-ramkund",
        "severity": "critical",
        "directives": [
            {
                "id": "DIR-TEST-01",
                "agency": "police",
                "callsign": "Delta-1",
                "frequency": "154.200 MHz",
                "leadUnit": "Inspector Sharma",
                "unitCount": 12,
                "location": "Bridge 2 North Approach",
                "action": "Deploy crowd control cordons",
                "status": "pending_authorization",
                "milestoneChecked": False,
                "timestamp": "14:30"
            }
        ]
    }
    print("\n[TEST: test_incident_and_directive_lifecycle]")
    print(f"  [INPUT]  Creating Incident: title='{inc_payload['title']}', zone='{inc_payload['zone']}'")
    inc = service.create_incident(inc_payload)
    print(f"  [OUTPUT] Created Incident ID: {inc['id']}, status='{inc.get('status')}'")
    assert inc["id"].startswith("INC-2026-")

    order_id = "ORDER-TEST-01"
    signature = verifier.sign_dispatch(
        inc["id"], "DIR-TEST-01", order_id, "BADGE-TEST"
    )
    service.dispatch_directive(
        inc["id"], "DIR-TEST-01", order_id, "BADGE-TEST", signature
    )
    # Toggle directive milestone after signed dispatch.
    toggle_input = {"milestone_checked": True, "status": "executing"}
    print(f"  [INPUT]  Updating Directive DIR-TEST-01: {toggle_input}")
    updated = service.toggle_directive(
        incident_id=inc["id"],
        directive_id="DIR-TEST-01",
        **toggle_input
    )
    print(f"  [OUTPUT] Directive Updated -> status='{updated['status']}', milestoneChecked={updated['milestoneChecked']}")
    assert updated["status"] == "executing"
    assert updated["milestoneChecked"] is True

    # Invalid status raises ValueError
    print("  [INPUT]  Attempting Invalid Directive Status: 'invalid_status_xyz'")
    with pytest.raises(ValueError) as excinfo:
        service.toggle_directive(
            incident_id=inc["id"],
            directive_id="DIR-TEST-01",
            status="invalid_status_xyz"
        )
    print(f"  [OUTPUT] Correctly Rejected with ValueError: \"{excinfo.value}\"")
