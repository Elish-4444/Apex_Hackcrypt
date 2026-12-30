import math
from typing import Optional

def compute_time_to_breach(
    current_population: int,
    surge_capacity: int,
    inflow_rate_per_min: float,
    outflow_rate_per_min: float,
) -> Optional[int]:
    """
    Computes Time-to-Breach (TTB) in minutes until surge capacity is exceeded.
    
    Returns:
    - 0 if current population has already exceeded or met surge capacity.
    - Positive integer minutes remaining if net inflow > 0.
    - None if net inflow <= 0 (population steady or evacuating).
    """
    if current_population >= surge_capacity:
        return 0

    net_flow = inflow_rate_per_min - outflow_rate_per_min
    if net_flow <= 0.0:
        return None

    remaining_capacity = surge_capacity - current_population
    ttb_minutes = math.floor(remaining_capacity / net_flow)
    return max(0, ttb_minutes)
