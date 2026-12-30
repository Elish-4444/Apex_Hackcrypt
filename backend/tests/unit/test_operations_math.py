import pytest
from app.services.operations.math.pressure_index import compute_pressure_index
from app.services.operations.math.time_to_breach import compute_time_to_breach

def test_pressure_index_normal_state():
    inputs = {
        "current_population": 2000,
        "safe_capacity": 10000,
        "surge_capacity": 15000,
        "inflow_rate_per_min": 50.0,
        "outflow_rate_per_min": 50.0,
        "heat_index_c": 25.0,
    }
    print("\n[TEST: test_pressure_index_normal_state]")
    print(f"  [INPUT]  {inputs}")
    res = compute_pressure_index(**inputs)
    print(f"  [OUTPUT] pressureIndex={res['pressureIndex']}, tier='{res['tier']}', slack={res['slackCapacity']}, utilization={res['utilization']}%")

    assert res["pressureIndex"] < 50.0
    assert res["tier"] == "normal"
    assert res["slackCapacity"] == 8000

def test_pressure_index_critical_surge():
    inputs = {
        "current_population": 11500,
        "safe_capacity": 10000,
        "surge_capacity": 12000,
        "inflow_rate_per_min": 250.0,
        "outflow_rate_per_min": 50.0,
        "heat_index_c": 42.0,
        "dependency_stress": 80.0,
        "forecast_surge_pct": 30.0,
    }
    print("\n[TEST: test_pressure_index_critical_surge]")
    print(f"  [INPUT]  {inputs}")
    res = compute_pressure_index(**inputs)
    print(f"  [OUTPUT] pressureIndex={res['pressureIndex']}, tier='{res['tier']}', thermalStress={res['thermalStress']}, slack={res['slackCapacity']}")

    assert res["pressureIndex"] >= 85.0
    assert res["tier"] == "critical"
    assert res["slackCapacity"] == 0

def test_time_to_breach_calculation():
    inputs = {
        "current_population": 10000,
        "surge_capacity": 12000,
        "inflow_rate_per_min": 200.0,
        "outflow_rate_per_min": 100.0,
    }
    print("\n[TEST: test_time_to_breach_calculation]")
    print(f"  [INPUT]  {inputs} (remaining={inputs['surge_capacity'] - inputs['current_population']}, net_flow={inputs['inflow_rate_per_min'] - inputs['outflow_rate_per_min']}/min)")
    ttb = compute_time_to_breach(**inputs)
    print(f"  [OUTPUT] timeToBreachMinutes={ttb}")

    assert ttb == 20

def test_time_to_breach_already_exceeded():
    inputs = {
        "current_population": 12500,
        "surge_capacity": 12000,
        "inflow_rate_per_min": 150.0,
        "outflow_rate_per_min": 50.0,
    }
    print("\n[TEST: test_time_to_breach_already_exceeded]")
    print(f"  [INPUT]  {inputs}")
    ttb = compute_time_to_breach(**inputs)
    print(f"  [OUTPUT] timeToBreachMinutes={ttb}")

    assert ttb == 0

def test_time_to_breach_net_outflow_returns_none():
    inputs = {
        "current_population": 8000,
        "surge_capacity": 12000,
        "inflow_rate_per_min": 50.0,
        "outflow_rate_per_min": 120.0,
    }
    print("\n[TEST: test_time_to_breach_net_outflow_returns_none]")
    print(f"  [INPUT]  {inputs} (net_flow={inputs['inflow_rate_per_min'] - inputs['outflow_rate_per_min']})")
    ttb = compute_time_to_breach(**inputs)
    print(f"  [OUTPUT] timeToBreachMinutes={ttb} (steady/evacuating)")

    assert ttb is None
