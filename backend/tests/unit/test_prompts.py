import pytest
from app.prompts import (
    TACTICAL_COMMAND_SYSTEM_PROMPT,
    SITUATION_ANALYSIS_TEMPLATE,
    OPERATOR_DELIBERATION_TEMPLATE,
    STRATEGY_SYNTHESIS_TEMPLATE,
    CAUSE_INFERENCE_TEMPLATE,
    INCIDENT_DOSSIER_TEMPLATE,
)

def test_prompts_exported_and_contain_tactical_rules():
    print("\n[TEST: test_prompts_exported_and_contain_tactical_rules]")
    # 1. System prompt rules
    assert "COGNITIVE ERGONOMICS" in TACTICAL_COMMAND_SYSTEM_PROMPT
    assert "STRICT L2 AUTONOMY BOUNDARY" in TACTICAL_COMMAND_SYSTEM_PROMPT
    assert "GUARDRAIL A-07" in TACTICAL_COMMAND_SYSTEM_PROMPT
    print("  [OUTPUT] Verified TACTICAL_COMMAND_SYSTEM_PROMPT adheres to L2 Autonomy and Cognitive Ergonomics rules.")

    # 2. Situation analysis template formatting
    formatted_analysis = SITUATION_ANALYSIS_TEMPLATE.format(
        zone_id="zone-ramkund",
        zone_name="Ram Kund Sacred Basin",
        estimated_crowd=18400,
        current_density=6.8,
        safe_capacity=10000,
        flow_rate=145.0,
        velocity=0.72,
        pressure_index=94,
        tier="critical",
        time_to_breach=11,
        heat_index=39.2,
        problem_statement="Severe crush hazard at old bridge bottleneck"
    )
    assert "Ram Kund Sacred Basin" in formatted_analysis
    assert "6.8 ppl/m²" in formatted_analysis
    print("  [OUTPUT] Verified SITUATION_ANALYSIS_TEMPLATE formats parameterized telemetry correctly.")

    # 3. Deliberation template formatting
    formatted_delib = OPERATOR_DELIBERATION_TEMPLATE.format(
        session_id="PLAN-SES-TEST",
        zone_id="zone-ramkund",
        incident_id="INC-2026-0001",
        user_message="Prioritize clearing ambulance corridor"
    )
    assert "Prioritize clearing ambulance corridor" in formatted_delib
    print("  [OUTPUT] Verified OPERATOR_DELIBERATION_TEMPLATE formats operator intent.")

    # 4. Cause inference formatting
    formatted_cause = CAUSE_INFERENCE_TEMPLATE.format(
        zone_name="Ram Kund",
        zone_id="zone-ramkund",
        density=6.8,
        nominal_density=3.5,
        velocity=0.6,
        direction="South toward river",
        arrival_surge_rate="+22%",
        heat_index=38.5,
        transit_status="delayed",
        supporting_signals="- Platform dwell time rising\n- Bridge 2 counter-flow"
    )
    assert "Bridge 2 counter-flow" in formatted_cause
    print("  [OUTPUT] Verified CAUSE_INFERENCE_TEMPLATE formats multi-sensor signals.")
