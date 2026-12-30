// Dynamic Human-in-the-Loop Conversational AI Planning Engine Data Model (PRD §§ 11, 12, 14, 15)

export type PlanningProcessingStatus =
  | "analyzing_incident"
  | "identifying_missing_context"
  | "waiting_for_operator_input"
  | "synthesizing_strategy"
  | "plan_ready"
  | "authorized";

export type QuestionInputType = "text" | "single_choice" | "multi_choice" | "numeric";

export interface PlanningQuestion {
  questionId: string;
  query: string;
  explanationWhyNeeded: string;
  inputType: QuestionInputType;
  suggestedAnswers?: string[];
}

export interface ConversationTurn {
  turnId: string;
  sender: "ai_planner" | "human_operator";
  timestamp: string;
  content: string;
  questions?: PlanningQuestion[];
  answeredQuestionId?: string;
  operatorResponse?: string;
}

export interface SynthesizedResponsePlan {
  planId: string;
  title: string;
  inferredCauseSummary: string;
  containmentTimeMinutes: number;
  peakDensityMitigationPercent: number;
  recommendedDirectives: {
    agency: "police" | "traffic" | "transit" | "medical";
    action: string;
    targetLocation: string;
    priority: "immediate" | "staging" | "precautionary";
    resourceRequirement: string;
  }[];
  evacuationRoutes: {
    routeId: string;
    name: string;
    flowDirection: string;
    status: "clear" | "congested" | "designated_green_corridor";
  }[];
}

export interface ConversationalPlanningSession {
  sessionId: string;
  incidentId: string;
  incidentName: string;
  environment: "open_public" | "closed_indoor";
  organizationCategory: "government" | "private";
  status: PlanningProcessingStatus;
  turns: ConversationTurn[];
  extractedFacts: {
    key: string;
    value: string;
    confidence: number;
  }[];
  activeQuestions: PlanningQuestion[];
  synthesizedPlan?: SynthesizedResponsePlan;
}
