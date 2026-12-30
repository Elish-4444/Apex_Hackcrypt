from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from app.services.operations.service import operations_service
from app.services.operations.cause_inference_service import cause_inference_service

router = APIRouter(prefix="/operations", tags=["Operations"])

@router.get("/snapshot")
def get_operations_snapshot() -> Dict[str, Any]:
    return operations_service.get_snapshot()

@router.get("/zones")
def get_zones() -> List[Dict[str, Any]]:
    return operations_service.get_zones()

@router.get("/zones/{zone_id}")
def get_zone(zone_id: str) -> Dict[str, Any]:
    zone = operations_service.get_zone(zone_id)
    if not zone:
        raise HTTPException(status_code=404, detail="Zone telemetry not found")
    return zone

@router.post("/zones/{zone_id}/infer-cause")
async def infer_zone_cause(zone_id: str) -> Dict[str, Any]:
    zone = operations_service.get_zone(zone_id)
    if not zone:
        raise HTTPException(status_code=404, detail="Zone telemetry not found")
    return await cause_inference_service.infer_zone_cause(zone_id)

@router.get("/timeline-horizons")
def get_timeline_horizons(include_geo: bool = False) -> List[Dict[str, Any]]:
    return operations_service.get_timeline_horizons(include_geo=include_geo)

@router.get("/geographic-model")
def get_geographic_model(horizon: int = 0) -> Dict[str, Any]:
    return operations_service.get_geographic_model(horizon_minutes=horizon)

@router.get("/intelligence")
def get_operational_intelligence() -> Dict[str, Any]:
    return operations_service.get_intelligence()
