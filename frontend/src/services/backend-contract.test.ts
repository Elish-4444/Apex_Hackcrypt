import { describe, expect, it } from "vitest";
import {
  ApiAlertSchema,
  ApiIncidentSchema,
  ApiOperationsSnapshotSchema,
  ApiPlanningSessionSchema,
  ApiPlanningTurnSchema,
  ApiProblemSchema,
  ApiResourceSchema,
} from "@/contracts/api.types";
import { VoiceAgentResultSchema } from "@/features/voice-command/types/voice-command.types";

describe("Backend-Frontend Contract Fixtures Validation", () => {
  it("validates representative operations snapshot payload", () => {
    const rawSnapshot = {
      destinationId: "dest-nashik",
      destinationName: "Nashik Kumbh Mela Sector 1",
      globalCriticality: "watch",
      meanFlowRate: 142.5,
      activeSurgeEvents: 2,
      networkPressureIndex: 68.4,
      summary: {
        totalSectors: 8,
        activeFlowCorridors: 14,
        bottlenecksIdentified: 1,
      },
      weather: {
        temperatureC: 34.2,
        heatIndexC: 38.5,
        apparentTemperatureC: 37.1,
        precipitationMm: 0.0,
        condition: "Clear",
      },
      zones: [
        {
          id: "zone-ramkund",
          zoneId: "zone-ramkund",
          name: "Ram Kund Sacred Basin",
          zoneType: "ghat",
          estimatedCrowd: 14500,
          density: 4.8,
          flowRate: 110.2,
          velocity: 0.85,
          pressureIndex: 72.0,
          tier: "watch",
          timeToBreachMinutes: 45,
          slackCapacity: 1200,
          safeCapacity: 12000,
          nominalCapacity: 10000,
          surgeCapacity: 18000,
          inferredCause: "Inflow convergence at steps 3 and 4",
        },
      ],
    };

    const parsed = ApiOperationsSnapshotSchema.safeParse(rawSnapshot);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.zones[0].pressureIndex).toBe(72.0);
      expect(parsed.data.weather?.heatIndexC).toBe(38.5);
    }
  });

  it("validates representative alert payload", () => {
    const rawAlert = {
      id: "ALT-2026-0001",
      title: "Ram Kund Inflow Velocity Surge",
      severity: "critical",
      status: "open",
      zone: "Ram Kund Sacred Basin",
      zoneId: "zone-ramkund",
      zoneName: "Ram Kund Sacred Basin",
      locationName: "Ghat Steps 3 & 4",
      category: "density_surge",
      timestamp: "2026-09-25T14:30:00Z",
      jurisdiction: "Nashik Police Sector 1",
      inflowRate: 135.5,
      densityValue: 6.2,
      metricCurrent: 6.2,
      metricThreshold: 4.5,
      metricUnit: "ppl/m²",
      description: "Crowd density reached 6.2 ppl/m², exceeding critical threshold of 4.5 ppl/m².",
    };

    const parsed = ApiAlertSchema.safeParse(rawAlert);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.severity).toBe("critical");
      expect(parsed.data.status).toBe("open");
    }
  });

  it("validates representative incident payload with directives", () => {
    const rawIncident = {
      id: "INC-2026-0001",
      title: "Ramkund Sacred Basin Flash Surge",
      severity: "critical",
      status: "active",
      zone: "zone-ramkund",
      zoneId: "zone-ramkund",
      crowdCount: 18500,
      peakDensity: 6.8,
      selectedStrategy: "OPT-ALPHA",
      directives: [
        {
          id: "DIR-001",
          agency: "police",
          callsign: "QRT-Alpha-01",
          frequency: "TAC-2",
          leadUnit: "Inspector S. Patil",
          unitCount: 8,
          location: "Ramkund Ghat Steps 3 & 4",
          action: "Deploy restraint cordons and megaphone guidance",
          status: "pending_authorization",
          milestoneChecked: false,
          timestamp: "14:45",
        },
      ],
      timestamp: "2026-09-25T14:40:00Z",
    };

    const parsed = ApiIncidentSchema.safeParse(rawIncident);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.directives).toHaveLength(1);
      expect(parsed.data.directives[0].milestoneChecked).toBe(false);
    }
  });

  it("validates representative resource dispatch payload", () => {
    const rawResource = {
      id: "RES-POL-01",
      name: "QRT Alpha Unit 1",
      agency: "police",
      type: "police",
      status: "en_route",
      assignedZone: "zone-ramkund",
      assignedZoneId: "zone-ramkund",
      assignedZoneName: "Ramkund Sacred Basin Steps 3 & 4",
      callsign: "QRT-Alpha-01",
      leadOfficer: "Inspector S. Patil",
      personnelCount: 8,
      radioChannel: "TAC-2",
      signalReadiness: 98,
      specialEquipment: ["Megaphones", "Restraint Cordons", "First Aid Kit"],
      lastCheckIn: "2026-09-25T14:42:00Z",
    };

    const parsed = ApiResourceSchema.safeParse(rawResource);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.status).toBe("en_route");
      expect(parsed.data.agency).toBe("police");
    }
  });

  it("validates planning session payload", () => {
    const rawSession = {
      sessionId: "PLAN-SES-88219B10",
      incidentId: "INC-2026-0001",
      zoneId: "zone-ramkund",
      problemStatement: "Critical crowd surge exceeding 6.5 ppl/m² at bottlenecks",
      status: "active_deliberation",
      recommendedOptions: [
        {
          id: "OPT-ALPHA",
          title: "Radial Dispersal & Sector Buffer Ingress Hold",
          subtitle: "Meter inbound Ghat pilgrims while opening arterial bypass routes",
          riskScore: 32,
          containmentEtaMinutes: 18,
          resourceCommitmentPercentage: 45,
          interventions: [
            "Police: Establish metering cordons at Laxman Jhula approach",
            "Traffic: Divert inbound pilgrim buses to Outer Ring Holding Bay",
          ],
          reversibility: "high",
          tradeoffs: [
            "Increases queue dwell time at outer perimeter by 10 minutes",
            "Rapidly relieves sacred pool bottleneck within 15 minutes",
          ],
        },
      ],
      selectedOptionId: null,
      authorizedAt: null,
      authorizedBy: null,
    };

    const parsed = ApiPlanningSessionSchema.safeParse(rawSession);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.recommendedOptions).toHaveLength(1);
      expect(parsed.data.recommendedOptions[0].id).toBe("OPT-ALPHA");
    }
  });

  it("validates planning chat available response payload", () => {
    const rawTurnAvailable = {
      type: "chat_response" as const,
      author: "Vantage Tactical AI",
      timestamp: "14:48:12 IST",
      text: "Based on current sensor telemetry at Ram Kund, Option Alpha provides optimal dispersal with lowest risk.",
      aiStatus: "available" as const,
      confidenceScore: null,
      recommendedStrategy: null,
      computedFacts: [
        "Planning session: PLAN-SES-88219B10",
        "Zone: zone-ramkund",
        "Incident: INC-2026-0001",
      ],
    };

    const parsed = ApiPlanningTurnSchema.safeParse(rawTurnAvailable);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.aiStatus).toBe("available");
      expect(parsed.data.text).toContain("Option Alpha");
    }
  });

  it("validates planning chat unavailable (degraded) response payload", () => {
    const rawTurnUnavailable = {
      type: "chat_response" as const,
      author: "Vantage Tactical AI",
      timestamp: "14:48:12 IST",
      text: null,
      aiStatus: "unavailable" as const,
      confidenceScore: null,
      recommendedStrategy: null,
      computedFacts: [
        "Planning session: PLAN-SES-88219B10",
        "Zone: zone-ramkund",
        "Incident: INC-2026-0001",
      ],
    };

    const parsed = ApiPlanningTurnSchema.safeParse(rawTurnUnavailable);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.aiStatus).toBe("unavailable");
      expect(parsed.data.text).toBeNull();
      expect(parsed.data.recommendedStrategy).toBeNull();
      expect(parsed.data.computedFacts).toHaveLength(3);
    }
  });

  it("validates structured API Problem error payload", () => {
    const rawProblem = {
      code: "persistence_unavailable",
      message: "Database connection timed out during resource dispatch update",
      retryable: true,
    };

    const parsed = ApiProblemSchema.safeParse(rawProblem);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.code).toBe("persistence_unavailable");
      expect(parsed.data.retryable).toBe(true);
    }
  });

  it("validates VoiceAgentResultSchema with available and degraded payloads", () => {
    const availablePayload = {
      status: "available" as const,
      spokenResponse: "Navigating to resources console.",
      tacticalSummary: "Switched view to field resources.",
      actions: [{ type: "NAVIGATE_TAB" as const, payload: { tab: "resources" } }],
      confidence: 0.95,
      telemetryContext: null,
    };

    const parsedAvailable = VoiceAgentResultSchema.safeParse(availablePayload);
    expect(parsedAvailable.success).toBe(true);

    const degradedPayload = {
      status: "unavailable" as const,
      spokenResponse: "Voice tactical assistant is currently unavailable.",
      tacticalSummary: "LLM synthesis unavailable due to server configuration.",
      actions: [],
      confidence: 0,
      problem: {
        code: "llm_unavailable",
        message: "No OpenAI API key configured",
        retryable: true,
      },
    };

    const parsedDegraded = VoiceAgentResultSchema.safeParse(degradedPayload);
    expect(parsedDegraded.success).toBe(true);
  });
});
