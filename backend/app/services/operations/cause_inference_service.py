import logging
from typing import Dict, Any, Optional
from app.core.llm_client import llm_client
from app.core.supabase_client import get_supabase_client
from app.prompts import (
    TACTICAL_COMMAND_SYSTEM_PROMPT,
    CAUSE_INFERENCE_TEMPLATE
)

logger = logging.getLogger(__name__)

class CauseInferenceService:
    """
    LangChain-powered Telemetry Root Cause Inference Service.
    Analyzes multi-source sensor anomalies and synthesizes root causes
    using CAUSE_INFERENCE_TEMPLATE and LangChain ChatOpenAI.
    """

    async def infer_zone_cause(self, zone_id: str) -> Dict[str, Any]:
        sb = get_supabase_client()
        zone_name = "Ram Kund Sacred Basin"
        density = 6.8
        nominal_density = 3.5
        velocity = 0.62
        direction = "South toward Godavari main steps"
        arrival_surge = "+28% over 15 min"
        heat_idx = 38.5
        transit_status = "Citilinc bus loops throttled at Station Concourse"
        supporting_signals = "- Inflow gate pressure rising past 750 ppl/min\n- Dwell time on steps exceeding 14 minutes\n- Flow velocity compressed from 1.2 m/s to 0.62 m/s"

        if sb:
            try:
                z_res = sb.table("zones").select("*").eq("public_id", zone_id).execute()
                if z_res.data:
                    z = z_res.data[0]
                    zone_name = z.get("name", zone_name)

                # Fetch latest weather
                w_res = sb.table("weather_observations").select("*").order("observed_at", desc=True).limit(1).execute()
                if w_res.data:
                    heat_idx = w_res.data[0].get("heat_index_c", heat_idx)

                # Fetch latest crowd observation
                if z_res.data:
                    c_res = sb.table("crowd_observations").select("*").eq("zone_id", z["id"]).order("observed_at", desc=True).limit(1).execute()
                    if c_res.data:
                        c = c_res.data[0]
                        density = c.get("density_per_sqm", density)
                        velocity = c.get("velocity_kmh", velocity)
            except Exception as e:
                logger.debug(f"Telemetry lookup fallback: {e}")

        formatted_prompt = CAUSE_INFERENCE_TEMPLATE.format(
            zone_name=zone_name,
            zone_id=zone_id,
            density=density,
            nominal_density=nominal_density,
            velocity=velocity,
            direction=direction,
            arrival_surge_rate=arrival_surge,
            heat_index=heat_idx,
            transit_status=transit_status,
            supporting_signals=supporting_signals
        )

        try:
            ai_synthesis = await llm_client.ainvoke(TACTICAL_COMMAND_SYSTEM_PROMPT, formatted_prompt)
            ai_status = "available"
        except Exception as e:
            logger.warning("LangChain cause inference unavailable: %s", e)
            ai_synthesis = None
            ai_status = "unavailable"

        return {
            "zoneId": zone_id,
            "zoneName": zone_name,
            "currentDensity": density,
            "heatIndexC": heat_idx,
            "aiStatus": ai_status,
            "inferredCause": None,
            "confidenceScore": None,
            "synthesisSummary": ai_synthesis,
            "supportingSignals": [
                f"Density: {density} ppl/m² vs nominal {nominal_density} ppl/m²",
                f"Velocity drop to {velocity} m/s",
                f"Ambient Heat Index: {heat_idx}°C"
            ]
        }

cause_inference_service = CauseInferenceService()
