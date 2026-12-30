from fastapi import APIRouter, HTTPException, status
from typing import List, Dict, Any
from app.services.data_store import store
from app.schemas.premises import PremisesDraftCreate, PremisesPublishRequest
from app.services.premises.service import premises_draft_service

router = APIRouter(prefix="/premises", tags=["Premises"])

@router.get("")
def get_premises() -> List[Dict[str, Any]]:
    return store.get_premises()

@router.get("/{site_id}")
def get_premises_by_id(site_id: str) -> Dict[str, Any]:
    site = store.get_premises_by_id(site_id)
    if not site:
        raise HTTPException(status_code=404, detail="Premises site not found")
    return site

@router.get("/{site_id}/floors/{floor_id}")
def get_floor_plan(site_id: str, floor_id: str) -> Dict[str, Any]:
    site = store.get_premises_by_id(site_id)
    if not site:
        raise HTTPException(status_code=404, detail="Premises site not found")
    for bldg in site.get("buildings", []):
        for floor in bldg.get("floors", []):
            if floor.get("floorId") == floor_id:
                return floor
    raise HTTPException(status_code=404, detail="Floor plan not found")

@router.post("/{site_id}/buildings/{building_id}/floors/vectorize")
def vectorize_floor_plan(site_id: str, building_id: str, metadata: Dict[str, Any]) -> Dict[str, Any]:
    return store.vectorize_floor_plan(site_id, building_id, metadata)

@router.put("/{site_id}/buildings/{building_id}/floors/{floor_id}/layout")
def save_floor_layout(site_id: str, building_id: str, floor_id: str, layout: Dict[str, Any]) -> Dict[str, Any]:
    return store.update_floor_layout(site_id, building_id, floor_id, layout)

@router.post("/draft", status_code=status.HTTP_201_CREATED)
def save_premises_draft(payload: PremisesDraftCreate) -> Dict[str, Any]:
    try:
        return premises_draft_service.save_draft(payload)
    except KeyError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error

@router.get("/drafts/{draft_id}")
def get_premises_draft(draft_id: str) -> Dict[str, Any]:
    draft = premises_draft_service.get_draft(draft_id)
    if not draft:
        raise HTTPException(status_code=404, detail="Premises draft not found")
    return draft

@router.post("/{site_id}/publish")
def publish_premises_draft(site_id: str, payload: PremisesPublishRequest) -> Dict[str, Any]:
    try:
        return premises_draft_service.publish(site_id, payload.draftId, payload)
    except KeyError as error:
        raise HTTPException(status_code=404, detail=str(error)) from error
    except PermissionError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except RuntimeError as error:
        if "not configured" in str(error):
            raise HTTPException(status_code=503, detail=str(error)) from error
        raise HTTPException(status_code=409, detail=str(error)) from error
