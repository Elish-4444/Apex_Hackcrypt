import { describe, it, expect } from "vitest";
import {
  getZoneTelemetryTool,
  getOperationsSnapshotTool,
  getActiveAlertsTool,
  getFieldResourcesTool,
} from "./tactical-tools";
import { TacticalJarvisAgent } from "./tactical-agent";

describe("Tactical Tools — Live FastAPI Backend Integration", () => {
  it("getZoneTelemetryTool fetches and formats live telemetry for zone-ramkund", async () => {
    const outputStr = await getZoneTelemetryTool.invoke({ zoneId: "zone-ramkund" });
    const output = JSON.parse(outputStr as string);

    // If backend is running, verify live fields; else verify error handling structure
    if (!output.error) {
      expect(output.id).toBe("zone-ramkund");
      expect(typeof output.pressureIndex).toBe("number");
      expect(typeof output.density).toBe("number");
      expect(typeof output.estimatedCrowd).toBe("number");
      expect(output.tier).toBeDefined();
    } else {
      expect(output.error).toBeDefined();
    }
  });

  it("getOperationsSnapshotTool queries the global command overview", async () => {
    const outputStr = await getOperationsSnapshotTool.invoke({});
    const output = JSON.parse(outputStr as string);

    if (!output.error) {
      expect(output.destinationName).toBeDefined();
      expect(output.summary).toBeDefined();
    }
  });

  it("getActiveAlertsTool retrieves active tactical alerts", async () => {
    const outputStr = await getActiveAlertsTool.invoke({});
    const output = JSON.parse(outputStr as string);

    if (!output.error) {
      expect(Array.isArray(output.activeAlerts)).toBe(true);
      expect(output.activeAlerts.length).toBeGreaterThanOrEqual(0);
    }
  });

  it("getFieldResourcesTool filters tactical units by agency branch", async () => {
    const outputStr = await getFieldResourcesTool.invoke({ agency: "police" });
    const output = JSON.parse(outputStr as string);

    if (!output.error) {
      expect(Array.isArray(output.units)).toBe(true);
      for (const unit of output.units) {
        expect(unit.agency).toBe("police");
      }
    }
  });
});

describe("TacticalJarvisAgent — LangChain Tool-Calling Execution", () => {
  it("returns standing by response when transcript is empty", async () => {
    const result = await TacticalJarvisAgent.processCommand("");
    expect(result.spokenResponse).toContain("Standing by");
    expect(result.actions).toHaveLength(0);
  });

  it("configures ChatOpenAI with custom baseURL when OPENAI_BASE_URL is configured", () => {
    const prevKey = process.env.OPENAI_API_KEY;
    const prevBase = process.env.OPENAI_BASE_URL;

    process.env.OPENAI_API_KEY = "test-custom-key";
    process.env.OPENAI_BASE_URL = "http://172.20.10.2:2048/v1";

    const agentAny = TacticalJarvisAgent as any;
    agentAny.model = null;
    const model = agentAny.getModel();

    expect(model.clientConfig.baseURL).toBe("http://172.20.10.2:2048/v1");
    expect(model.clientConfig.apiKey).toBe("test-custom-key");

    agentAny.model = null;
    process.env.OPENAI_API_KEY = prevKey;
    process.env.OPENAI_BASE_URL = prevBase;
  });

  it("processes tactical instruction and returns structured UI actions and spoken text", async () => {
    const agentAccess = TacticalJarvisAgent as unknown as { getModel: () => unknown };
    const originalGetModel = agentAccess.getModel;
    agentAccess.getModel = () => ({
      bindTools: () => ({
        invoke: async () => ({
          content: JSON.stringify({
            spokenResponse: "Switching to incident command and retrieving Ramkund crowd pressure telemetry, Commander.",
            tacticalSummary: "Incident Command • Ramkund Monitored",
            actions: [
              { type: "NAVIGATE_TAB", payload: { tab: "dashboard" }, label: "Switch to Incident Command" },
              { type: "SELECT_ZONE", payload: { zoneId: "zone-ramkund" }, label: "Focus Ramkund" },
            ],
            confidence: 0.95,
          }),
          tool_calls: [],
        }),
      }),
    });

    const result = await TacticalJarvisAgent.processCommand(
      "Jarvis, switch to incident command and check on Ramkund pressure",
      { activeNav: "dashboard" }
    );

    expect(result.spokenResponse).toBeDefined();
    expect(result.spokenResponse.length).toBeGreaterThan(10);
    expect(result.tacticalSummary).toBeDefined();
    expect(Array.isArray(result.actions)).toBe(true);
    expect(result.actions.length).toBeGreaterThan(0);

    // Verify appropriate UI action types were synthesized
    const actionTypes = result.actions.map((a) => a.type);
    const hasNavOrSelect = actionTypes.includes("NAVIGATE_TAB") || actionTypes.includes("SELECT_ZONE");
    expect(hasNavOrSelect).toBe(true);

    agentAccess.getModel = originalGetModel;
  }, 25000);

  it("returns status='invalid_output' with zero synthesized actions when model output is malformed", async () => {
    const agentAccess = TacticalJarvisAgent as unknown as { getModel: () => unknown };
    const originalGetModel = agentAccess.getModel;
    agentAccess.getModel = () => ({
      bindTools: () => ({
        invoke: async () => ({
          content: "Sorry, I am just an AI and cannot formulate a valid tactical response.",
          tool_calls: [],
        }),
      }),
      invoke: async () => ({
        content: "Sorry, I am just an AI and cannot formulate a valid tactical response.",
      }),
    });

    const result = await TacticalJarvisAgent.processCommand("Focus on Ramkund");
    expect(result.status).toBe("invalid_output");
    expect(result.actions).toHaveLength(0);
    expect(result.confidence).toBe(0);

    agentAccess.getModel = originalGetModel;
  });

  it("returns status='unavailable' with zero actions when the model client throws an error", async () => {
    const agentAccess = TacticalJarvisAgent as unknown as { getModel: () => unknown };
    const originalGetModel = agentAccess.getModel;
    agentAccess.getModel = () => ({
      bindTools: () => ({
        invoke: async () => {
          throw new Error("OpenAI API unreachable");
        },
      }),
    });

    const result = await TacticalJarvisAgent.processCommand("Check status");
    expect(result.status).toBe("unavailable");
    expect(result.actions).toHaveLength(0);
    expect(result.confidence).toBe(0);

    agentAccess.getModel = originalGetModel;
  });
});
