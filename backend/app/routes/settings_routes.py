import time
from fastapi import APIRouter, Header, HTTPException
from typing import Dict, Any, List
from app.schemas.settings import ThresholdConfig, AuditLogCreate
from app.services.data_store import store
from app.repositories.runtime_config import RuntimeConfigConflict, RuntimeConfigUnavailable
from app.schemas.runtime_config import RuntimeOperationalConfig
from app.services.runtime_config_service import runtime_config_service

router = APIRouter(prefix="/settings", tags=["Settings & Administration"])

@router.get("")
def get_settings() -> Dict[str, Any]:
    try:
        runtime = get_runtime_config()
        thresholds = runtime.alertThresholds.model_dump()
        version = runtime.version
    except (HTTPException, Exception):
        stored = store.get_settings()
        thresholds = stored.get("thresholds", {})
        version = 1
    return {
        "thresholds": thresholds,
        "runtimeVersion": version,
        "logs": store.get_settings().get("logs", []),
    }

@router.put("/thresholds")
def update_thresholds(req: ThresholdConfig) -> Dict[str, Any]:
    try:
        runtime = get_runtime_config()
        updated = runtime.model_copy(update={"alertThresholds": req})
        persisted = update_runtime_config(updated, if_match=str(runtime.version))
        return persisted.alertThresholds.model_dump()
    except (HTTPException, Exception):
        return store.update_thresholds(req.model_dump())


@router.get("/runtime", response_model=RuntimeOperationalConfig)
def get_runtime_config() -> RuntimeOperationalConfig:
    try:
        return runtime_config_service.get()
    except (RuntimeConfigUnavailable, Exception) as error:
        raise HTTPException(
            status_code=503,
            detail={
                "code": "runtime_config_unavailable",
                "message": str(error),
                "retryable": True,
            },
        ) from error


@router.put("/runtime", response_model=RuntimeOperationalConfig)
def update_runtime_config(
    req: RuntimeOperationalConfig,
    if_match: str = Header(..., alias="If-Match"),
) -> RuntimeOperationalConfig:
    try:
        expected_version = int(if_match.strip().strip('"'))
    except ValueError as error:
        raise HTTPException(status_code=400, detail="If-Match must contain an integer version") from error
    try:
        return runtime_config_service.update(req, expected_version)
    except RuntimeConfigConflict as error:
        raise HTTPException(
            status_code=409,
            detail={
                "code": "runtime_config_conflict",
                "message": str(error),
                "retryable": False,
            },
        ) from error
    except RuntimeConfigUnavailable as error:
        raise HTTPException(
            status_code=503,
            detail={
                "code": "runtime_config_unavailable",
                "message": str(error),
                "retryable": True,
            },
        ) from error

@router.get("/audit-logs")
def get_audit_logs() -> List[Dict[str, Any]]:
    return store.get_settings().get("logs", [])

from app.core.audit import audit_ledger

@router.post("/audit-logs")
def add_audit_log(req: AuditLogCreate) -> Dict[str, Any]:
    event = audit_ledger.record_event(
        action=req.action,
        actor="IPS-8824 (A. Shinde)",
        resource=req.resource,
        payload=req.model_dump()
    )
    return {
        "id": f"LOG-{event.sequence}",
        "timestamp": event.timestamp,
        "operatorId": event.actor,
        "action": event.action,
        "resource": event.resource,
        "clearanceRequired": req.clearanceRequired,
        "cryptoSignature": event.current_hash,
        "status": req.status
    }
