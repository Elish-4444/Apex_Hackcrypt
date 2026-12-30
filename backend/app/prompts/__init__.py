"""
Vantage Tactical Command Prompt Package.
Centralized repository for all LLM and LangGraph prompts, system templates,
and cognitive ergonomics guidelines.
"""

from app.prompts.tactical_planning import (
    TACTICAL_COMMAND_SYSTEM_PROMPT,
    SITUATION_ANALYSIS_TEMPLATE,
    OPERATOR_DELIBERATION_TEMPLATE,
    STRATEGY_SYNTHESIS_TEMPLATE,
)
from app.prompts.cause_inference import CAUSE_INFERENCE_TEMPLATE
from app.prompts.compliance_report import INCIDENT_DOSSIER_TEMPLATE

__all__ = [
    "TACTICAL_COMMAND_SYSTEM_PROMPT",
    "SITUATION_ANALYSIS_TEMPLATE",
    "OPERATOR_DELIBERATION_TEMPLATE",
    "STRATEGY_SYNTHESIS_TEMPLATE",
    "CAUSE_INFERENCE_TEMPLATE",
    "INCIDENT_DOSSIER_TEMPLATE",
]
