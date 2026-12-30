from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any, Optional
from app.schemas.alerts import AlertStatusUpdate
from app.services.alerts.service import alert_service
from app.core.errors import PersistenceUnavailable
from app.services.operations.service import operations_service

router = APIRouter(prefix="/alerts", tags=["Alerts"])

@router.get("/derived")
def get_derived_alerts() -> List[Dict[str, Any]]:
    return operations_service.get_intelligence()["alerts"]

@router.get("")
def get_alerts(
    severity: Optional[str] = Query(None, description="Filter by severity: critical, warning, info"),
    status: Optional[str] = Query(None, description="Filter by status: open, acknowledged, investigating, resolved, dismissed")
) -> List[Dict[str, Any]]:
    return alert_service.get_alerts(severity=severity, status=status)

@router.get("/{alert_id}")
def get_alert(alert_id: str) -> Dict[str, Any]:
    alert = alert_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert

@router.get("/{alert_id}/diagnostics")
def get_alert_diagnostics(alert_id: str) -> Dict[str, Any]:
    return alert_service.get_alert_diagnostics(alert_id)

@router.patch("/{alert_id}/status")
def update_alert_status(alert_id: str, update: AlertStatusUpdate) -> Dict[str, Any]:
    try:
        return alert_service.transition_alert_status(alert_id, update.status)
    except KeyError:
        raise HTTPException(status_code=404, detail="Alert not found")
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except PersistenceUnavailable as error:
        raise HTTPException(
            status_code=503,
            detail={"code": "persistence_unavailable", "message": str(error), "retryable": True},
        ) from error
