import pytest
from app.services.planning.graph import planning_graph, TacticalPlanningState
from app.core.audit import audit_ledger

def test_langgraph_halts_at_l2_autonomy_gate():
    state: TacticalPlanningState = {
        "session_id": "TEST-SES-001",
        "incident_id": "INC-TEST-001",
        "zone_id": "zone-ramkund",
        "problem_statement": "Bottleneck at Bridge 2",
        "options": [],
        "selected_option_id": None,
        "status": "active_deliberation",
        "authorized_by": None,
        "authorized_at": None,
        "messages": [],
        "dispatched_directives": []
    }

    print("\n[TEST: test_langgraph_halts_at_l2_autonomy_gate]")
    print(f"  [INPUT]  Initiating Planning State: session='{state['session_id']}', authorized_by={state['authorized_by']}")
    result = planning_graph.invoke(state)
    print(f"  [OUTPUT] LangGraph Gate Status: '{result['status']}'")
    print(f"  [OUTPUT] Candidate Playbooks Generated: {[opt['id'] for opt in result['options']]}")
    print(f"  [OUTPUT] Dispatched Directives: {len(result.get('dispatched_directives', []))} (Execution blocked without human authorization)")

    assert result["status"] == "active_deliberation"
    assert len(result["options"]) == 3
    assert len(result.get("dispatched_directives", [])) == 0

def test_langgraph_executes_only_after_human_authorization():
    state: TacticalPlanningState = {
        "session_id": "TEST-SES-002",
        "incident_id": "INC-TEST-002",
        "zone_id": "zone-ramkund",
        "problem_statement": "Bottleneck at Bridge 2",
        "options": [],
        "selected_option_id": "OPT-ALPHA",
        "status": "active_deliberation",
        "authorized_by": "COMMANDER-BADGE-774 [sig:8f4a12c9]",
        "authorized_at": None,
        "messages": [],
        "dispatched_directives": []
    }

    print("\n[TEST: test_langgraph_executes_only_after_human_authorization]")
    print(f"  [INPUT]  Human Commander Authorization Supplied: '{state['authorized_by']}', Strategy='{state['selected_option_id']}'")
    result = planning_graph.invoke(state)
    print(f"  [OUTPUT] Execution Status: '{result['status']}' at '{result['authorized_at']}'")
    print(f"  [OUTPUT] Dispatched Directives Count: {len(result['dispatched_directives'])}")
    for d in result['dispatched_directives']:
        print(f"    - Directive: agency={d['agency']}, action='{d['action']}', status={d['status']}")

    assert result["status"] == "authorized_executing"
    assert result["authorized_at"] is not None
    assert len(result["dispatched_directives"]) > 0

    assert audit_ledger.verify_chain_integrity() is True
    events = [e for e in audit_ledger.get_events() if e["action"] == "TACTICAL_PLAN_AUTHORIZED_EXECUTION"]
    print(f"  [OUTPUT] Cryptographic Audit Logged: action='{events[-1]['action']}', hash={events[-1]['current_hash'][:16]}...")
    assert len(events) > 0
    assert events[-1]["actor"] == "COMMANDER-BADGE-774 [sig:8f4a12c9]"
