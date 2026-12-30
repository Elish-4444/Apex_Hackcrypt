import json
import logging
import time
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from typing import Dict, Any
from app.schemas.planning import PlanningSessionCreate, AuthorizePlanRequest, PlanningSession
from app.services.planning_service import planning_service

router = APIRouter(tags=["Planning"])
logger = logging.getLogger(__name__)

@router.post("/planning/sessions", response_model=PlanningSession)
def create_planning_session(req: PlanningSessionCreate):
    session = planning_service.create_session(
        incident_id=req.incidentId,
        zone_id=req.zoneId,
        problem_statement=req.problemStatement
    )
    return session

@router.get("/planning/sessions/{session_id}", response_model=PlanningSession)
def get_planning_session(session_id: str):
    session = planning_service.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Planning session not found")
    return session

@router.post("/planning/sessions/{session_id}/authorize", response_model=PlanningSession)
def authorize_plan(session_id: str, req: AuthorizePlanRequest):
    session = planning_service.authorize_plan(
        session_id=session_id,
        selected_option_id=req.selectedOptionId,
        operator_badge=req.operatorBadgeId,
        signature=req.digitalSignature
    )
    if not session:
        raise HTTPException(status_code=404, detail="Planning session not found")
    return session

@router.post("/planning/sessions/{session_id}/deliberate")
async def deliberate_endpoint(session_id: str, payload: Dict[str, Any]):
    user_msg = payload.get("message", "")
    return await planning_service.deliberate_with_operator(session_id, user_msg)

# WebSocket endpoint for real-time AI response planning & chat
@router.websocket("/ws/v1/planning/{session_id}")
async def websocket_planning_endpoint(websocket: WebSocket, session_id: str):
    await websocket.accept()
    # Confirm initial connection
    await websocket.send_json({
        "type": "connection_established",
        "sessionId": session_id,
        "timestamp": time.strftime("%H:%M:%S IST"),
        "message": "AI Tactical Response Engine connected. Streaming strategy options..."
    })

    try:
        while True:
            raw_data = await websocket.receive_text()
            try:
                data = json.loads(raw_data)
            except Exception:
                data = {"type": "chat", "message": raw_data}

            msg_type = data.get("type", "chat")

            if msg_type == "ping":
                await websocket.send_json({"type": "pong", "timestamp": time.time()})

            elif msg_type == "chat":
                user_msg = data.get("message", "")
                # Notify operator of deliberative reasoning
                await websocket.send_json({
                    "type": "agent_thinking",
                    "status": "Analyzing sector choke points, transit capacity, and medical readiness..."
                })

                # Call LangChain ChatOpenAI via planning_service
                delib_resp = await planning_service.deliberate_with_operator(session_id, user_msg)

                await websocket.send_json({
                    "type": "chat_response",
                    "author": delib_resp.get("author", "Vantage Tactical AI"),
                    "timestamp": delib_resp.get("timestamp", time.strftime("%H:%M:%S IST")),
                    "text": delib_resp.get("text"),
                    "aiStatus": delib_resp.get("aiStatus"),
                    "confidenceScore": delib_resp.get("confidenceScore"),
                    "recommendedStrategy": delib_resp.get("recommendedStrategy"),
                    "computedFacts": delib_resp.get("computedFacts", []),
                })

            elif msg_type == "request_simulation":
                await websocket.send_json({
                    "type": "simulation_unavailable",
                    "message": "No configured simulation engine is available for this session."
                })

    except WebSocketDisconnect:
        pass
    except Exception as error:
        logger.exception("Planning WebSocket failed for session %s", session_id)
        try:
            await websocket.send_json({"type": "error", "code": "planning_socket_failure"})
        except Exception:
            logger.debug("Planning WebSocket was already closed", exc_info=error)
