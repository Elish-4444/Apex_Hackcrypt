from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from app.schemas.incidents import (
    DirectiveDispatchRequest,
    DirectiveToggleRequest,
    IncidentClosureRequest,
    IncidentCreateRequest,
)
from app.services.incidents.service import incident_service
from app.core.errors import PersistenceUnavailable
from datetime import datetime, timezone

router = APIRouter(prefix="/incidents", tags=["Incidents"])

@router.get("")
def get_incidents() -> List[Dict[str, Any]]:
    return incident_service.get_incidents()

@router.get("/{incident_id}")
def get_incident(incident_id: str) -> Dict[str, Any]:
    inc = incident_service.get_incident_by_id(incident_id)
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return inc

@router.post("")
def create_incident(req: IncidentCreateRequest) -> Dict[str, Any]:
    new_inc = {
        "title": req.title,
        "zone": req.zone,
        "severity": req.severity,
        "crowdCount": req.crowdCount,
        "peakDensity": req.peakDensity,
        "startTime": datetime.now(timezone.utc).isoformat(),
        "status": "Active Deployment",
        "selectedStrategy": req.selectedStrategy,
        "directives": [d.model_dump() for d in req.directives] if req.directives else []
    }
    try:
        return incident_service.create_incident(new_inc)
    except PersistenceUnavailable as error:
        raise HTTPException(
            status_code=503,
            detail={"code": "persistence_unavailable", "message": str(error), "retryable": True},
        ) from error

@router.patch("/{incident_id}/directives/{directive_id}")
def toggle_directive(incident_id: str, directive_id: str, req: DirectiveToggleRequest) -> Dict[str, Any]:
    try:
        return incident_service.toggle_directive(
            incident_id=incident_id,
            directive_id=directive_id,
            milestone_checked=req.milestoneChecked,
            status=req.status
        )
    except KeyError:
        raise HTTPException(status_code=404, detail="Directive or incident not found")
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    except PersistenceUnavailable as error:
        raise HTTPException(
            status_code=503,
            detail={"code": "persistence_unavailable", "message": str(error), "retryable": True},
        ) from error

@router.post("/{incident_id}/directives/{directive_id}/dispatch")
def dispatch_directive(incident_id: str, directive_id: str, req: DirectiveDispatchRequest) -> Dict[str, Any]:
    try:
        return incident_service.dispatch_directive(
            incident_id,
            directive_id,
            req.idempotentOrderId,
            req.operatorBadgeId,
            req.digitalSignature,
        )
    except KeyError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    except PersistenceUnavailable as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except RuntimeError as error:
        if "not configured" in str(error):
            raise HTTPException(status_code=503, detail=str(error)) from error
        raise HTTPException(status_code=409, detail=str(error)) from error

@router.post("/{incident_id}/close")
def close_incident(incident_id: str, req: IncidentClosureRequest) -> Dict[str, Any]:
    try:
        return incident_service.close_incident(
            incident_id,
            req.closureReason,
            req.closureNote,
            req.operatorBadgeId,
            req.digitalSignature,
        )
    except KeyError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    except PersistenceUnavailable as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except RuntimeError as error:
        if "not configured" in str(error):
            raise HTTPException(status_code=503, detail=str(error)) from error
        raise HTTPException(status_code=409, detail=str(error)) from error
