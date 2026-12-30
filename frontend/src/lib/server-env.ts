import { z } from "zod";

export const serverEnvSchema = z.object({
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_BASE_URL: z.string().url().optional(),
  OPENAI_CHAT_MODEL: z.string().min(1).default("gpt-4o"),
  OPENAI_TRANSCRIPTION_MODEL: z.string().min(1).default("whisper-1"),
  OPENAI_TRANSCRIPTION_LANGUAGE: z.string().min(2).default("en"),
  OPENAI_TRANSCRIPTION_URL: z
    .string()
    .url()
    .default("https://api.openai.com/v1/audio/transcriptions"),
  BACKEND_API_URL: z.string().url(),
  BACKEND_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(4000),
  TELNYX_API_KEY: z.string().min(1).optional(),
  TELNYX_VOICE_ID: z
    .string()
    .min(1)
    .default("Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

type ServerEnvironmentSource = Record<string, string | undefined>;

export function getServerEnv(
  source: ServerEnvironmentSource = process.env,
): ServerEnv {
  return serverEnvSchema.parse({
    OPENAI_API_KEY: source.OPENAI_API_KEY,
    OPENAI_BASE_URL: source.OPENAI_BASE_URL ?? source.OPENAI_API_BASE,
    OPENAI_CHAT_MODEL:
      source.OPENAI_CHAT_MODEL ?? source.OPENAI_SEMANTIC_MODEL,
    OPENAI_TRANSCRIPTION_MODEL: source.OPENAI_TRANSCRIPTION_MODEL,
    OPENAI_TRANSCRIPTION_LANGUAGE: source.OPENAI_TRANSCRIPTION_LANGUAGE,
    OPENAI_TRANSCRIPTION_URL: source.OPENAI_TRANSCRIPTION_URL,
    BACKEND_API_URL:
      source.BACKEND_API_URL ?? source.NEXT_PUBLIC_BACKEND_API_URL,
    BACKEND_REQUEST_TIMEOUT_MS: source.BACKEND_REQUEST_TIMEOUT_MS,
    TELNYX_API_KEY: source.TELNYX_API_KEY,
    TELNYX_VOICE_ID: source.TELNYX_VOICE_ID,
  });
}
