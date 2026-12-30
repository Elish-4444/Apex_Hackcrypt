import { describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { NextRequest } from "next/server";
import { TacticalJarvisAgent } from "@/features/voice-command/agent/tactical-agent";

describe("POST /api/voice-command — Next.js Head Control Agent Route Handler", () => {
  it("rejects requests missing transcript with 400 Bad Request", async () => {
    const req = new NextRequest("http://localhost:3000/api/voice-command", {
      method: "POST",
      body: JSON.stringify({}),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("transcript");
  });

  it("processes voice transcript and returns tactical actions and spoken response", async () => {
    vi.spyOn(TacticalJarvisAgent, "processCommand").mockResolvedValue({
      status: "available",
      spokenResponse: "Focusing on Tapovan and toggling CCTV cameras now, Commander.",
      tacticalSummary: "Tapovan Focused • CCTV Active",
      actions: [
        { type: "SELECT_ZONE", payload: { zoneId: "zone-tapovan" } },
        { type: "TOGGLE_LAYER", payload: { layer: "cctv", visible: true } },
      ],
      confidence: 0.98,
    });

    const req = new NextRequest("http://localhost:3000/api/voice-command", {
      method: "POST",
      body: JSON.stringify({
        transcript: "Jarvis, focus on Tapovan and toggle CCTV cameras",
        currentUiState: { activeNav: "dashboard" },
      }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.spokenResponse).toBeDefined();
    expect(json.actions).toBeInstanceOf(Array);
    expect(json.actions.length).toBeGreaterThan(0);
    expect(json.actions).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "SELECT_ZONE", payload: { zoneId: "zone-tapovan" } }),
      ])
    );
    const hasLayerAction = json.actions.some(
      (a: any) => a.type === "TOGGLE_LAYER" || a.type === "SET_LAYERS"
    );
    expect(hasLayerAction).toBe(true);
  }, 25000);
});
