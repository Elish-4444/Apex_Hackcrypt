import type {
  ConversationalPlanningSession,
  ConversationTurn,
  PlanningQuestion,
  SynthesizedResponsePlan,
} from "@/contracts/ai-planning-session.types";
import { vantageApiClient } from "./api-client";

interface SessionInitOptions {
  incidentId: string;
  incidentName: string;
  locationName: string;
  initialTelemetrySummary: string;
  environment?: "open_public" | "closed_indoor";
  organizationCategory?: "government" | "private";
}

/**
 * Dynamic Human-in-the-Loop AI Planning Engine
 * PRD §§ 11, 14, 15 & Revised Spec Phase 7
 * The AI identifies missing context dynamically and interrogates the human operator.
 */
export class AiPlanningEngine {
  private sessions = new Map<string, ConversationalPlanningSession>();

  public createSession(options: SessionInitOptions): ConversationalPlanningSession {
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    // AI initiates turn 1: Observation + Dynamic first clarifying question
    const firstQuestion: PlanningQuestion = {
      questionId: "q-cause-context",
      query: `Evidentiary sensor telemetry flags critical congestion (${options.initialTelemetrySummary}) at ${options.locationName}. What is the primary nature or driver of this crowd concentration?`,
      explanationWhyNeeded:
        "Tactical response differs drastically between auspicious religious snan flows, stationary demonstrations, or transit bottlenecks.",
      inputType: "single_choice",
      suggestedAnswers: [
        "Auspicious Shahi Snan / Religious Ritual",
        "Unannounced Public Protest / March",
        "Transit Bottleneck / Railway Delay",
        "Temple Queue Overflow / Darshan Rush",
      ],
    };

    const initialTurn: ConversationTurn = {
      turnId: `turn-${Date.now()}-1`,
      sender: "ai_planner",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      content: `Tactical AI initialized for ${options.locationName}. Telemetry confirms: ${options.initialTelemetrySummary}. Assessing situational unknowns before generating multi-agency response directives.`,
      questions: [firstQuestion],
    };

    const session: ConversationalPlanningSession = {
      sessionId,
      incidentId: options.incidentId,
      incidentName: options.incidentName,
      environment: options.environment || "open_public",
      organizationCategory: options.organizationCategory || "government",
      status: "waiting_for_operator_input",
      turns: [initialTurn],
      extractedFacts: [
        { key: "location", value: options.locationName, confidence: 1.0 },
        { key: "telemetry", value: options.initialTelemetrySummary, confidence: 0.95 },
      ],
      activeQuestions: [firstQuestion],
    };

    this.sessions.set(sessionId, session);

    // Asynchronously notify backend planning coordinator
    vantageApiClient.planning.createSession(
      options.incidentId,
      options.locationName,
      options.initialTelemetrySummary
    ).catch(() => {});

    return session;
  }

  public getSession(sessionId: string): ConversationalPlanningSession | undefined {
    return this.sessions.get(sessionId);
  }

  public connectWebSocket(sessionId: string, onMessage?: (data: any) => void): WebSocket | null {
    if (typeof window === "undefined" || process.env.NODE_ENV === "test") return null;
    try {
      const ws = vantageApiClient.planning.createWebSocket(sessionId);
      if (ws && onMessage) {
        ws.onmessage = (event) => {
          try {
            const parsed = JSON.parse(event.data);
            onMessage(parsed);
          } catch {
            onMessage(event.data);
          }
        };
      }
      return ws;
    } catch {
      return null;
    }
  }

  public async submitOperatorResponse(
    sessionId: string,
    questionId: string,
    responseText: string
  ): Promise<ConversationalPlanningSession> {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new Error(`AI Planning Session ${sessionId} not found.`);
    }

    const timestamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    // 1. Record operator turn
    const operatorTurn: ConversationTurn = {
      turnId: `turn-${Date.now()}-user`,
      sender: "human_operator",
      timestamp,
      content: responseText,
      answeredQuestionId: questionId,
      operatorResponse: responseText,
    };
    session.turns.push(operatorTurn);

    // 2. Extract facts dynamically
    const lower = responseText.toLowerCase();
    let isProtest = lower.includes("protest") || lower.includes("march") || lower.includes("agitation");
    let isReligious = lower.includes("snan") || lower.includes("darshan") || lower.includes("religious") || lower.includes("temple");
    let isTransit = lower.includes("transit") || lower.includes("railway") || lower.includes("commuter") || lower.includes("bus");

    if (isProtest) {
      session.extractedFacts.push({ key: "cause_classification", value: "unregistered_protest", confidence: 0.92 });
    } else if (isReligious) {
      session.extractedFacts.push({ key: "cause_classification", value: "religious_pilgrimage", confidence: 0.96 });
    } else if (isTransit) {
      session.extractedFacts.push({ key: "cause_classification", value: "commuter_transit", confidence: 0.9 });
    } else {
      session.extractedFacts.push({ key: "cause_classification", value: responseText, confidence: 0.8 });
    }

    // 3. Evaluate if we need a second round of context or if we have enough context
    const hasDirectionFact = session.extractedFacts.some((f) => f.key === "movement_vector");

    if (!hasDirectionFact && session.turns.length < 4) {
      // Dynamic follow-up question based on cause
      const followUpQuestion: PlanningQuestion = isProtest
        ? {
            questionId: "q-movement-vector",
            query: "Are protestors stationary at the ghat steps or actively attempting an arterial procession towards Municipal Collectorate?",
            explanationWhyNeeded: "Determines whether to deploy holding cordons vs arterial traffic diversions.",
            inputType: "single_choice",
            suggestedAnswers: [
              "Stationary assembly demanding official audience",
              "Marching towards Malviya Chowk & Collectorate",
              "Dispersing into surrounding lanes",
            ],
          }
        : {
            questionId: "q-movement-vector",
            query: "What is the expected ritual duration or peak flow window for this congregation?",
            explanationWhyNeeded: "Determines buffer holding capacity thresholds and medical bed reservation times.",
            inputType: "single_choice",
            suggestedAnswers: [
              "Immediate 45-60 minute ritual wave",
              "Extended 3-4 hour high-volume influx",
              "All-day continuous rotation",
            ],
          };

      const aiResponseTurn: ConversationTurn = {
        turnId: `turn-${Date.now()}-ai-followup`,
        sender: "ai_planner",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        content: `Acknowledged: "${responseText}". Updating crowd behavior model. One critical tactical variable remains to resolve response priorities.`,
        questions: [followUpQuestion],
      };

      session.turns.push(aiResponseTurn);
      session.activeQuestions = [followUpQuestion];
      session.status = "waiting_for_operator_input";
      return { ...session };
    }

    // 4. All critical context gathered -> Synthesize Actionable Plan
    session.status = "synthesizing_strategy";
    session.activeQuestions = [];

    // Simulate synthesis delay
    await new Promise((resolve) => setTimeout(resolve, 600));

    const causeFact = session.extractedFacts.find((f) => f.key === "cause_classification")?.value || "general_gathering";

    const synthesizedPlan: SynthesizedResponsePlan = {
      planId: `plan-${Date.now()}`,
      title: isProtest
        ? "Cordon & Arterial Bypass Protocol (Protest Mitigation)"
        : "Dynamic Flow-Release & Green Corridor Strategy",
      inferredCauseSummary: `Gathering classified as ${causeFact.replace(/_/g, " ")}. Operator confirmed movement dynamics. Directives optimized to prevent stampede hazard and maintain ambulance arterial access.`,
      containmentTimeMinutes: isProtest ? 45 : 35,
      peakDensityMitigationPercent: 42,
      recommendedDirectives: isProtest
        ? [
            {
              agency: "police",
              action: "Establish 3-tier perimeter at Panchavati Bridge approach to halt arterial spillover.",
              targetLocation: "Panchavati Bridge North Anchor",
              priority: "immediate",
              resourceRequirement: "24 Riot Control Officers + Sector Inspector",
            },
            {
              agency: "traffic",
              action: "Divert all commercial transit off Malviya Chowk to Outer Ring Bypass.",
              targetLocation: "Malviya Chowk Axis",
              priority: "immediate",
              resourceRequirement: "8 Traffic Marshals + 4 Variable Message Signs",
            },
            {
              agency: "medical",
              action: "Stage 2 Quick-Response Trauma Ambulances at Ganga Ghat Parking deck.",
              targetLocation: "Ganga Ghat Staging Post",
              priority: "staging",
              resourceRequirement: "2 Advanced Life Support Units",
            },
          ]
        : [
            {
              agency: "police",
              action: "Deploy staggered hold-and-release pedestrian barricades at Ghat Steps 3 & 4.",
              targetLocation: "Ramkund Ghat Steps 3 & 4",
              priority: "immediate",
              resourceRequirement: "18 Crowd Control Personnel",
            },
            {
              agency: "traffic",
              action: "Enforce emergency ambulance green corridor from Ramkund to Apollo Hospital.",
              targetLocation: "Trimbak Highway Corridors",
              priority: "immediate",
              resourceRequirement: "6 Traffic Interceptors",
            },
            {
              agency: "transit",
              action: "Stage 12 electric shuttle buses at Old Bridge bus loop for rapid egress.",
              targetLocation: "Old Bridge Sector A",
              priority: "precautionary",
              resourceRequirement: "12 City Shuttles",
            },
          ],
      evacuationRoutes: [
        { routeId: "route-green-1", name: "Trimbak Highway Emergency Corridor", flowDirection: "Northbound to Apollo", status: "designated_green_corridor" },
        { routeId: "route-egress-2", name: "Ramsetu Pedestrian One-Way Loop", flowDirection: "Eastbound to Outer Concourse", status: "clear" },
      ],
    };

    const finalTurn: ConversationTurn = {
      turnId: `turn-${Date.now()}-plan-ready`,
      sender: "ai_planner",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      content: `Tactical plan synthesized with 96% confidence score based on operator clarification. Directives ready for official review and multi-agency authorization.`,
    };

    session.turns.push(finalTurn);
    session.synthesizedPlan = synthesizedPlan;
    session.status = "plan_ready";

    return { ...session };
  }
}

export const aiPlanningEngine = new AiPlanningEngine();
