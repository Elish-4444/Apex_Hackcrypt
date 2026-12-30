from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from app.services.data_store import store
from app.services.reports.service import compliance_report_service

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.get("")
def get_reports() -> List[Dict[str, Any]]:
    return store.get_reports()

@router.get("/{report_id}")
def get_report(report_id: str) -> Dict[str, Any]:
    rep = store.get_report_by_id(report_id)
    if not rep:
        raise HTTPException(status_code=404, detail="Incident report dossier not found")
    return rep

@router.post("/generate/{incident_id}")
async def generate_incident_dossier(incident_id: str) -> Dict[str, Any]:
    return await compliance_report_service.generate_dossier(incident_id)
