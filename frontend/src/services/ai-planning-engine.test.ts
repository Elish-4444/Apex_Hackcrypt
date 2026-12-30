import { describe, expect, it } from "vitest";
import { AiPlanningEngine } from "./ai-planning-engine";

describe("AiPlanningEngine — Dynamic Multi-turn HITL Planning", () => {
  it("initializes dynamic session, asks relevant first question, and extracts telemetry", () => {
    const engine = new AiPlanningEngine();
    const session = engine.createSession({
      incidentId: "inc-001",
      incidentName: "Ramkund Ghat Surge",
      locationName: "Ramkund Sacred Ghats",
      initialTelemetrySummary: "6.8 ppl/m² density",
    });

    expect(session.status).toBe("waiting_for_operator_input");
    expect(session.turns.length).toBe(1);
    expect(session.activeQuestions.length).toBe(1);
    expect(session.activeQuestions[0].query).toContain("Ramkund Sacred Ghats");
  });

  it("dynamically adapts follow-up questions when operator identifies unannounced protest", async () => {
    const engine = new AiPlanningEngine();
    const session = engine.createSession({
      incidentId: "inc-002",
      incidentName: "Panchavati Bridge Congestion",
      locationName: "Panchavati Bridge",
      initialTelemetrySummary: "7.2 ppl/m² density",
    });

    const questionId = session.activeQuestions[0].questionId;
    const updatedSession = await engine.submitOperatorResponse(
      session.sessionId,
      questionId,
      "Unannounced Public Protest / March"
    );

    // AI adapts dynamically: asks about movement vector / procession towards Collectorate
    expect(updatedSession.turns.length).toBe(3); // Initial AI turn + Operator response + AI follow-up
    expect(updatedSession.activeQuestions.length).toBe(1);
    expect(updatedSession.activeQuestions[0].query).toContain("protestors stationary");
    expect(updatedSession.status).toBe("waiting_for_operator_input");

    // Operator answers second question
    const q2Id = updatedSession.activeQuestions[0].questionId;
    const finalSession = await engine.submitOperatorResponse(
      session.sessionId,
      q2Id,
      "Marching towards Malviya Chowk & Collectorate"
    );

    // AI synthesizes plan specifically for protest bypass & perimeter
    expect(finalSession.status).toBe("plan_ready");
    expect(finalSession.synthesizedPlan).toBeDefined();
    expect(finalSession.synthesizedPlan?.title).toContain("Protest Mitigation");
    expect(finalSession.synthesizedPlan?.recommendedDirectives.some((d) => d.agency === "police")).toBe(true);
    expect(finalSession.synthesizedPlan?.recommendedDirectives.some((d) => d.action.includes("perimeter"))).toBe(true);
  });
});
