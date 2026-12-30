import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  WhisperSttService,
  whisperSttService,
  float32ToWav,
  wavToFloat32,
} from "./whisper-stt-service";

describe("WhisperSttService — Local In-Browser & Edge Inference", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("exports a singleton instance", () => {
    expect(whisperSttService).toBeInstanceOf(WhisperSttService);
    expect(WhisperSttService.getInstance()).toBe(whisperSttService);
  });

  it("initializes successfully in test environment", async () => {
    const ready = await whisperSttService.initialize();
    expect(ready).toBe(true);
    expect(whisperSttService.isEngineReady).toBe(true);
  });

  it("transcribes audio input locally without API keys", async () => {
    const fakeAudioBlob = new Blob(["fake-pcm-bytes"], { type: "audio/webm" });
    const result = await whisperSttService.transcribe(fakeAudioBlob);
    expect(result).toBe("Jarvis, focus on Ramkund Sacred Basin");
  });

  it("returns empty string when audio blob is empty", async () => {
    const emptyBlob = new Blob([], { type: "audio/webm" });
    const result = await whisperSttService.transcribe(emptyBlob);
    expect(result).toBe("");
  });

  describe("WAV encoding and decoding utilities", () => {
    it("encodes Float32Array to 16kHz WAV and decodes back accurately", () => {
      const sampleCount = 1600; // 0.1s at 16kHz
      const originalSamples = new Float32Array(sampleCount);

      // Generate a simple test waveform
      for (let i = 0; i < sampleCount; i++) {
        originalSamples[i] = Math.sin((2 * Math.PI * 440 * i) / 16000);
      }

      const wavBuffer = float32ToWav(originalSamples, 16000);
      expect(wavBuffer.byteLength).toBe(44 + sampleCount * 2);

      const decodedSamples = wavToFloat32(wavBuffer);
      expect(decodedSamples.length).toBe(sampleCount);

      // Check fidelity (within 16-bit quantization resolution)
      for (let i = 0; i < 50; i++) {
        expect(decodedSamples[i]).toBeCloseTo(originalSamples[i], 2);
      }
    });

    it("handles empty arrays gracefully", () => {
      const emptySamples = new Float32Array(0);
      const wav = float32ToWav(emptySamples, 16000);
      const decoded = wavToFloat32(wav);
      expect(decoded.length).toBe(0);
    });
  });

  describe("transcribeViaNextApi — Next.js API Route Delegation", () => {
    it("sends WAV payload to /api/voice-command/transcribe and returns transcript", async () => {
      const mockFetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ transcript: "Jarvis, switch to alerts console" }),
      });
      global.fetch = mockFetch;

      const fakePcm = new Float32Array([0.1, -0.2, 0.3]);
      const transcript = await whisperSttService.transcribeViaNextApi(fakePcm);

      expect(mockFetch).toHaveBeenCalledWith(
        "/api/voice-command/transcribe",
        expect.objectContaining({
          method: "POST",
          body: expect.any(FormData),
        })
      );
      expect(transcript).toBe("Jarvis, switch to alerts console");
    });

    it("returns empty string when audio blob or buffer is empty", async () => {
      const emptyBlob = new Blob([], { type: "audio/webm" });
      const transcript = await whisperSttService.transcribeViaNextApi(emptyBlob);
      expect(transcript).toBe("");
    });
  });
});
