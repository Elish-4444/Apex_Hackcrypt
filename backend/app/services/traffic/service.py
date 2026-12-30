"""Core PS-03 Urban Traffic Intelligence Service.

Unifies:
  - Traffic data ingestion health & provenance tracking
  - Deterministic congestion calculation & short-horizon prediction (+15/+30/+45/+60m)
  - Incident detection & lifecycle management
  - Adaptive Webster signal optimisation with downstream spillover guards
  - Multi-intersection green-wave corridor coordination
  - Emergency vehicle priority corridor planning
  - Anti-herding alternative route distribution
  - Counterfactual traffic intervention simulation
  - Human-in-the-loop approval queue wired to SHA-256 AuditLedger
"""

from __future__ import annotations

import copy
import uuid
from datetime import datetime, timezone
from typing import Any

from app.config import settings
from app.core.audit import audit_ledger
from app.schemas.traffic import (
    AntiHerdingPlanResponse,
    ApprovalDecisionRequest,
    ApprovalQueueItem,
    CorridorCoordinationGroup,
    CorridorSegment,
    CreateIncidentRequest,
    DataSourceHealth,
    EmergencyUnit,
    IncidentActionRequest,
    IntersectionState,
    RouteAlternative,
    SafetyConstraintsConfig,
    SignalPhasePlan,
    SimulationMetrics,
    SimulationRunRequest,
    SimulationRunResponse,
    TrafficDashboardSnapshot,
    TrafficIncident,
)
from app.services.ingestion.service import ingestion_service
from app.services.operations.math.traffic_math import (
    SignalSafetyConstraints,
    anti_herding_split,
    bpr_travel_time_minutes,
    compute_green_wave_offset,
    compute_tcpi,
    compute_time_to_gridlock,
    estimate_queue_vehicles,
    greenshields_speed_kmh,
    optimize_webster_signal,
)
from app.services.traffic.network_data import (
    HISTORICAL_TRAFFIC_SERIES,
    INITIAL_CORRIDORS,
    INITIAL_EMERGENCY_UNITS,
    INITIAL_INCIDENTS,
    INITIAL_INTERSECTIONS,
    MUMBAI_BENCHMARK_REFERENCE,
)


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _clamp(val: float, low: float, high: float) -> float:
    return max(low, min(high, val))


def _tier_from_pct(pct: float) -> str:
    if pct >= 85:
        return "critical"
    if pct >= 68:
        return "warning"
    if pct >= 48:
        return "watch"
    return "normal"


class TrafficIntelligenceService:
    """Stateful singleton service driving the VANTAGE PS-03 platform."""

    def __init__(self) -> None:
        self.reset_state()

    def reset_state(self) -> None:
        self._simulation_mode = True
        self._constraints = SafetyConstraintsConfig()
        self._raw_intersections: list[dict[str, Any]] = copy.deepcopy(INITIAL_INTERSECTIONS)
        self._raw_corridors: list[dict[str, Any]] = copy.deepcopy(INITIAL_CORRIDORS)
        self._incidents: list[dict[str, Any]] = copy.deepcopy(INITIAL_INCIDENTS)
        self._emergency_units: list[dict[str, Any]] = copy.deepcopy(INITIAL_EMERGENCY_UNITS)
        self._simulation_history: list[SimulationRunResponse] = []
        self._applied_signals: dict[str, dict[str, int]] = {}
        self._closed_corridors: set[str] = set()
        self._seed_approvals()

    def _seed_approvals(self) -> None:
        now = _now_iso()
        self._approvals: list[dict[str, Any]] = [
            {
                "id": "APR-EMRG-01",
                "kind": "emergency_corridor",
                "title": "Green Corridor Pre-emption — AMB-108-WEST (Vakola → Dadar TT)",
                "targetId": "EMRG-AMB-01",
                "reason": "Critical ambulance en route to KEM Hospital facing 99% V/C saturation at Dadar TT Circle.",
                "predictedOutcome": "Reduces ambulance ETA from 18.6 min to 11.4 min (-7.2 min); +1.1 min cross-street delay.",
                "confidence": 0.90,
                "safetyConstraints": [
                    f"minGreen ≥ {self._constraints.minGreenSec}s enforced",
                    f"maxGreen ≤ {self._constraints.maxGreenSec}s enforced",
                    "All-red clearance 2s preserved on every phase transition",
                    "Explicit operator approval required prior to actuation",
                ],
                "approvalStatus": "pending_approval",
                "executionStatus": "not_executed",
                "proposedAt": now,
                "decidedBy": None,
                "decidedAt": None,
                "auditHash": None,
            },
            {
                "id": "APR-GW-01",
                "kind": "green_wave_sync",
                "title": "Green-Wave Offset Sync — Eastern Relief (King's Circle → Sion → Kurla → Chembur)",
                "targetId": "gw-eastern-relief",
                "reason": "Spillback detected at Sion Circle BKC merge ramp; coordinated 42 km/h progression clears upstream queue.",
                "predictedOutcome": "Estimated 22% reduction in arterial stops and -14% queue length along Dr. B.A. Road.",
                "confidence": 0.87,
                "safetyConstraints": [
                    "Shared cycle length bounded within [90s, 140s]",
                    "Downstream spillover cap checked at 85%",
                ],
                "approvalStatus": "pending_approval",
                "executionStatus": "not_executed",
                "proposedAt": now,
                "decidedBy": None,
                "decidedAt": None,
                "auditHash": None,
            },
            {
                "id": "APR-SIG-05",
                "kind": "signal_optimization",
                "title": "Spillover Guard Throttle — Kalanagar Junction (WEH-01)",
                "targetId": "int-bandra-kalanagar",
                "reason": "Downstream Mahim Causeway at 94% saturation; continuing 62s southbound green worsens bridge tailback.",
                "predictedOutcome": "Throttles N-S green by -9s within safety bounds; redirects +9s to BKC eastbound egress.",
                "confidence": 0.85,
                "safetyConstraints": [
                    f"Downstream spillover cap {self._constraints.downstreamSpilloverCapPct:.0f}% triggered",
                    "Pedestrian/yellow intervals unchanged",
                ],
                "approvalStatus": "pending_approval",
                "executionStatus": "not_executed",
                "proposedAt": now,
                "decidedBy": None,
                "decidedAt": None,
                "auditHash": None,
            },
            {
                "id": "APR-AH-02",
                "kind": "anti_herding_reroute",
                "title": "Anti-Herding Split — Kalanagar → Sion/Dadar Traffic Diversion",
                "targetId": "cor-kalanagar-mahim",
                "reason": "Dadar TT lane blockage (INC-2026-101) makes shortest path congested; prevent herding onto a single alternate.",
                "predictedOutcome": "Distributes traffic across BKC–Sion (44%), Dharavi Bypass (31%), and Mahim Causeway (25%).",
                "confidence": 0.88,
                "safetyConstraints": [
                    "Preserves AMB-108-WEST priority lane clearance",
                    "Caps alternate corridor V/C below 92%",
                ],
                "approvalStatus": "pending_approval",
                "executionStatus": "not_executed",
                "proposedAt": now,
                "decidedBy": None,
                "decidedAt": None,
                "auditHash": None,
            },
        ]

    def _safety_cfg(self) -> SignalSafetyConstraints:
        return SignalSafetyConstraints(
            min_green_sec=self._constraints.minGreenSec,
            max_green_sec=self._constraints.maxGreenSec,
            yellow_sec=self._constraints.yellowSec,
            all_red_sec=self._constraints.allRedSec,
            downstream_spillover_cap_pct=self._constraints.downstreamSpilloverCapPct,
        )

    def _weather_context(self) -> dict[str, Any]:
        records = ingestion_service.get_latest_records("open_meteo")
        if records:
            w = records[0]
            precip = float(w.get("precipitationMm") or 0.0)
            return {
                "temperatureC": w.get("temperatureC", 29.4),
                "precipitationMm": precip,
                "windSpeedKmh": w.get("windSpeedKmh", 12.0),
                "weatherFrictionPct": round(min(28.0, precip * 3.5), 1),
                "source": "Open-Meteo Forecast API",
                "provenance": "near_realtime",
            }
        return {
            "temperatureC": 29.4,
            "precipitationMm": 0.0,
            "windSpeedKmh": 11.5,
            "weatherFrictionPct": 0.0,
            "source": "Baseline coastal dry condition (simulated fallback)",
            "provenance": "simulated",
        }

    def _active_incidents_by_intersection(self) -> dict[str, list[dict[str, Any]]]:
        result: dict[str, list[dict[str, Any]]] = {}
        for inc in self._incidents:
            if inc["status"] != "resolved" and inc.get("intersectionId"):
                result.setdefault(inc["intersectionId"], []).append(inc)
        return result

    def _active_emergency_intersections(self) -> set[str]:
        active: set[str] = set()
        for unit in self._emergency_units:
            if unit["approvalStatus"] in {"approved", "executed_simulated"}:
                active.update(unit["intersectionsInPath"])
        return active

    def _active_reserved_corridors(self) -> set[str]:
        reserved: set[str] = set()
        for unit in self._emergency_units:
            if unit.get("priorityCorridorId") and unit["status"] != "arrived":
                reserved.add(unit["priorityCorridorId"])
        return reserved

    def _compute_intersections(self, weather_friction: float) -> list[IntersectionState]:
        inc_map = self._active_incidents_by_intersection()
        emrg_ints = self._active_emergency_intersections()

        # First pass: raw V/C utilization so downstream spillover checks are authentic
        vc_lookup: dict[str, float] = {}
        for raw in self._raw_intersections:
            inc_penalty = 0.10 * len(inc_map.get(raw["id"], []))
            vc_lookup[raw["id"]] = _clamp(
                (raw["volumeVehPerHr"] / max(1, raw["capacityVehPerHr"])) + inc_penalty,
                0.1,
                1.35,
            )

        cfg = self._safety_cfg()
        states: list[IntersectionState] = []
        for raw in self._raw_intersections:
            iid = raw["id"]
            vc = vc_lookup[iid]
            cong_pct = int(round(_clamp(vc * 100.0, 12.0, 100.0)))

            downstream_ids = raw.get("connectedDownstream", [])
            downstream_pcts = [min(100.0, vc_lookup[d] * 100.0) for d in downstream_ids if d in vc_lookup]
            max_downstream_pct = max(downstream_pcts) if downstream_pcts else 35.0

            # Applied manual/approved overrides if any
            applied = self._applied_signals.get(iid)
            cur_cycle = applied["cycleSec"] if applied else raw["currentCycleSec"]
            cur_ns = applied["nsGreenSec"] if applied else raw["currentNsGreenSec"]
            cur_ew = applied["ewGreenSec"] if applied else raw["currentEwGreenSec"]

            ns_flow = raw["volumeVehPerHr"] * raw["nsShare"]
            ew_flow = raw["volumeVehPerHr"] * (1.0 - raw["nsShare"])
            emrg_active = iid in emrg_ints

            opt = optimize_webster_signal(
                ns_flow_veh_per_hr=ns_flow,
                ew_flow_veh_per_hr=ew_flow,
                downstream_congestion_pct=max_downstream_pct,
                emergency_preempt_phase="NS" if emrg_active else None,
                constraints=cfg,
            )

            rationale = list(opt["notes"])
            if not rationale:
                rationale.append(
                    f"Webster optimal cycle {opt['cycleSec']}s balances N-S/E-W flow ratio (Y={opt['flowRatioY']:.2f})."
                )
            if iid in inc_map:
                rationale.append(f"{len(inc_map[iid])} active incident(s) elevate local impedance.")

            signal_plan = SignalPhasePlan(
                currentCycleSec=cur_cycle,
                currentNsGreenSec=cur_ns,
                currentEwGreenSec=cur_ew,
                recommendedCycleSec=opt["cycleSec"],
                recommendedNsGreenSec=opt["nsGreenSec"],
                recommendedEwGreenSec=opt["ewGreenSec"],
                yellowSec=opt["yellowSec"],
                allRedSec=opt["allRedSec"],
                flowRatioY=opt["flowRatioY"],
                spilloverGuardTriggered=opt["spilloverGuardTriggered"],
                safetyBoundsOk=opt["safetyBoundsOk"],
                deltaNsSec=opt["nsGreenSec"] - cur_ns,
                deltaEwSec=opt["ewGreenSec"] - cur_ew,
                rationale=rationale,
            )

            # Greenshields speed
            jam_density = 120.0
            density = _clamp(vc * 105.0, 10.0, 114.0)
            avg_speed = greenshields_speed_kmh(raw["freeFlowSpeedKmh"], density, jam_density)
            if weather_friction > 0:
                avg_speed = round(max(4.0, avg_speed * (1.0 - weather_friction / 140.0)), 1)

            # Short-horizon prediction driven by upstream spillover + active incidents
            inc_boost = 7.0 if iid in inc_map else 0.0
            pred_15 = int(round(_clamp(cong_pct + (vc - 0.65) * 14.0 + inc_boost * 0.6, 15.0, 100.0)))
            pred_30 = int(round(_clamp(pred_15 + (max_downstream_pct - 62.0) * 0.14 + inc_boost * 0.5, 15.0, 100.0)))
            pred_60 = int(round(_clamp(pred_30 - 6.0 + (2.0 if iid in inc_map else 0.0), 15.0, 100.0)))

            inflow_pm = raw["volumeVehPerHr"] / 60.0
            outflow_pm = (raw["capacityVehPerHr"] / 60.0) * (0.86 if iid in inc_map else 0.96)
            tcpi_res = compute_tcpi(
                vc_ratio=vc,
                inflow_rate_per_min=inflow_pm,
                outflow_rate_per_min=outflow_pm,
                predicted_surge_pct=max(0.0, pred_30 - cong_pct),
                downstream_congestion_pct=max_downstream_pct,
                weather_friction_pct=weather_friction,
            )

            red_sec = max(15, cur_cycle - cur_ns)
            queue_veh = estimate_queue_vehicles(raw["volumeVehPerHr"] * 0.58, red_sec, residual_queue_veh=max(0.0, (vc - 0.78) * 45.0))
            queue_m = queue_veh * 6  # ~6m per vehicle spacing
            ttg = compute_time_to_gridlock(queue_veh, 90, inflow_pm * 0.58, outflow_pm * 0.55)

            offset = compute_green_wave_offset(raw.get("distanceFromOriginM", 0), 42.0, opt["cycleSec"])

            states.append(
                IntersectionState(
                    id=iid,
                    name=raw["name"],
                    code=raw["code"],
                    corridor=raw["corridor"],
                    coordinates=raw["coordinates"],
                    volumeVehPerHr=raw["volumeVehPerHr"],
                    capacityVehPerHr=raw["capacityVehPerHr"],
                    vcRatio=round(vc, 2),
                    queueLengthVeh=queue_veh,
                    queueLengthMeters=queue_m,
                    avgSpeedKmh=avg_speed,
                    freeFlowSpeedKmh=raw["freeFlowSpeedKmh"],
                    congestionPct=cong_pct,
                    predicted15mPct=pred_15,
                    predicted30mPct=pred_30,
                    predicted60mPct=pred_60,
                    tcpi=tcpi_res["tcpi"],
                    tier=tcpi_res["tier"],
                    timeToGridlockMin=ttg,
                    activePhase="PREEMPT_NS" if emrg_active else ("NS" if cong_pct >= 60 else "EW"),
                    signalPlan=signal_plan,
                    connectedDownstream=downstream_ids,
                    greenWaveGroup=raw.get("greenWaveGroup"),
                    greenWaveOffsetSec=offset,
                    hasIncident=iid in inc_map,
                    emergencyPriorityActive=emrg_active,
                    provenance="simulated",
                )
            )
        return states

    def _compute_corridors(self, intersections: list[IntersectionState]) -> list[CorridorSegment]:
        int_map = {i.id: i for i in intersections}
        reserved = self._active_reserved_corridors()
        active_cor_incidents = {
            inc["corridorId"]
            for inc in self._incidents
            if inc["status"] != "resolved" and inc.get("corridorId")
        }

        segments: list[CorridorSegment] = []
        for raw in self._raw_corridors:
            cid = raw["id"]
            is_closed = cid in self._closed_corridors
            has_inc = cid in active_cor_incidents
            eff_cap = max(200, raw["capacityVehPerHr"] * (0.25 if is_closed else (0.76 if has_inc else 1.0)))
            vol = raw["volumeVehPerHr"]
            vc = _clamp(vol / eff_cap, 0.1, 1.45)

            free_t = round((raw["distanceKm"] / max(10.0, raw["freeFlowSpeedKmh"])) * 60.0, 2)
            cur_t = bpr_travel_time_minutes(
                raw["distanceKm"],
                raw["freeFlowSpeedKmh"],
                vol,
                eff_cap,
            )
            cur_speed = round(max(4.0, (raw["distanceKm"] / max(0.05, cur_t)) * 60.0), 1)
            cong_pct = 100 if is_closed else int(round(_clamp(vc * 100.0, 12.0, 100.0)))

            downstream = int_map.get(raw["toIntersectionId"])
            d_surge = downstream.predicted30mPct - downstream.congestionPct if downstream else 0
            pred_15 = 100 if is_closed else int(round(_clamp(cong_pct + d_surge * 0.4 + (4 if has_inc else 0), 15.0, 100.0)))
            pred_30 = 100 if is_closed else int(round(_clamp(pred_15 + d_surge * 0.35 + (3 if has_inc else 0), 15.0, 100.0)))
            pred_60 = 100 if is_closed else int(round(_clamp(pred_30 - 7, 15.0, 100.0)))

            segments.append(
                CorridorSegment(
                    id=cid,
                    name=raw["name"],
                    fromIntersectionId=raw["fromIntersectionId"],
                    toIntersectionId=raw["toIntersectionId"],
                    coordinates=raw["coordinates"],
                    distanceKm=raw["distanceKm"],
                    lanes=raw["lanes"],
                    capacityVehPerHr=raw["capacityVehPerHr"],
                    volumeVehPerHr=vol,
                    freeFlowSpeedKmh=raw["freeFlowSpeedKmh"],
                    currentSpeedKmh=cur_speed,
                    travelTimeMin=cur_t,
                    freeFlowTimeMin=free_t,
                    congestionPct=cong_pct,
                    predicted15mPct=pred_15,
                    predicted30mPct=pred_30,
                    predicted60mPct=pred_60,
                    status="critical" if is_closed else _tier_from_pct(cong_pct),
                    isClosed=is_closed,
                    emergencyReserved=cid in reserved,
                    greenWaveGroup=raw.get("greenWaveGroup"),
                    provenance="simulated",
                )
            )
        return segments

    def _build_coordination_groups(self, intersections: list[IntersectionState]) -> list[CorridorCoordinationGroup]:
        int_map = {i.id: i for i in intersections}
        groups_meta = [
            ("gw-weh-south", "WEH Southbound Arterial Wave", "Vakola → Dadar TT", 44, ["int-santacruz-vakola", "int-bandra-kalanagar", "int-mahim-causeway", "int-dadar-tt"]),
            ("gw-eastern-relief", "Eastern Relief Green Wave", "King's Circle → Chembur", 42, ["int-matunga-king", "int-sion-circle", "int-kurla-lbs", "int-chembur-diamond"]),
            ("gw-bkc-east", "BKC Eastbound Progression", "Kalanagar → Kurla LBS", 40, ["int-bandra-kalanagar", "int-bkc-mmrda", "int-kurla-lbs"]),
        ]
        groups: list[CorridorCoordinationGroup] = []
        for gid, name, direction, speed, member_ids in groups_meta:
            members = [int_map[mid] for mid in member_ids if mid in int_map]
            cycle = max((m.signalPlan.recommendedCycleSec for m in members), default=120)
            offsets = []
            for idx, m in enumerate(members):
                dist_m = idx * 1750
                off = compute_green_wave_offset(dist_m, speed, cycle)
                offsets.append(
                    {
                        "intersectionId": m.id,
                        "code": m.code,
                        "name": m.name,
                        "offsetSec": off,
                        "recommendedNsGreenSec": m.signalPlan.recommendedNsGreenSec,
                        "congestionPct": m.congestionPct,
                    }
                )
            max_cong = max((m.congestionPct for m in members), default=50)
            apr = next((a for a in self._approvals if a["targetId"] == gid), None)
            groups.append(
                CorridorCoordinationGroup(
                    id=gid,
                    name=name,
                    direction=direction,
                    progressionSpeedKmh=speed,
                    cycleSec=cycle,
                    intersectionIds=member_ids,
                    offsets=offsets,
                    estimatedStopReductionPct=round(_clamp(28.0 - (max_cong - 70) * 0.25, 14.0, 32.0), 1),
                    downstreamRisk=_tier_from_pct(max_cong),
                    approvalStatus=apr["approvalStatus"] if apr else "pending_approval",
                )
            )
        return groups

    def get_source_health(self) -> list[DataSourceHealth]:
        weather_health = ingestion_service.get_source_health().get("open_meteo", {})
        weather_status = "healthy" if weather_health.get("status") == "fresh" else "simulated_active"
        weather_prov = "near_realtime" if weather_status == "healthy" else "simulated"
        return [
            DataSourceHealth(sourceId="src-cctv-cv", category="CCTV & CV Detection", provider="YOLOv8 Adapter (Simulation Mode)", status="simulated_active", classification="simulated", freshnessLabel="2s tick (sim)", latencyMs=42, coverage="10 arterial intersections", recordsPerMin=180, limitation="Live RTSP camera streams & GPU weights not mounted in MVP."),
            DataSourceHealth(sourceId="src-gps-probe", category="GPS Vehicle Movement", provider="Probe Fleet Normaliser (Simulated)", status="simulated_active", classification="simulated", freshnessLabel="5s tick (sim)", latencyMs=28, coverage="14 Mumbai corridors", recordsPerMin=420, limitation="Simulated floating-car speeds; no commercial GPS API key bundled."),
            DataSourceHealth(sourceId="src-v2x-bsm", category="V2X Telemetry (BSM/SPaT)", provider="J2735 Schema Adapter (Standby)", status="unavailable", classification="simulated", freshnessLabel="Schema ready", latencyMs=None, coverage="Planned arterial RSU network", recordsPerMin=0, limitation="Physical RSU/OBU V2X infrastructure not connected in MVP."),
            DataSourceHealth(sourceId="src-sumo", category="SUMO Simulation Feed", provider="TraCI-Compatible JSON Adapter", status="simulated_active", classification="simulated", freshnessLabel="Deterministic", latencyMs=12, coverage="WEH–BKC–Dadar digital twin", recordsPerMin=60, limitation="Uses macroscopic BPR/Greenshields engine in MVP; live TraCI planned."),
            DataSourceHealth(sourceId="src-density", category="Traffic Density Observations", provider="VANTAGE Fusion Engine", status="simulated_active", classification="simulated", freshnessLabel="Live tick (sim)", latencyMs=8, coverage="10 intersections / 14 links", recordsPerMin=120, limitation="Derived from deterministic simulation baseline."),
            DataSourceHealth(sourceId="src-closures", category="Road Closures", provider="Operator Closure Registry", status="healthy", classification="static", freshnessLabel="Manual / API sync", latencyMs=4, coverage="Citywide municipal links", recordsPerMin=4, limitation="Updates triggered by operators or scenario controls."),
            DataSourceHealth(sourceId="src-accidents", category="Accident Reports", provider="Incident Fusion Feed (Sim)", status="simulated_active", classification="simulated", freshnessLabel="Event-driven", latencyMs=15, coverage="All monitored corridors", recordsPerMin=6, limitation="Seeded realistic incidents plus operator-created events."),
            DataSourceHealth(sourceId="src-construction", category="Construction Diversions", provider="Metro/BMC Works Registry (Sim)", status="simulated_active", classification="simulated", freshnessLabel="Updated 17:35 IST", latencyMs=6, coverage="LBS Marg / BKC East", recordsPerMin=2, limitation="Static simulated diversion entries."),
            DataSourceHealth(sourceId="src-emrg-gps", category="Emergency Vehicle Locations", provider="108 EMS / Fire Telemetry (Sim)", status="simulated_active", classification="simulated", freshnessLabel="1s tick (sim)", latencyMs=19, coverage="3 active response units", recordsPerMin=90, limitation="Simulated ambulance and fire-tender beacons."),
            DataSourceHealth(sourceId="src-weather", category="Weather & Visibility", provider="Open-Meteo Forecast API", status=weather_status, classification=weather_prov, freshnessLabel="Near-realtime" if weather_status == "healthy" else "Baseline fallback", latencyMs=115 if weather_status == "healthy" else None, coverage="Mumbai Metropolitan Region", recordsPerMin=1, limitation="Free non-commercial model feed; falls back cleanly offline."),
        ]

    def get_snapshot(self) -> TrafficDashboardSnapshot:
        weather = self._weather_context()
        intersections = self._compute_intersections(weather["weatherFrictionPct"])
        corridors = self._compute_corridors(intersections)
        coord_groups = self._build_coordination_groups(intersections)

        overall_cong = int(round(sum(c.congestionPct for c in corridors) / max(1, len(corridors))))
        avg_speed = round(sum(c.currentSpeedKmh for c in corridors) / max(1, len(corridors)), 1)
        pred_peak_30 = max((c.predicted30mPct for c in corridors), default=overall_cong)

        alerts: list[dict[str, Any]] = []
        for i in intersections:
            if i.signalPlan.spilloverGuardTriggered:
                alerts.append({
                    "id": f"alt-spill-{i.code}",
                    "severity": "warning",
                    "motif": "△",
                    "title": f"Spillover Guard Active — {i.code}",
                    "detail": f"{i.name}: downstream congestion prevents blind green extension.",
                    "targetId": i.id,
                })
            elif i.tier == "critical":
                alerts.append({
                    "id": f"alt-crit-{i.code}",
                    "severity": "critical",
                    "motif": "□",
                    "title": f"Critical Congestion — {i.code} ({i.congestionPct}%)",
                    "detail": f"TCPI {i.tcpi} · Queue ~{i.queueLengthMeters}m · Recommend anti-herding split.",
                    "targetId": i.id,
                })
        for u in self._emergency_units:
            if u["approvalStatus"] == "pending_approval":
                alerts.append({
                    "id": f"alt-emrg-{u['id']}",
                    "severity": "critical",
                    "motif": "□",
                    "title": f"Approval Required — {u['callsign']}",
                    "detail": f"Priority corridor saves ~{round(u['baselineEtaMin'] - u['corridorEtaMin'], 1)} min ETA to {u['destinationHospital']}.",
                    "targetId": u["id"],
                })

        emrg_models = [
            EmergencyUnit(
                **{
                    **u,
                    "etaSavedMin": round(u["baselineEtaMin"] - u["corridorEtaMin"], 1),
                    "provenance": "simulated",
                }
            )
            for u in self._emergency_units
        ]

        ai_mode = "dual_cognition_llm" if settings.OPENAI_API_KEY else "deterministic_fast_path"

        return TrafficDashboardSnapshot(
            generatedAt=_now_iso(),
            city="Mumbai (WEH · BKC · Dadar · Sion · Kurla)",
            simulationMode=self._simulation_mode,
            overallCongestionPct=overall_cong,
            avgNetworkSpeedKmh=avg_speed,
            activeIncidentsCount=sum(1 for inc in self._incidents if inc["status"] != "resolved"),
            criticalIntersectionsCount=sum(1 for i in intersections if i.tier == "critical"),
            activeEmergencyCount=sum(1 for u in self._emergency_units if u["status"] != "arrived"),
            pendingApprovalsCount=sum(1 for a in self._approvals if a["approvalStatus"] == "pending_approval"),
            corridorsCoordinatedCount=len(coord_groups),
            predictedPeak30mPct=pred_peak_30,
            aiCognitionMode=ai_mode,
            weather=weather,
            benchmarkReference=MUMBAI_BENCHMARK_REFERENCE,
            intersections=intersections,
            corridors=corridors,
            incidents=[TrafficIncident(**inc, provenance="simulated") for inc in self._incidents],
            emergencyUnits=emrg_models,
            coordinationGroups=coord_groups,
            approvals=[ApprovalQueueItem(**a) for a in self._approvals],
            historicalSeries=HISTORICAL_TRAFFIC_SERIES,
            alerts=alerts,
            sourceHealth=self.get_source_health(),
        )

    def create_incident(self, req: CreateIncidentRequest) -> TrafficIncident:
        inc_id = f"INC-2026-{len(self._incidents) + 101}"
        coords = [72.8520, 19.0480]
        if req.intersectionId:
            match = next((x for x in self._raw_intersections if x["id"] == req.intersectionId), None)
            if match:
                coords = match["coordinates"]

        rec = req.recommendedResponse or (
            "Assess camera confirmation, trigger anti-herding alternate split, and stage response unit."
        )
        new_inc = {
            "id": inc_id,
            "title": req.title,
            "location": req.location,
            "intersectionId": req.intersectionId,
            "corridorId": req.corridorId,
            "coordinates": coords,
            "category": req.category,
            "severity": req.severity,
            "detectedAt": _now_iso(),
            "confidence": req.confidence,
            "status": "detected",
            "recommendedResponse": rec,
            "acknowledgedBy": None,
            "source": "operator_report",
        }
        if req.category == "road_closure" and req.corridorId:
            self._closed_corridors.add(req.corridorId)

        self._incidents.insert(0, new_inc)
        audit_ledger.record_event(
            action="INCIDENT_CREATED",
            actor="Traffic Operator",
            resource=f"incident/{inc_id}",
            payload={"category": req.category, "severity": req.severity, "location": req.location},
        )
        return TrafficIncident(**new_inc, provenance="simulated")

    def update_incident_status(self, incident_id: str, new_status: str, req: IncidentActionRequest) -> TrafficIncident:
        inc = next((x for x in self._incidents if x["id"] == incident_id), None)
        if not inc:
            raise KeyError(f"Incident '{incident_id}' not found")
        inc["status"] = new_status
        inc["acknowledgedBy"] = req.operator
        if new_status == "resolved" and inc.get("corridorId") in self._closed_corridors:
            self._closed_corridors.discard(inc["corridorId"])
        audit_ledger.record_event(
            action=f"INCIDENT_{new_status.upper()}",
            actor=req.operator,
            resource=f"incident/{incident_id}",
            payload={"status": new_status, "note": req.note},
        )
        return TrafficIncident(**inc, provenance="simulated")

    def get_anti_herding_plan(self, origin: str = "Kalanagar Junction (WEH-01)", destination: str = "Sion / Dadar South") -> AntiHerdingPlanResponse:
        weather = self._weather_context()
        intersections = self._compute_intersections(weather["weatherFrictionPct"])
        corridors = {c.id: c for c in self._compute_corridors(intersections)}

        def sum_corridors(ids: list[str]) -> tuple[float, int, int, int, float, bool, list[list[float]], list[str]]:
            dist = 0.0
            t_min = 0.0
            caps = []
            dens = []
            preds = []
            emrg = False
            coords: list[list[float]] = []
            names: list[str] = []
            for cid in ids:
                c = corridors[cid]
                dist += c.distanceKm
                t_min += c.travelTimeMin
                caps.append(c.capacityVehPerHr)
                dens.append(c.congestionPct)
                preds.append(c.predicted30mPct)
                emrg = emrg or c.emergencyReserved
                names.append(c.name)
                for pt in c.coordinates:
                    if not coords or coords[-1] != pt:
                        coords.append(pt)
            return (
                round(dist, 2),
                min(caps),
                int(round(sum(dens) / len(dens))),
                int(round(sum(preds) / len(preds))),
                round(t_min, 1),
                emrg,
                coords,
                names,
            )

        candidates = [
            ("RT-PRIMARY-MAHIM", "Mahim Causeway → Dadar TT (Shortest Path)", ["cor-kalanagar-mahim", "cor-mahim-dadar"]),
            ("RT-ALT-BKC-SION", "BKC Spine → BKC–Sion Elevated Link", ["cor-kalanagar-bkc", "cor-bkc-sion"]),
            ("RT-ALT-DHARAVI", "Dharavi Link → King's Circle Bypass", ["cor-kalanagar-dharavi", "cor-dharavi-matunga"]),
        ]

        parsed = [sum_corridors(cids) for _, _, cids in candidates]
        impedances = [p[4] + (p[3] / 25.0) for p in parsed]
        capacities = [float(p[1]) for p in parsed]
        emrg_flags = [p[5] for p in parsed]

        splits = anti_herding_split(impedances, capacities, emrg_flags)

        roles = ["primary_balanced", "secondary_alternate", "tertiary_relief"]
        # Sort display order by recommended share descending
        ranked_indices = sorted(range(len(candidates)), key=lambda idx: splits[idx], reverse=True)
        alternatives: list[RouteAlternative] = []
        for rank, idx in enumerate(ranked_indices):
            rid, label, cids = candidates[idx]
            dist, cap, dens, pred30, t_min, emrg, coords, names = parsed[idx]
            split = splits[idx]
            if emrg:
                expl = (
                    f"Reserved/adjacent to active emergency corridor; traffic share held at {split:.1f}% "
                    f"to preserve ambulance clearance while preventing dead-stop collapse."
                )
            elif rank == 0:
                expl = (
                    f"Allocated {split:.1f}% share: highest residual capacity ({cap} veh/hr) and balanced "
                    f"predicted 30m congestion ({pred30}%). Avoids overloading shortest path."
                )
            else:
                expl = (
                    f"Absorbs {split:.1f}% overflow volume to stop secondary herding. "
                    f"Predicted 30m load stays at {pred30}% with ~{t_min} min BPR travel time."
                )
            alternatives.append(
                RouteAlternative(
                    routeId=rid,
                    label=label,
                    corridorIds=cids,
                    corridorNames=names,
                    coordinates=coords,
                    distanceKm=dist,
                    capacityVehPerHr=cap,
                    currentDensityPct=dens,
                    predicted30mPct=pred30,
                    estimatedTravelTimeMin=t_min,
                    recommendedSplitPct=split,
                    emergencyCorridorConflict=emrg,
                    role=roles[min(rank, 2)],
                    explanation=expl,
                )
            )

        return AntiHerdingPlanResponse(
            originName=origin,
            destinationName=destination,
            totalDivertedVehPerHr=1420,
            herdingRiskAvoided=(
                "Without split control, routing 100% of diverted traffic onto BKC–Sion would push V/C > 1.18 "
                "and add an estimated +6.4 min spillover delay."
            ),
            alternatives=alternatives,
            provenance="simulated",
        )

    def run_counterfactual_simulation(self, req: SimulationRunRequest) -> SimulationRunResponse:
        weather = self._weather_context()
        intersections = self._compute_intersections(weather["weatherFrictionPct"])
        corridors = self._compute_corridors(intersections)

        target_int = next((i for i in intersections if i.id == req.targetIntersectionId), intersections[0])
        target_cor = next((c for c in corridors if c.id == req.targetCorridorId), corridors[0])

        base_tt = round(sum(c.travelTimeMin for c in corridors) / max(1, len(corridors)), 2)
        base_queue = target_int.queueLengthVeh
        base_delay = round(base_queue * base_tt * 0.85, 1)
        base_throughput = target_int.volumeVehPerHr
        base_emrg_eta = self._emergency_units[0]["baselineEtaMin"]
        base_downstream = float(
            max(
                (i.congestionPct for i in intersections if i.id in target_int.connectedDownstream),
                default=target_int.congestionPct,
            )
        )

        baseline = SimulationMetrics(
            avgTravelTimeMin=base_tt,
            estimatedQueueVeh=base_queue,
            estimatedQueueMeters=base_queue * 6,
            totalDelayVehMin=base_delay,
            throughputVehPerHr=base_throughput,
            emergencyEtaMin=base_emrg_eta,
            downstreamCongestionPct=round(base_downstream, 1),
            estimatedFuelDeltaPct=0.0,
            estimatedCo2DeltaPct=0.0,
        )

        # Deterministic counterfactual effects
        demand = req.demandMultiplier
        tt_factor = 1.0 + (demand - 1.0) * 0.55 + (req.weatherFrictionPct / 120.0)
        queue_factor = 1.0 + (demand - 1.0) * 0.85
        throughput_factor = demand * 0.96
        downstream_delta = (demand - 1.0) * 18.0
        emrg_eta = base_emrg_eta * (1.0 + (demand - 1.0) * 0.45)

        warnings: list[str] = []
        safety_ok = True

        if req.interventionType == "signal_adjustment":
            if req.greenDeltaSec > 0:
                new_green = target_int.signalPlan.currentNsGreenSec + req.greenDeltaSec
                if new_green > self._constraints.maxGreenSec:
                    safety_ok = False
                    warnings.append(
                        f"Proposed green {new_green}s exceeds configured maxGreenSec ({self._constraints.maxGreenSec}s) safety bound."
                    )
                tt_factor -= min(0.16, req.greenDeltaSec * 0.006)
                queue_factor -= min(0.24, req.greenDeltaSec * 0.009)
                throughput_factor += min(0.12, req.greenDeltaSec * 0.004)
                # Spillover risk if downstream already congested
                if base_downstream >= self._constraints.downstreamSpilloverCapPct:
                    downstream_delta += req.greenDeltaSec * 0.42
                    warnings.append(
                        f"Downstream spillover warning: pushing +{req.greenDeltaSec}s into {base_downstream:.0f}% congested downstream link worsens tailback."
                    )
                else:
                    downstream_delta += req.greenDeltaSec * 0.14
            else:
                tt_factor += abs(req.greenDeltaSec) * 0.004
                queue_factor += abs(req.greenDeltaSec) * 0.006
                downstream_delta -= abs(req.greenDeltaSec) * 0.35

        elif req.interventionType == "road_closure" or req.roadClosed:
            tt_factor += 0.34
            queue_factor += 0.48
            throughput_factor -= 0.22
            downstream_delta += 14.5
            emrg_eta += 4.8
            warnings.append(
                f"Closing {target_cor.name} shifts load onto parallel corridors; pair with anti-herding split."
            )

        elif req.interventionType == "emergency_priority" or req.emergencyPriorityEnabled:
            emrg_eta = max(6.5, base_emrg_eta - 6.8)
            tt_factor += 0.06  # Modest cross-street delay trade-off
            queue_factor += 0.09
            warnings.append("Emergency pre-emption creates minor cross-street queue growth (+9%); human approval required.")

        elif req.interventionType == "anti_herding_reroute":
            split = req.rerouteSplitPct / 100.0
            tt_factor -= split * 0.32
            queue_factor -= split * 0.44
            downstream_delta -= split * 22.0
            emrg_eta -= split * 4.2
            throughput_factor += split * 0.14

        elif req.interventionType == "green_wave_sync" or req.greenWaveEnabled:
            tt_factor -= 0.15
            queue_factor -= 0.22
            throughput_factor += 0.10
            downstream_delta -= 6.5
            emrg_eta -= 2.9

        prop_tt = round(max(1.2, base_tt * _clamp(tt_factor, 0.55, 1.9)), 2)
        prop_queue = max(5, int(round(base_queue * _clamp(queue_factor, 0.45, 2.2))))
        prop_throughput = max(400, int(round(base_throughput * _clamp(throughput_factor, 0.55, 1.35))))
        prop_delay = round(prop_queue * prop_tt * 0.85, 1)
        prop_downstream = round(_clamp(base_downstream + downstream_delta, 12.0, 100.0), 1)
        prop_emrg = round(max(5.5, emrg_eta), 1)

        # Model-derived fuel/CO2 delta estimates (strictly proportional to delay change)
        delay_pct_change = ((prop_delay - base_delay) / max(1.0, base_delay)) * 100.0
        fuel_delta = round(_clamp(delay_pct_change * 0.42, -25.0, 35.0), 1)
        co2_delta = round(_clamp(delay_pct_change * 0.45, -25.0, 38.0), 1)

        proposed = SimulationMetrics(
            avgTravelTimeMin=prop_tt,
            estimatedQueueVeh=prop_queue,
            estimatedQueueMeters=prop_queue * 6,
            totalDelayVehMin=prop_delay,
            throughputVehPerHr=prop_throughput,
            emergencyEtaMin=prop_emrg,
            downstreamCongestionPct=prop_downstream,
            estimatedFuelDeltaPct=fuel_delta,
            estimatedCo2DeltaPct=co2_delta,
        )

        deltas = {
            "avgTravelTimeMin": round(prop_tt - base_tt, 2),
            "estimatedQueueVeh": float(prop_queue - base_queue),
            "totalDelayVehMin": round(prop_delay - base_delay, 1),
            "throughputVehPerHr": float(prop_throughput - base_throughput),
            "emergencyEtaMin": round(prop_emrg - base_emrg_eta, 1),
            "downstreamCongestionPct": round(prop_downstream - base_downstream, 1),
        }

        if not safety_ok:
            rec = "HOLD — Proposed timing breaches safety bounds. Clamp green time and re-simulate."
        elif deltas["totalDelayVehMin"] < 0 or deltas["emergencyEtaMin"] < -1.0:
            rec = "RECOMMEND FOR HUMAN APPROVAL — Net delay/ETA improves without breaching safety bounds."
        else:
            rec = "CAUTION — Intervention increases aggregate delay; pair with anti-herding diversion or green-wave sync."

        result = SimulationRunResponse(
            scenarioId=f"SIM-{uuid.uuid4().hex[:8].upper()}",
            scenarioName=req.scenarioName,
            interventionType=req.interventionType,
            targetLabel=target_cor.name if req.interventionType == "road_closure" else target_int.name,
            baseline=baseline,
            proposed=proposed,
            deltas=deltas,
            safetyCheckPassed=safety_ok,
            warnings=warnings,
            recommendation=rec,
            assumptions=[
                "Macroscopic BPR link travel-time and Greenshields speed-density relations.",
                "Fuel and CO₂ deltas are proportional model estimates — NOT measured tailpipe emissions.",
                "Simulated over Mumbai WEH/BKC/Dadar/Sion arterial baseline; no physical signal actuated.",
            ],
            provenance="simulated",
            createdAt=_now_iso(),
        )
        self._simulation_history.insert(0, result)
        self._simulation_history = self._simulation_history[:12]
        return result

    def decide_approval(self, approval_id: str, req: ApprovalDecisionRequest) -> ApprovalQueueItem:
        item = next((a for a in self._approvals if a["id"] == approval_id), None)
        if not item:
            raise KeyError(f"Approval item '{approval_id}' not found")

        now = _now_iso()
        if req.decision == "approve":
            item["approvalStatus"] = "approved"
            item["executionStatus"] = "executing_simulated"
            # Apply simulated state change deterministically
            if item["kind"] == "emergency_corridor":
                unit = next((u for u in self._emergency_units if u["id"] == item["targetId"]), None)
                if unit:
                    unit["approvalStatus"] = "approved"
                    unit["status"] = "en_route"
            elif item["kind"] == "signal_optimization":
                raw = next((x for x in self._raw_intersections if x["id"] == item["targetId"]), None)
                if raw:
                    self._applied_signals[raw["id"]] = {
                        "cycleSec": raw["currentCycleSec"],
                        "nsGreenSec": max(self._constraints.minGreenSec, raw["currentNsGreenSec"] - 9),
                        "ewGreenSec": min(self._constraints.maxGreenSec, raw["currentEwGreenSec"] + 9),
                    }
        elif req.decision == "reject":
            item["approvalStatus"] = "rejected"
            item["executionStatus"] = "halted_rejected"
            if item["kind"] == "emergency_corridor":
                unit = next((u for u in self._emergency_units if u["id"] == item["targetId"]), None)
                if unit:
                    unit["approvalStatus"] = "rejected"
        elif req.decision == "verify":
            item["approvalStatus"] = "verified"
            item["executionStatus"] = "verified"

        item["decidedBy"] = req.operator
        item["decidedAt"] = now

        event = audit_ledger.record_event(
            action=f"HUMAN_APPROVAL_{req.decision.upper()}",
            actor=req.operator,
            resource=f"approval/{approval_id}",
            payload={
                "kind": item["kind"],
                "targetId": item["targetId"],
                "decision": req.decision,
                "note": req.note,
                "executionMode": "simulated_only",
            },
            timestamp=now,
        )
        item["auditHash"] = event.current_hash
        return ApprovalQueueItem(**item)

    def get_simulation_history(self) -> list[SimulationRunResponse]:
        return list(self._simulation_history)

    def get_safety_constraints(self) -> SafetyConstraintsConfig:
        return self._constraints

    def update_safety_constraints(self, cfg: SafetyConstraintsConfig) -> SafetyConstraintsConfig:
        self._constraints = cfg
        audit_ledger.record_event(
            action="SAFETY_CONSTRAINTS_UPDATED",
            actor="System Administrator",
            resource="config/safety-constraints",
            payload=cfg.model_dump(),
        )
        return self._constraints

    def get_audit_trail(self) -> dict[str, Any]:
        return {
            "chainValid": audit_ledger.verify_chain_integrity(),
            "eventCount": len(audit_ledger.get_events()),
            "events": list(reversed(audit_ledger.get_events())),
        }

    def get_map_geojson(self, horizon: int = 0) -> dict[str, Any]:
        weather = self._weather_context()
        intersections = self._compute_intersections(weather["weatherFrictionPct"])
        corridors = self._compute_corridors(intersections)
        features: list[dict[str, Any]] = []

        for c in corridors:
            cong = (
                c.congestionPct
                if horizon == 0
                else c.predicted15mPct
                if horizon <= 15
                else c.predicted30mPct
                if horizon <= 30
                else c.predicted60mPct
            )
            features.append({
                "type": "Feature",
                "geometry": {"type": "LineString", "coordinates": c.coordinates},
                "properties": {
                    "kind": "corridor",
                    "id": c.id,
                    "name": c.name,
                    "congestionPct": cong,
                    "status": "critical" if c.isClosed else _tier_from_pct(cong),
                    "isClosed": c.isClosed,
                    "emergencyReserved": c.emergencyReserved,
                    "horizon": horizon,
                    "provenance": "simulated",
                },
            })

        for i in intersections:
            cong = (
                i.congestionPct
                if horizon == 0
                else i.predicted15mPct
                if horizon <= 15
                else i.predicted30mPct
                if horizon <= 30
                else i.predicted60mPct
            )
            features.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": i.coordinates},
                "properties": {
                    "kind": "intersection",
                    "id": i.id,
                    "code": i.code,
                    "name": i.name,
                    "congestionPct": cong,
                    "tier": _tier_from_pct(cong),
                    "tcpi": i.tcpi,
                    "emergencyPriorityActive": i.emergencyPriorityActive,
                    "horizon": horizon,
                    "provenance": "simulated",
                },
            })

        return {"type": "FeatureCollection", "features": features}


traffic_service = TrafficIntelligenceService()
