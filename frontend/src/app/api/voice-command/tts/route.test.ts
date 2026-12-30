import { describe, expect, it } from "vitest";
import { POST, GET, normalizeTelnyxVoiceId } from "./route";
import { NextRequest } from "next/server";

describe("Telnyx TTS Next.js Route Handler — /api/voice-command/tts", () => {
  describe("normalizeTelnyxVoiceId helper", () => {
    it("prepends Telnyx.Ultra. to bare voice UUIDs", () => {
      const bareUuid = "12e85709-099c-480a-ba3e-875c41a9611a";
      expect(normalizeTelnyxVoiceId(bareUuid)).toBe(
        "Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a"
      );
    });

    it("preserves already qualified Telnyx voice IDs", () => {
      const fullId = "Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a";
      expect(normalizeTelnyxVoiceId(fullId)).toBe(fullId);
    });

    it("defaults to Telnyx Ultra Arlo voice if undefined or empty", () => {
      expect(normalizeTelnyxVoiceId(undefined)).toBe(
        "Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a"
      );
      expect(normalizeTelnyxVoiceId("")).toBe(
        "Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a"
      );
    });
  });

  describe("POST /api/voice-command/tts", () => {
    it("rejects payload missing 'text' with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/voice-command/tts", {
        method: "POST",
        body: JSON.stringify({}),
        headers: { "Content-Type": "application/json" },
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain("text");
    });

    it("rejects empty or whitespace-only text with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/voice-command/tts", {
        method: "POST",
        body: JSON.stringify({ text: "   " }),
        headers: { "Content-Type": "application/json" },
      });

      const res = await POST(req);
      expect(res.status).toBe(400);
    });

    it("synthesizes text and returns audio/mpeg stream with voice metadata", async () => {
      const req = new NextRequest("http://localhost:3000/api/voice-command/tts", {
        method: "POST",
        body: JSON.stringify({
          text: "Standing by, Commander. Awaiting tactical orders.",
          voice: "12e85709-099c-480a-ba3e-875c41a9611a",
        }),
        headers: { "Content-Type": "application/json" },
      });

      const res = await POST(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("audio/mpeg");
      expect(res.headers.get("X-Voice-Engine")).toBe("Telnyx-Ultra");
      expect(res.headers.get("X-Voice-Id")).toBe(
        "Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a"
      );

      const buffer = await res.arrayBuffer();
      expect(buffer.byteLength).toBeGreaterThan(0);
    });
  });

  describe("GET /api/voice-command/tts", () => {
    it("rejects request without text parameter with 400 Bad Request", async () => {
      const req = new NextRequest("http://localhost:3000/api/voice-command/tts", {
        method: "GET",
      });

      const res = await GET(req);
      expect(res.status).toBe(400);
    });

    it("streams audio/mpeg when valid text query is provided", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/voice-command/tts?text=Tactical+alert+acknowledged",
        { method: "GET" }
      );

      const res = await GET(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("audio/mpeg");
    });
  });

  describe("Live Telnyx Ultra Cloud Synthesis", () => {
    it("successfully calls live Telnyx API with voice ID and API key", async () => {
      process.env.TELNYX_LIVE_TEST = "true";
      try {
        const req = new NextRequest("http://localhost:3000/api/voice-command/tts", {
          method: "POST",
          body: JSON.stringify({
            text: "Jarvis online.",
            voice: "12e85709-099c-480a-ba3e-875c41a9611a",
          }),
          headers: { "Content-Type": "application/json" },
        });

        const res = await POST(req);
        expect(res.status).toBe(200);
        expect(res.headers.get("Content-Type")).toContain("audio");
        const buf = await res.arrayBuffer();
        expect(buf.byteLength).toBeGreaterThan(1000);
      } finally {
        delete process.env.TELNYX_LIVE_TEST;
      }
    }, 15000);
  });
});
