from fastapi import APIRouter, HTTPException

from app.schemas.simulation import (
    AntiHerdingOptimizationRequest,
    AntiHerdingOptimizationResult,
    ContextualSimulationRequest,
    ContextualSimulationResult,
    SimulationRequest,
    SimulationResult,
)
from app.services.orchestration.context_simulation_agent import context_simulation_orchestrator
from app.services.simulation.service import simulation_service


router = APIRouter(prefix="/simulations", tags=["Simulation"])


@router.post("/run", response_model=SimulationResult)
def run_simulation(request: SimulationRequest) -> SimulationResult:
    try:
        return simulation_service.run(request)
    except ValueError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error


@router.post("/anti-herding/optimize", response_model=AntiHerdingOptimizationResult)
def optimize_anti_herding(request: AntiHerdingOptimizationRequest) -> AntiHerdingOptimizationResult:
    try:
        return simulation_service.optimize_anti_herding(request)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


@router.post("/context-predict", response_model=ContextualSimulationResult)
async def predict_contextual_simulation(
    request: ContextualSimulationRequest,
) -> ContextualSimulationResult:
    try:
        return await context_simulation_orchestrator.run(request)
    except Exception as error:
        raise HTTPException(status_code=500, detail=f"Context simulation failed: {error}") from error


