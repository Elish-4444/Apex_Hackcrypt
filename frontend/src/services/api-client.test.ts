import { afterEach, describe, expect, it, vi } from "vitest";

describe("API client configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("does not create a live client from a localhost fallback", async () => {
    vi.stubEnv("NEXT_PUBLIC_USE_MOCK_DATA", "false");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_WS_URL", "ws://localhost:8000/ws/v1");

    await expect(import("./api-client")).rejects.toThrow(/BACKEND_API_URL/);
  });
});
