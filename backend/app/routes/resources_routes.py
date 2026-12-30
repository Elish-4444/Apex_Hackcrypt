from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from app.schemas.resources import ResourceStatusUpdate
from app.services.resources.service import resource_service
from app.core.errors import PersistenceUnavailable

router = APIRouter(prefix="/resources", tags=["Resources"])

@router.get("")
def get_resources(
    agency: Optional[str] = Query(None, description="Filter by agency or type"),
    status: Optional[str] = Query(None, description="Filter by status: staged, en_route, active, resting"),
    zone_id: Optional[str] = Query(None, description="Filter by assigned zone ID")
) -> List[Dict[str, Any]]:
    return resource_service.get_resources(agency=agency, status=status, zone_id=zone_id)

@router.get("/{resource_id}")
def get_resource(resource_id: str) -> Dict[str, Any]:
    res = resource_service.get_resource_by_id(resource_id)
    if not res:
        raise HTTPException(status_code=404, detail="Resource unit not found")
    return res

@router.patch("/{resource_id}")
def update_resource(resource_id: str, req: ResourceStatusUpdate) -> Dict[str, Any]:
    try:
        return resource_service.dispatch_resource(
            resource_id=resource_id,
            assigned_zone_id=req.assignedZoneId,
            assigned_zone_name=req.assignedZoneName,
            status=req.status
        )
    except KeyError:
        raise HTTPException(status_code=404, detail="Resource unit not found")
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except PersistenceUnavailable as error:
        raise HTTPException(
            status_code=503,
            detail={"code": "persistence_unavailable", "message": str(error), "retryable": True},
        ) from error
