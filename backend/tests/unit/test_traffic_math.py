"""Unit tests for deterministic PS-03 traffic physics and signal optimization."""

from app.services.operations.math.traffic_math import (
    SignalSafetyConstraints,
    anti_herding_split,
    bpr_travel_time_minutes,
    compute_green_wave_offset,
    compute_tcpi,
    compute_time_to_gridlock,
    greenshields_speed_kmh,
    optimize_webster_signal,
)


def test_bpr_travel_time_increases_with_congestion():
    free = bpr_travel_time_minutes(2.0, 50.0, 200, 2000)
    heavy = bpr_travel_time_minutes(2.0, 50.0, 2000, 2000)
    over = bpr_travel_time_minutes(2.0, 50.0, 2600, 2000)
    assert free < heavy < over


def test_greenshields_speed_bounds():
    assert greenshields_speed_kmh(60.0, 0.0, 120.0) == 60.0
    assert greenshields_speed_kmh(60.0, 60.0, 120.0) == 30.0
    assert greenshields_speed_kmh(60.0, 200.0, 120.0) >= 3.5


def test_tcpi_tier_classification():
    low = compute_tcpi(vc_ratio=0.25, inflow_rate_per_min=10, outflow_rate_per_min=20)
    high = compute_tcpi(
        vc_ratio=0.98,
        inflow_rate_per_min=65,
        outflow_rate_per_min=45,
        predicted_surge_pct=15,
        downstream_congestion_pct=92,
        weather_friction_pct=12,
    )
    assert low["tier"] == "normal"
    assert high["tier"] == "critical"
    assert 0.0 <= low["tcpi"] < high["tcpi"] <= 100.0


def test_webster_signal_safety_bounds_and_spillover_guard():
    cfg = SignalSafetyConstraints(min_green_sec=15, max_green_sec=90, downstream_spillover_cap_pct=85.0)
    normal = optimize_webster_signal(
        ns_flow_veh_per_hr=1200,
        ew_flow_veh_per_hr=600,
        downstream_congestion_pct=45.0,
        constraints=cfg,
    )
    guarded = optimize_webster_signal(
        ns_flow_veh_per_hr=1200,
        ew_flow_veh_per_hr=600,
        downstream_congestion_pct=94.0,
        constraints=cfg,
    )
    assert normal["safetyBoundsOk"] is True
    assert guarded["safetyBoundsOk"] is True
    assert guarded["spilloverGuardTriggered"] is True
    assert guarded["nsGreenSec"] <= normal["nsGreenSec"]
    assert cfg.min_green_sec <= guarded["nsGreenSec"] <= cfg.max_green_sec


def test_emergency_preemption_boosts_phase_within_bounds():
    cfg = SignalSafetyConstraints(min_green_sec=15, max_green_sec=90)
    base = optimize_webster_signal(ns_flow_veh_per_hr=900, ew_flow_veh_per_hr=900, constraints=cfg)
    preempt = optimize_webster_signal(
        ns_flow_veh_per_hr=900,
        ew_flow_veh_per_hr=900,
        emergency_preempt_phase="NS",
        constraints=cfg,
    )
    assert preempt["nsGreenSec"] > base["nsGreenSec"]
    assert preempt["safetyBoundsOk"] is True


def test_green_wave_offset_and_gridlock_ttg():
    offset = compute_green_wave_offset(distance_m=1000, progression_speed_kmh=36.0, cycle_sec=120)
    assert offset == 100
    assert compute_time_to_gridlock(40, 100, 10, 5) == 12
    assert compute_time_to_gridlock(40, 100, 5, 10) is None
    assert compute_time_to_gridlock(100, 100, 10, 5) == 0


def test_anti_herding_split_sums_to_100_and_preserves_emergency():
    splits = anti_herding_split(
        route_impedances=[6.0, 6.8, 7.4],
        route_capacities=[3200, 3200, 2200],
        emergency_flags=[True, False, False],
    )
    assert abs(sum(splits) - 100.0) < 0.2
    # Emergency-flagged route receives significantly reduced general traffic share
    assert splits[0] < splits[1]
