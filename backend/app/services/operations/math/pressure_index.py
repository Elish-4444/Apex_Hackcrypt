import math
from typing import Dict, Any

def compute_pressure_index(
    current_population: int,
    safe_capacity: int,
    surge_capacity: int,
    inflow_rate_per_min: float,
    outflow_rate_per_min: float,
    heat_index_c: float = 30.0,
    dependency_stress: float = 0.0,
    forecast_surge_pct: float = 0.0,
    w_utilization: float = 0.40,
    w_trend: float = 0.25,
    w_forecast: float = 0.15,
    w_dependency: float = 0.10,
    w_thermal: float = 0.10,
) -> Dict[str, Any]:
    """
    Computes deterministic multi-component Pressure Index PI(z, t) in [0, 100].
    
    Components:
    - Utilization U(z, t): ratio of current population to safe capacity
    - Trend T(z, t): net inflow rate scaled against safe capacity
    - Forecast F(z, t): 15-minute forward projected surge impact
    - Dependency D(z, t): chokepoint or adjacent zone stress
    - Thermal W(t): crowd stress induced by ambient heat index (HI)
    """
    # 1. Capacity Utilization U in [0, 100]
    if safe_capacity <= 0:
        utilization = 100.0
    else:
        utilization = min(100.0, (current_population / safe_capacity) * 100.0)

    # 2. Trend T in [0, 100] (50 is neutral, >50 means accumulating crowd)
    net_inflow = inflow_rate_per_min - outflow_rate_per_min
    if safe_capacity > 0:
        # 1% capacity accumulation per min = +10 score points
        rate_fraction = (net_inflow / safe_capacity) * 100.0
        trend = max(0.0, min(100.0, 50.0 + (rate_fraction * 10.0)))
    else:
        trend = 50.0

    # 3. Forecast F in [0, 100]
    forecast = max(0.0, min(100.0, 50.0 + forecast_surge_pct * 2.0))

    # 4. Dependency Stress D in [0, 100]
    dep_clamped = max(0.0, min(100.0, dependency_stress))

    # 5. Thermal Stress W in [0, 100]
    # Baseline comfortable: <= 28C (0 score). Extreme danger: >= 45C (100 score).
    if heat_index_c <= 28.0:
        thermal_stress = 0.0
    elif heat_index_c >= 45.0:
        thermal_stress = 100.0
    else:
        thermal_stress = ((heat_index_c - 28.0) / (45.0 - 28.0)) * 100.0

    # Weighted sum
    raw_pi = (
        (w_utilization * utilization)
        + (w_trend * trend)
        + (w_forecast * forecast)
        + (w_dependency * dep_clamped)
        + (w_thermal * thermal_stress)
    )
    pi = round(max(0.0, min(100.0, raw_pi)), 1)

    # Tier classification
    if pi >= 85.0:
        tier = "critical"
    elif pi >= 70.0:
        tier = "warning"
    elif pi >= 50.0:
        tier = "watch"
    else:
        tier = "normal"

    slack_capacity = max(0, safe_capacity - current_population)

    return {
        "pressureIndex": pi,
        "tier": tier,
        "utilization": round(utilization, 2),
        "trend": round(trend, 2),
        "forecast": round(forecast, 2),
        "dependencyStress": round(dep_clamped, 2),
        "thermalStress": round(thermal_stress, 2),
        "slackCapacity": slack_capacity,
    }
