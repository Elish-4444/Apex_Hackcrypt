import { NextRequest, NextResponse } from "next/server";
import { TacticalJarvisAgent } from "@/features/voice-command/agent/tactical-agent";
import {
  type VoiceCommandPayload,
  VoiceAgentResultSchema,
} from "@/features/voice-command/types/voice-command.types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as VoiceCommandPayload;
    const { transcript, currentUiState } = body || {};

    if (typeof transcript !== "string") {
      return NextResponse.json(
        { error: "Invalid payload: 'transcript' string is required." },
        { status: 400 }
      );
    }

    const rawResult = await TacticalJarvisAgent.processCommand(transcript, currentUiState);
    const parsed = VoiceAgentResultSchema.safeParse(rawResult);

    if (!parsed.success) {
      return NextResponse.json(
        {
          status: "invalid_output",
          spokenResponse: "Tactical command could not be validated against the agent schema.",
          tacticalSummary: "Agent Output Schema Mismatch",
          actions: [],
          confidence: 0,
          problem: {
            code: "invalid_output",
            message: "Result failed schema validation.",
            retryable: true,
          },
        },
        { status: 502 }
      );
    }

    const result = parsed.data;

    if (result.status === "invalid_output") {
      return NextResponse.json(result, { status: 502 });
    }

    if (result.status === "unavailable") {
      return NextResponse.json(result, { status: 503 });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Vantage Voice Command Agent Error:", error);
    return NextResponse.json(
      {
        status: "unavailable",
        spokenResponse: "Pardon me, Commander. I encountered a communication fault processing that request. Standing by.",
        tacticalSummary: "Jarvis Fault: Agent Execution Error",
        actions: [],
        confidence: 0,
        problem: {
          code: "internal_error",
          message: msg,
          retryable: true,
        },
      },
      { status: 500 }
    );
  }
}
