"""Deterministic urban traffic physics and signal-control mathematics.

All calculations in this module are pure, reproducible, and free of LLM calls.
Safety-critical signal constraints and downstream spillover guards are enforced
here before any recommendation reaches an operator approval queue.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def bpr_travel_time_minutes(
    distance_km: float,
    free_flow_speed_kmh: float,
    volume_veh_per_hr: float,
    capacity_veh_per_hr: float,
    alpha: float = 0.15,
    beta: float = 4.0,
) -> float:
    """Bureau of Public Roads (BPR) link travel-time function in minutes."""
    safe_speed = max(5.0, free_flow_speed_kmh)
    t0_min = (max(0.05, distance_km) / safe_speed) * 60.0
    vc_ratio = max(0.0, volume_veh_per_hr) / max(1.0, capacity_veh_per_hr)
    vc_ratio = min(vc_ratio, 2.5)
    return round(t0_min * (1.0 + alpha * (vc_ratio**beta)), 2)


def greenshields_speed_kmh(
    free_flow_speed_kmh: float,
    density_veh_per_km: float,
    jam_density_veh_per_km: float,
) -> float:
    """Greenshields linear speed-density relation, floored at crawl speed."""
    ratio = _clamp(density_veh_per_km / max(1.0, jam_density_veh_per_km), 0.0, 0.96)
    return round(max(3.5, free_flow_speed_kmh * (1.0 - ratio)), 1)


def compute_tcpi(
    *,
    vc_ratio: float,
    inflow_rate_per_min: float,
    outflow_rate_per_min: float,
    predicted_surge_pct: float = 0.0,
    downstream_congestion_pct: float = 0.0,
    weather_friction_pct: float = 0.0,
) -> dict[str, Any]:
    """Traffic Congestion Pressure Index (TCPI) in [0, 100].

    Deterministic urban traffic analogue to VANTAGE's Pressure Index:
      - 40% current volume-to-capacity utilization
      - 20% inflow/outflow accumulation trend
      - 15% short-horizon predicted surge
      - 15% downstream spillover dependency
      - 10% weather/visibility friction
    """
    utilization = _clamp(vc_ratio * 100.0, 0.0, 100.0)
    net_flow = inflow_rate_per_min - outflow_rate_per_min
    trend = _clamp(50.0 + net_flow * 1.4, 0.0, 100.0)
    forecast = _clamp(50.0 + predicted_surge_pct * 1.8, 0.0, 100.0)
    downstream = _clamp(downstream_congestion_pct, 0.0, 100.0)
    weather = _clamp(weather_friction_pct, 0.0, 100.0)

    score = round(
        _clamp(
            0.40 * utilization
            + 0.20 * trend
            + 0.15 * forecast
            + 0.15 * downstream
            + 0.10 * weather,
            0.0,
            100.0,
        ),
        1,
    )

    if score >= 80.0:
        tier = "critical"
    elif score >= 62.0:
        tier = "warning"
    elif score >= 42.0:
        tier = "watch"
    else:
        tier = "normal"

    return {
        "tcpi": score,
        "tier": tier,
        "utilization": round(utilization, 1),
        "trend": round(trend, 1),
        "forecast": round(forecast, 1),
        "downstream": round(downstream, 1),
        "weather": round(weather, 1),
    }


def compute_time_to_gridlock(
    current_queue_veh: float,
    max_queue_capacity_veh: float,
    arrival_rate_per_min: float,
    service_rate_per_min: float,
) -> int | None:
    """Estimated minutes until intersection queue reaches spillover capacity."""
    if current_queue_veh >= max_queue_capacity_veh:
        return 0
    net_growth = arrival_rate_per_min - service_rate_per_min
    if net_growth <= 0.1:
        return None
    minutes = math.floor((max_queue_capacity_veh - current_queue_veh) / net_growth)
    return min(180, max(1, minutes))


@dataclass(frozen=True)
class SignalSafetyConstraints:
    min_green_sec: int = 15
    max_green_sec: int = 90
    yellow_sec: int = 4
    all_red_sec: int = 2
    min_cycle_sec: int = 60
    max_cycle_sec: int = 160
    downstream_spillover_cap_pct: float = 85.0


def optimize_webster_signal(
    *,
    ns_flow_veh_per_hr: float,
    ew_flow_veh_per_hr: float,
    ns_saturation_veh_per_hr: float = 1800.0,
    ew_saturation_veh_per_hr: float = 1600.0,
    downstream_congestion_pct: float = 40.0,
    emergency_preempt_phase: str | None = None,
    constraints: SignalSafetyConstraints | None = None,
) -> dict[str, Any]:
    """Compute Webster's optimal cycle length and safe green-time splits.

    Enforces minimum/maximum green times and caps green extension when the
    downstream intersection is nearing spillover.
    """
    cfg = constraints or SignalSafetyConstraints()
    y_ns = _clamp(ns_flow_veh_per_hr / max(200.0, ns_saturation_veh_per_hr), 0.05, 0.72)
    y_ew = _clamp(ew_flow_veh_per_hr / max(200.0, ew_saturation_veh_per_hr), 0.05, 0.72)
    total_y = min(0.92, y_ns + y_ew)

    lost_per_phase = cfg.yellow_sec + cfg.all_red_sec
    total_lost = 2 * lost_per_phase  # 2 primary signal phases (N-S / E-W)

    raw_cycle = (1.5 * total_lost + 5.0) / max(0.08, 1.0 - total_y)
    cycle_sec = int(round(_clamp(raw_cycle, cfg.min_cycle_sec, cfg.max_cycle_sec)))

    effective_green = max(cfg.min_green_sec * 2, cycle_sec - total_lost)
    ns_share = y_ns / max(0.05, y_ns + y_ew)

    ns_green = int(round(_clamp(effective_green * ns_share, cfg.min_green_sec, cfg.max_green_sec)))
    ew_green = int(round(_clamp(effective_green - ns_green, cfg.min_green_sec, cfg.max_green_sec)))

    spillover_guard_triggered = False
    guard_notes: list[str] = []

    if downstream_congestion_pct >= cfg.downstream_spillover_cap_pct and emergency_preempt_phase is None:
        spillover_guard_triggered = True
        capped_ns = max(cfg.min_green_sec, int(round(ns_green * 0.85)))
        reclaimed = ns_green - capped_ns
        ns_green = capped_ns
        ew_green = min(cfg.max_green_sec, ew_green + reclaimed)
        guard_notes.append(
            f"Downstream congestion {downstream_congestion_pct:.0f}% ≥ {cfg.downstream_spillover_cap_pct:.0f}% cap; "
            f"mainline green throttled to {ns_green}s to prevent downstream spillover."
        )

    if emergency_preempt_phase == "NS":
        ns_green = min(cfg.max_green_sec, ns_green + 18)
        ew_green = max(cfg.min_green_sec, ew_green - 10)
        guard_notes.append("Emergency pre-emption boost applied to N-S phase within safety bounds.")
    elif emergency_preempt_phase == "EW":
        ew_green = min(cfg.max_green_sec, ew_green + 18)
        ns_green = max(cfg.min_green_sec, ns_green - 10)
        guard_notes.append("Emergency pre-emption boost applied to E-W phase within safety bounds.")

    final_cycle = ns_green + ew_green + total_lost

    return {
        "cycleSec": final_cycle,
        "nsGreenSec": ns_green,
        "ewGreenSec": ew_green,
        "yellowSec": cfg.yellow_sec,
        "allRedSec": cfg.all_red_sec,
        "flowRatioY": round(total_y, 3),
        "spilloverGuardTriggered": spillover_guard_triggered,
        "safetyBoundsOk": (
            cfg.min_green_sec <= ns_green <= cfg.max_green_sec
            and cfg.min_green_sec <= ew_green <= cfg.max_green_sec
        ),
        "notes": guard_notes,
    }


def compute_green_wave_offset(
    distance_m: float,
    progression_speed_kmh: float,
    cycle_sec: int,
) -> int:
    """Progression offset (seconds) for coordinated corridor green-wave."""
    speed_mps = max(3.0, progression_speed_kmh / 3.6)
    travel_sec = max(0.0, distance_m) / speed_mps
    return int(round(travel_sec % max(30, cycle_sec)))


def estimate_queue_vehicles(
    arrival_rate_veh_per_hr: float,
    red_time_sec: int,
    residual_queue_veh: float = 0.0,
) -> int:
    """Deterministic arrival-during-red queue approximation."""
    arrived = (max(0.0, arrival_rate_veh_per_hr) / 3600.0) * max(0, red_time_sec)
    return max(0, int(round(residual_queue_veh + arrived)))


def anti_herding_split(
    route_impedances: list[float],
    route_capacities: list[float],
    emergency_flags: list[bool],
    temperature: float = 3.2,
) -> list[float]:
    """Capacity-weighted softmax split preventing all traffic from collapsing onto one route.

    Returns percentages summing to 100.0 across parallel candidate routes.
    Routes flagged as reserved emergency corridors receive a steep penalty so
    general traffic is steered onto non-conflicting alternatives.
    """
    if not route_impedances:
        return []
    if len(route_impedances) == 1:
        return [100.0]

    min_imp = min(route_impedances)
    weights: list[float] = []
    for imp, cap, is_emrg in zip(route_impedances, route_capacities, emergency_flags):
        normalized = (imp - min_imp) / max(1.0, min_imp)
        raw_w = max(1.0, cap) * math.exp(-temperature * normalized)
        if is_emrg:
            raw_w *= 0.12  # Strongly preserve emergency corridor capacity
        weights.append(raw_w)

    total = sum(weights)
    if total <= 0:
        equal = round(100.0 / len(weights), 1)
        return [equal for _ in weights]

    pcts = [round((w / total) * 100.0, 1) for w in weights]
    diff = round(100.0 - sum(pcts), 1)
    if pcts:
        max_idx = pcts.index(max(pcts))
        pcts[max_idx] = round(pcts[max_idx] + diff, 1)
    return pcts
