import { describe, expect, it } from "vitest";

import { getServerEnv } from "./server-env";

describe("server environment", () => {
  it("keeps existing transcription configuration server-only", () => {
    const configured = getServerEnv({
      OPENAI_API_KEY: "secret",
      OPENAI_BASE_URL: "http://172.20.10.2:2048/v1",
      OPENAI_CHAT_MODEL: "gpt-test",
      OPENAI_TRANSCRIPTION_MODEL: "speech-test",
      OPENAI_TRANSCRIPTION_LANGUAGE: "hi",
      OPENAI_TRANSCRIPTION_URL: "https://speech.example/transcriptions",
      BACKEND_API_URL: "http://backend.internal/api/v1",
      BACKEND_REQUEST_TIMEOUT_MS: "2500",
      TELNYX_API_KEY: "test-telnyx-key-placeholder",
      TELNYX_VOICE_ID: "Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a",
    });

    expect(configured).toMatchObject({
      OPENAI_API_KEY: "secret",
      OPENAI_BASE_URL: "http://172.20.10.2:2048/v1",
      OPENAI_CHAT_MODEL: "gpt-test",
      OPENAI_TRANSCRIPTION_MODEL: "speech-test",
      OPENAI_TRANSCRIPTION_LANGUAGE: "hi",
      OPENAI_TRANSCRIPTION_URL: "https://speech.example/transcriptions",
      BACKEND_API_URL: "http://backend.internal/api/v1",
      BACKEND_REQUEST_TIMEOUT_MS: 2500,
      TELNYX_API_KEY: "test-telnyx-key-placeholder",
      TELNYX_VOICE_ID: "Telnyx.Ultra.12e85709-099c-480a-ba3e-875c41a9611a",
    });
  });
});
