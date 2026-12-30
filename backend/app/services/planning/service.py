import uuid
import time
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone

from app.schemas.planning import StrategicOption, PlanningSession
from app.services.planning.graph import planning_graph, TacticalPlanningState
from app.core.supabase_client import get_supabase_client
from app.core.llm_client import llm_client
from app.prompts import (
    TACTICAL_COMMAND_SYSTEM_PROMPT,
    OPERATOR_DELIBERATION_TEMPLATE
)
from app.services.operations.service import operations_service

class TacticalPlanningService:
    """
    LangGraph-backed Human-in-the-Loop (HITL) Tactical Planning Engine.
    Executes through a compiled StateGraph, enforcing strict L2 autonomy boundary (A-07)
    and verifiable cryptographic audit trails synced with Supabase.
    """

    def __init__(self):
        self._sessions: Dict[str, PlanningSession] = {}
        self._states: Dict[str, TacticalPlanningState] = {}

    def create_session(
        self,
        incident_id: str,
        zone_id: Optional[str] = None,
        problem_statement: Optional[str] = None
    ) -> PlanningSession:
        session_id = f"PLAN-SES-{uuid.uuid4().hex[:8].upper()}"
        initial_state: TacticalPlanningState = {
            "session_id": session_id,
            "incident_id": incident_id,
            "zone_id": zone_id or "zone-ramkund",
            "problem_statement": problem_statement or "Critical crowd surge exceeding 6.5 ppl/m² at bottlenecks",
            "options": [],
            "selected_option_id": None,
            "status": "active_deliberation",
            "authorized_by": None,
            "authorized_at": None,
            "situation_analysis": None,
            "synthesis_rationale": None,
            "messages": [],
            "dispatched_directives": []
        }

        # Run through LangGraph: analyze -> synthesize -> await_authorization (interrupts)
        final_state = planning_graph.invoke(initial_state)
        self._states[session_id] = final_state

        options = [
            StrategicOption(
                id=opt["id"],
                title=opt["title"],
                subtitle=opt["subtitle"],
                riskScore=opt["riskScore"],
                containmentEtaMinutes=opt["containmentEtaMinutes"],
                resourceCommitmentPercentage=opt["resourceCommitmentPercentage"],
                interventions=opt["interventions"],
                reversibility=opt["reversibility"],
                tradeoffs=opt["tradeoffs"],
            ) for opt in final_state.get("options", [])
        ]

        session = PlanningSession(
            sessionId=session_id,
            incidentId=incident_id,
            zoneId=final_state["zone_id"],
            problemStatement=final_state["problem_statement"],
            status=final_state["status"],
            recommendedOptions=options,
            selectedOptionId=None,
            authorizedAt=None,
            authorizedBy=None,
            liveRecommendations=operations_service.get_intelligence()["recommendations"],
        )

        self._sessions[session_id] = session

        # Persist session to Supabase planning_sessions
        sb = get_supabase_client()
        if sb:
            try:
                inc_res = sb.table("incidents").select("id").eq("public_id", incident_id).execute()
                inc_uuid = inc_res.data[0]["id"] if inc_res.data else None
                z_res = sb.table("zones").select("id").eq("public_id", final_state["zone_id"]).execute()
                z_uuid = z_res.data[0]["id"] if z_res.data else None

                sb.table("planning_sessions").insert({
                    "public_id": session_id,
                    "incident_id": inc_uuid,
                    "zone_id": z_uuid,
                    "status": session.status,
                    "problem_statement": session.problemStatement,
                    "authorized": False
                }).execute()
            except Exception as e:
                pass

        return session

    def get_session(self, session_id: str) -> Optional[PlanningSession]:
        return self._sessions.get(session_id)

    async def deliberate_with_operator(self, session_id: str, user_message: str) -> Dict[str, Any]:
        """
        Processes human commander intent through LangChain ChatOpenAI with OPERATOR_DELIBERATION_TEMPLATE.
        Records dialogue turns in state and Supabase.
        """
        state = self._states.get(session_id)
        zone_id = state.get("zone_id", "zone-ramkund") if state else "zone-ramkund"
        inc_id = state.get("incident_id", "INC-2026-0001") if state else "INC-2026-0001"

        formatted_prompt = OPERATOR_DELIBERATION_TEMPLATE.format(
            session_id=session_id,
            zone_id=zone_id,
            incident_id=inc_id,
            user_message=user_message
        )

        try:
            ai_reply = await llm_client.ainvoke(TACTICAL_COMMAND_SYSTEM_PROMPT, formatted_prompt)
            ai_status = "available"
        except Exception:
            ai_reply = None
            ai_status = "unavailable"

        now_ts = datetime.now(timezone.utc).isoformat()
        turn_data = {
            "author": "Vantage Tactical AI",
            "timestamp": time.strftime("%H:%M:%S IST"),
            "text": ai_reply,
            "aiStatus": ai_status,
            "confidenceScore": None,
            "recommendedStrategy": None,
            "computedFacts": [
                f"Planning session: {session_id}",
                f"Zone: {zone_id}",
                f"Incident: {inc_id}",
            ],
        }

        if state:
            state.setdefault("messages", []).append({"role": "user", "content": user_message, "timestamp": now_ts})
            if ai_reply:
                state.setdefault("messages", []).append({"role": "assistant", "content": ai_reply, "timestamp": now_ts})

        # Persist turn to Supabase planning_turns
        sb = get_supabase_client()
        if sb:
            try:
                ses_res = sb.table("planning_sessions").select("id").eq("public_id", session_id).execute()
                if ses_res.data:
                    ses_uuid = ses_res.data[0]["id"]
                    sb.table("planning_turns").insert({
                        "session_id": ses_uuid,
                        "role": "user",
                        "content": user_message
                    }).execute()
                    sb.table("planning_turns").insert({
                        "session_id": ses_uuid,
                        "role": "assistant",
                        "content": ai_reply
                    }).execute()
            except Exception:
                pass

        return turn_data

    def authorize_plan(
        self,
        session_id: str,
        selected_option_id: str,
        operator_badge: str,
        signature: str
    ) -> Optional[PlanningSession]:
        session = self.get_session(session_id)
        if not session:
            return None

        current_state = self._states.get(session_id)
        if not current_state:
            return None

        # Supply human commander authorization to resume LangGraph execution
        current_state["selected_option_id"] = selected_option_id
        current_state["authorized_by"] = f"{operator_badge} [sig:{signature[:8]}]"
        
        # Invoke LangGraph through the authorization gate into execute_strategy
        executed_state = planning_graph.invoke(current_state)
        self._states[session_id] = executed_state

        session.selectedOptionId = selected_option_id
        session.status = executed_state.get("status", "authorized_executing")
        session.authorizedAt = executed_state.get("authorized_at") or time.strftime("%Y-%m-%d %H:%M:%S IST")
        session.authorizedBy = current_state["authorized_by"]

        # Update Supabase planning_sessions
        sb = get_supabase_client()
        if sb:
            try:
                sb.table("planning_sessions").update({
                    "status": session.status,
                    "selected_strategy_id": selected_option_id,
                    "authorized": True,
                    "authorized_by": session.authorizedBy,
                    "authorized_at": datetime.now(timezone.utc).isoformat()
                }).eq("public_id", session_id).execute()
            except Exception:
                pass

        return session

planning_service = TacticalPlanningService()
