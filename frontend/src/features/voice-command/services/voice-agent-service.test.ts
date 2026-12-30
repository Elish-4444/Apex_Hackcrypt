import { describe, expect, it, vi, beforeEach } from "vitest";
import { VoiceAgentService } from "./voice-agent-service";
import { TacticalJarvisAgent } from "../agent/tactical-agent";

describe("VoiceAgentService — Vantage Jarvis Head Control Agent", () => {
  beforeEach(() => {
    vi.spyOn(TacticalJarvisAgent, "processCommand").mockImplementation(async (transcript) => {
      const text = transcript.toLowerCase();
      if (text.includes("ramkund")) {
        return {
          status: "available",
          spokenResponse: "Focusing on Ramkund Sacred Basin with current telemetry, Commander.",
          tacticalSummary: "Ramkund Focused",
          actions: [{ type: "SELECT_ZONE", payload: { zoneId: "zone-ramkund" } }],
          confidence: 0.95,
        };
      }
      if (text.includes("tapovan")) {
        return {
          status: "available",
          spokenResponse: "Focusing on Tapovan holding ground, Commander.",
          tacticalSummary: "Tapovan Focused",
          actions: [{ type: "SELECT_ZONE", payload: { zoneId: "zone-tapovan" } }],
          confidence: 0.95,
        };
      }
      if (text.includes("panchavati")) {
        return {
          status: "available",
          spokenResponse: "Navigating to Panchavati sector, Commander.",
          tacticalSummary: "Panchavati Focused",
          actions: [{ type: "SELECT_ZONE", payload: { zoneId: "zone-panchavati" } }],
          confidence: 0.95,
        };
      }
      if (text.includes("resources")) {
        return {
          status: "available",
          spokenResponse: "Switching to resources and workforce dispatch console.",
          tacticalSummary: "Resources Console",
          actions: [{ type: "NAVIGATE_TAB", payload: { tab: "resources" } }],
          confidence: 0.95,
        };
      }
      if (text.includes("alerts")) {
        return {
          status: "available",
          spokenResponse: "Displaying active tactical alerts and early warnings.",
          tacticalSummary: "Alerts Console",
          actions: [{ type: "NAVIGATE_TAB", payload: { tab: "alerts" } }],
          confidence: 0.95,
        };
      }
      if (text.includes("premises")) {
        return {
          status: "available",
          spokenResponse: "Accessing closed premises and hospital CAD systems.",
          tacticalSummary: "Premises Console",
          actions: [{ type: "NAVIGATE_TAB", payload: { tab: "premises" } }],
          confidence: 0.95,
        };
      }
      if (text.includes("cctv") || text.includes("layer")) {
        return {
          status: "available",
          spokenResponse: "Enabling CCTV cameras and medical facilities layers.",
          tacticalSummary: "Layers Toggled",
          actions: [{ type: "TOGGLE_LAYER", payload: { layer: "cctv", visible: true } }],
          confidence: 0.95,
        };
      }
      if (text.includes("30") || text.includes("surge")) {
        return {
          status: "available",
          spokenResponse: "Simulating crowd surge profile at T+30 minutes, Commander.",
          tacticalSummary: "+30m Surge Simulation",
          actions: [{ type: "SET_HORIZON", payload: { minutes: 30 } }],
          confidence: 0.95,
        };
      }
      if (text.includes("plan") || text.includes("wizard")) {
        return {
          status: "available",
          spokenResponse: "Launching tactical AI response planning wizard.",
          tacticalSummary: "Planning Wizard",
          actions: [{ type: "OPEN_PLANNING_WIZARD" }],
          confidence: 0.95,
        };
      }
      return {
        status: "available",
        spokenResponse: "Command processed.",
        tacticalSummary: "Acknowledged",
        actions: [],
        confidence: 0.8,
      };
    });
  });

  it("returns standing by response when transcript is empty", async () => {
    const result = await VoiceAgentService.processCommand("");
    expect(result.spokenResponse).toContain("Standing by, Commander");
    expect(result.actions).toHaveLength(0);
  });

  it("interprets spatial zone focus commands for Ramkund Sacred Basin", async () => {
    const result = await VoiceAgentService.processCommand("Jarvis, focus on Ramkund Sacred Basin");
    expect(result.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "SELECT_ZONE", payload: { zoneId: "zone-ramkund" } }),
      ])
    );
    expect(result.spokenResponse.length).toBeGreaterThan(5);
  }, 25000);

  it("interprets spatial zone focus commands for Tapovan and Panchavati", async () => {
    const tapovan = await VoiceAgentService.processCommand("Show me Tapovan holding ground");
    expect(tapovan.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "SELECT_ZONE", payload: { zoneId: "zone-tapovan" } }),
      ])
    );

    const panchavati = await VoiceAgentService.processCommand("Navigate to Panchavati sector");
    expect(panchavati.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "SELECT_ZONE", payload: { zoneId: "zone-panchavati" } }),
      ])
    );
  }, 25000);

  it("interprets console navigation commands across operations, resources, alerts, and premises", async () => {
    const resources = await VoiceAgentService.processCommand("Switch to resources and workforce dispatch");
    expect(resources.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "NAVIGATE_TAB", payload: { tab: "resources" } }),
      ])
    );

    const alerts = await VoiceAgentService.processCommand("Show me active alerts and early warnings");
    expect(alerts.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "NAVIGATE_TAB", payload: { tab: "alerts" } }),
      ])
    );

    const premises = await VoiceAgentService.processCommand("Open closed premises and hospital CAD");
    expect(premises.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "NAVIGATE_TAB", payload: { tab: "premises" } }),
      ])
    );
  }, 25000);

  it("interprets map layer toggles for traffic, CCTV, hospitals, and crowd", async () => {
    const layers = await VoiceAgentService.processCommand("Turn on CCTV cameras and hospitals layer");
    expect(layers.actions.length).toBeGreaterThan(0);
    const hasLayerAction = layers.actions.some(
      (a) => a.type === "TOGGLE_LAYER" || a.type === "SET_LAYERS"
    );
    expect(hasLayerAction).toBe(true);
  }, 25000);

  it("interprets forward timeline surge simulations", async () => {
    const horizon30 = await VoiceAgentService.processCommand("Jarvis, simulate crowd surge in 30 minutes");
    expect(horizon30.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "SET_HORIZON", payload: expect.objectContaining({ minutes: 30 }) }),
      ])
    );
  }, 25000);

  it("interprets tactical AI response planning triggers", async () => {
    const plan = await VoiceAgentService.processCommand("Launch tactical AI response plan wizard");
    expect(plan.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "OPEN_PLANNING_WIZARD" }),
      ])
    );
  }, 25000);

  it("interprets telemetry status inquiries with contextual data", async () => {
    const status = await VoiceAgentService.processCommand("Jarvis, what is the status and pressure report on Ramkund?");
    expect(status.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "SELECT_ZONE", payload: { zoneId: "zone-ramkund" } }),
      ])
    );
    expect(status.spokenResponse.length).toBeGreaterThan(10);
  }, 25000);
});
