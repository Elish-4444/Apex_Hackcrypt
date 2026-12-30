from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from app.services.data_store import store

router = APIRouter(prefix="/history", tags=["History"])

@router.get("")
def get_history() -> List[Dict[str, Any]]:
    return store.get_history()
