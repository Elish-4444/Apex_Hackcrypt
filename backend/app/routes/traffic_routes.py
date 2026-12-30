"""REST API v1 endpoints for VANTAGE PS-03 Urban Traffic Intelligence."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException, Query

from app.schemas.traffic import (
    AntiHerdingPlanResponse,
    ApprovalDecisionRequest,
    ApprovalQueueItem,
    CreateIncidentRequest,
    IncidentActionRequest,
    SafetyConstraintsConfig,
    SimulationRunRequest,
    SimulationRunResponse,
    TrafficDashboardSnapshot,
    TrafficIncident,
)
from app.services.traffic.service import traffic_service

router = APIRouter(prefix="/traffic", tags=["PS-03 Traffic Intelligence"])


@router.get("/snapshot", response_model=TrafficDashboardSnapshot, summary="Unified Traffic Operating Snapshot")
def get_traffic_snapshot() -> TrafficDashboardSnapshot:
    return traffic_service.get_snapshot()


@router.get("/map-geojson", summary="Traffic Map GeoJSON by Prediction Horizon")
def get_traffic_map_geojson(horizon: int = Query(default=0, ge=0, le=60)) -> dict[str, Any]:
    return traffic_service.get_map_geojson(horizon=horizon)


@router.post("/incidents", response_model=TrafficIncident, summary="Report New Traffic Incident")
def create_traffic_incident(req: CreateIncidentRequest) -> TrafficIncident:
    return traffic_service.create_incident(req)


@router.post("/incidents/{incident_id}/acknowledge", response_model=TrafficIncident, summary="Acknowledge Incident")
def acknowledge_incident(incident_id: str, req: IncidentActionRequest) -> TrafficIncident:
    try:
        return traffic_service.update_incident_status(incident_id, "acknowledged", req)
    except KeyError as err:
        raise HTTPException(status_code=404, detail=str(err)) from err


@router.post("/incidents/{incident_id}/mitigate", response_model=TrafficIncident, summary="Mark Incident Mitigating")
def mitigate_incident(incident_id: str, req: IncidentActionRequest) -> TrafficIncident:
    try:
        return traffic_service.update_incident_status(incident_id, "mitigating", req)
    except KeyError as err:
        raise HTTPException(status_code=404, detail=str(err)) from err


@router.post("/incidents/{incident_id}/resolve", response_model=TrafficIncident, summary="Resolve Incident")
def resolve_incident(incident_id: str, req: IncidentActionRequest) -> TrafficIncident:
    try:
        return traffic_service.update_incident_status(incident_id, "resolved", req)
    except KeyError as err:
        raise HTTPException(status_code=404, detail=str(err)) from err


@router.get("/anti-herding-routes", response_model=AntiHerdingPlanResponse, summary="Anti-Herding Route Distribution")
def get_anti_herding_routes(
    origin: str = Query(default="Kalanagar Junction (WEH-01)"),
    destination: str = Query(default="Sion / Dadar South"),
) -> AntiHerdingPlanResponse:
    return traffic_service.get_anti_herding_plan(origin=origin, destination=destination)


@router.post("/simulations/counterfactual", response_model=SimulationRunResponse, summary="Run Counterfactual Traffic Simulation")
def run_counterfactual_simulation(req: SimulationRunRequest) -> SimulationRunResponse:
    return traffic_service.run_counterfactual_simulation(req)


@router.get("/simulations/history", response_model=list[SimulationRunResponse], summary="Recent Counterfactual Simulation Runs")
def get_simulation_history() -> list[SimulationRunResponse]:
    return traffic_service.get_simulation_history()


@router.post("/approvals/{approval_id}/decide", response_model=ApprovalQueueItem, summary="Human Approval / Rejection Gate")
def decide_approval(approval_id: str, req: ApprovalDecisionRequest) -> ApprovalQueueItem:
    try:
        return traffic_service.decide_approval(approval_id, req)
    except KeyError as err:
        raise HTTPException(status_code=404, detail=str(err)) from err


@router.get("/audit-trail", summary="SHA-256 Hash-Chained Audit Ledger")
def get_audit_trail() -> dict[str, Any]:
    return traffic_service.get_audit_trail()


@router.get("/settings/safety-constraints", response_model=SafetyConstraintsConfig, summary="Get Signal Safety Constraints")
def get_safety_constraints() -> SafetyConstraintsConfig:
    return traffic_service.get_safety_constraints()


@router.put("/settings/safety-constraints", response_model=SafetyConstraintsConfig, summary="Update Signal Safety Constraints")
def update_safety_constraints(cfg: SafetyConstraintsConfig) -> SafetyConstraintsConfig:
    return traffic_service.update_safety_constraints(cfg)
