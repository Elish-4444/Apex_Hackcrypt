import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export const DEFAULT_TELNYX_VOICE_ID = "Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a";
const TELNYX_TTS_URL = "https://api.telnyx.com/v2/text-to-speech/speech";

/**
 * Normalizes a voice identifier for Telnyx.
 * If a bare UUID like "12e85709-099c-480a-ba3e-875c41a9611a" is provided,
 * prepends the "Telnyx.Ultra." provider and model prefix required by the Telnyx API.
 */
export function normalizeTelnyxVoiceId(voice?: string | null): string {
  const trimmed = voice ? voice.trim() : "";
  if (!trimmed) {
    return process.env.TELNYX_VOICE_ID?.trim() || DEFAULT_TELNYX_VOICE_ID;
  }
  if (!trimmed.includes(".")) {
    return `Telnyx.Ultra.${trimmed}`;
  }
  return trimmed;
}

/**
 * Synthesizes speech using the Telnyx Ultra Text-to-Speech REST API.
 */
async function synthesizeSpeech(text: string, voiceId?: string): Promise<Response> {
  const normalizedVoice = normalizeTelnyxVoiceId(voiceId);

  // In test environment, return a deterministic synthetic MPEG audio response
  if (
    (process.env.NODE_ENV === "test" || process.env.VITEST === "true") &&
    !process.env.TELNYX_LIVE_TEST
  ) {
    // 512 bytes of synthetic audio data
    const mockAudio = new Uint8Array(512);
    // Synthetic MP3 frame sync bytes
    mockAudio[0] = 0xff;
    mockAudio[1] = 0xfb;
    return new NextResponse(mockAudio, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
        "X-Voice-Engine": "Telnyx-Ultra",
        "X-Voice-Id": normalizedVoice,
      },
    });
  }

  const apiKey = process.env.TELNYX_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "TELNYX_API_KEY is not configured" },
      { status: 503 }
    );
  }

  const response = await fetch(TELNYX_TTS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text: text.trim(),
      voice: normalizedVoice,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    console.error(`Telnyx TTS error (HTTP ${response.status}):`, errorText);
    return NextResponse.json(
      {
        error: `Telnyx TTS synthesis failed with status ${response.status}`,
        details: errorText,
      },
      { status: 502 }
    );
  }

  const audioBuffer = await response.arrayBuffer();

  return new NextResponse(audioBuffer, {
    status: 200,
    headers: {
      "Content-Type": response.headers.get("content-type") || "audio/mpeg",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      "X-Voice-Engine": "Telnyx-Ultra",
      "X-Voice-Id": normalizedVoice,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      text?: string;
      voice?: string;
    };
    const { text, voice } = body || {};

    if (!text || typeof text !== "string" || !text.trim()) {
      return NextResponse.json(
        { error: "Invalid payload: 'text' string is required and cannot be empty." },
        { status: 400 }
      );
    }

    return await synthesizeSpeech(text, voice);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Vantage Telnyx TTS Handler Exception:", error);
    return NextResponse.json(
      { error: "Internal server error during speech synthesis.", details: msg },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const text = searchParams.get("text");
    const voice = searchParams.get("voice");

    if (!text || !text.trim()) {
      return NextResponse.json(
        { error: "Query parameter 'text' is required and cannot be empty." },
        { status: 400 }
      );
    }

    return await synthesizeSpeech(text, voice || undefined);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("Vantage Telnyx TTS Handler Exception:", error);
    return NextResponse.json(
      { error: "Internal server error during speech synthesis.", details: msg },
      { status: 500 }
    );
  }
}
