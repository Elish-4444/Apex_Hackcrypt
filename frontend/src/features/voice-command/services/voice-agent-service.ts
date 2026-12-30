import type {
  UIStateSnapshot,
  VoiceCommandPayload,
  VoiceCommandResult,
} from "../types/voice-command.types";

/**
 * Dynamically imports TacticalJarvisAgent only in server contexts.
 * Prevents LangChain/OpenAI modules from being bundled into the client.
 */
async function getServerAgent() {
  const { TacticalJarvisAgent } = await import("../agent/tactical-agent");
  return TacticalJarvisAgent;
}

export class VoiceAgentService {
  /**
   * Process a voice transcript via the API route (browser) or TacticalJarvisAgent (server).
   * The LangChain agent requires server-only env vars (OPENAI_API_KEY), so it must
   * never execute in the browser — the client path uses the /api/voice-command route exclusively.
   */
  public static async processCommand(
    transcript: string,
    currentState?: Partial<UIStateSnapshot>
  ): Promise<VoiceCommandResult> {
    const rawText = transcript.trim();
    if (!rawText) {
      return {
        status: "available",
        spokenResponse: "Standing by, Commander. Awaiting your tactical command.",
        tacticalSummary: "Jarvis Operational • Standing by",
        actions: [],
        confidence: 1.0,
      };
    }

    const isBrowser = typeof window !== "undefined";
    const isTestEnv = typeof process !== "undefined" &&
      (process.env.NODE_ENV === "test" || process.env.VITEST === "true");

    // Browser runtime: proxy through the Next.js API route (server-side agent execution)
    if (isBrowser && !isTestEnv) {
      const res = await fetch("/api/voice-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript: rawText,
          currentUiState: currentState,
        } as VoiceCommandPayload),
      });

      if (res.ok) {
        return await res.json();
      }

      // Surface the server error instead of silently falling through to client LangChain
      const errorBody = await res.json().catch(() => null);
      if (errorBody && typeof errorBody.status === "string") {
        return errorBody as VoiceCommandResult;
      }

      return {
        status: "unavailable",
        spokenResponse: "Commander, the tactical relay returned an error. Standing by for retry.",
        tacticalSummary: "API Route Error",
        actions: [],
        confidence: 0,
        problem: {
          code: "api_error",
          message: `Voice command API returned HTTP ${res.status}`,
          retryable: true,
        },
      };
    }

    // Server / API route / test: invoke the LangChain agent directly
    const Agent = await getServerAgent();
    return Agent.processCommand(rawText, currentState);
  }
}
