import { afterEach, describe, expect, it, vi } from "vitest";

describe("client environment", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("rejects a missing backend URL in live mode", async () => {
    vi.stubEnv("NEXT_PUBLIC_USE_MOCK_DATA", "false");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_WS_URL", "ws://localhost:8000/ws/v1");

    await expect(import("./env")).rejects.toThrow(/BACKEND_API_URL/);
  });

  it("allows backend URLs to be omitted in explicit mock mode", async () => {
    vi.stubEnv("NEXT_PUBLIC_USE_MOCK_DATA", "true");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_BACKEND_WS_URL", "");

    const { clientEnv } = await import("./env");

    expect(clientEnv.NEXT_PUBLIC_USE_MOCK_DATA).toBe(true);
  });
});
