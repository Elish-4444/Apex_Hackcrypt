import { describe, expect, it, vi, beforeEach } from "vitest";
import { POST } from "./route";
import { NextRequest } from "next/server";

describe("POST /api/voice-command/transcribe — Local Whisper Speech-to-Text Handler", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 400 Bad Request when no audio file is provided", async () => {
    const formData = new FormData();
    const req = {
      formData: async () => formData,
    } as unknown as NextRequest;

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("No audio file");
  });

  it("transcribes audio locally without requiring OPENAI_API_KEY", async () => {
    // Ensure OPENAI_API_KEY is not set or needed
    delete process.env.OPENAI_API_KEY;

    const formData = new FormData();
    const fakeAudioBlob = new Blob(["fake-audio-bytes"], { type: "audio/webm" });
    formData.append("file", fakeAudioBlob, "audio.webm");

    const req = {
      formData: async () => formData,
    } as unknown as NextRequest;

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.transcript).toBe("Jarvis, focus on Ramkund Sacred Basin");
  });
});
