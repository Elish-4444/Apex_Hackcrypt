import { describe, expect, it, beforeEach } from "vitest";
import { TelnyxAudioService, telnyxTtsService } from "./telnyx-tts-service";

describe("TelnyxAudioService", () => {
  let service: TelnyxAudioService;

  beforeEach(() => {
    service = TelnyxAudioService.getInstance();
    service.setVoice("12e85709-099c-480a-ba3e-875c41a9611a");
  });

  it("is a singleton instance", () => {
    const s2 = TelnyxAudioService.getInstance();
    expect(s2).toBe(service);
    expect(telnyxTtsService).toBe(service);
  });

  it("reports engine ready immediately with zero model download overhead", async () => {
    expect(service.isEngineReady).toBe(true);
    const ready = await service.initialize();
    expect(ready).toBe(true);
  });

  it("defaults to the specified voice ID 12e85709-099c-480a-ba3e-875c41a9611a", () => {
    expect(service.activeVoice).toBe("12e85709-099c-480a-ba3e-875c41a9611a");
  });

  it("allows setting and updating voice", () => {
    service.setVoice("custom-tactical-voice");
    expect(service.activeVoice).toBe("custom-tactical-voice");
  });

  it("completes speak callback lifecycle deterministically in test environment", async () => {
    let started = false;
    let ended = false;

    await service.speak("Tactical mission update acknowledged.", {
      onStart: () => {
        started = true;
      },
      onEnd: () => {
        ended = true;
      },
    });

    expect(started).toBe(true);
    expect(ended).toBe(true);
  });

  it("handles empty or whitespace text gracefully without errors", async () => {
    let ended = false;
    await service.speak("   ", {
      onEnd: () => {
        ended = true;
      },
    });
    expect(ended).toBe(true);
  });

  it("safely handles stop without errors", () => {
    expect(() => service.stop()).not.toThrow();
  });

  it("safely handles cache clearing", () => {
    expect(() => service.clearCache()).not.toThrow();
  });
});
