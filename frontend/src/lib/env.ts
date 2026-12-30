import { z } from "zod";

const optionalUrl = z.union([z.string().url(), z.literal("")]);

export const clientEnvSchema = z
  .object({
    NEXT_PUBLIC_USE_MOCK_DATA: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    NEXT_PUBLIC_BACKEND_API_URL: optionalUrl.default(""),
    NEXT_PUBLIC_BACKEND_WS_URL: optionalUrl.default(""),
    NEXT_PUBLIC_MAP_STYLE_URL: optionalUrl.default(""),
  })
  .superRefine((value, context) => {
    if (value.NEXT_PUBLIC_USE_MOCK_DATA) return;

    if (!value.NEXT_PUBLIC_BACKEND_API_URL) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_BACKEND_API_URL"],
        message: "NEXT_PUBLIC_BACKEND_API_URL is required in live mode",
      });
    }
    if (!value.NEXT_PUBLIC_BACKEND_WS_URL) {
      context.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_BACKEND_WS_URL"],
        message: "NEXT_PUBLIC_BACKEND_WS_URL is required in live mode",
      });
    }
  });

export type ClientEnv = z.infer<typeof clientEnvSchema>;

export function parseClientEnv(source: Record<string, string | undefined>): ClientEnv {
  return clientEnvSchema.parse(source);
}

export const clientEnv = parseClientEnv({
  NEXT_PUBLIC_USE_MOCK_DATA: process.env.NEXT_PUBLIC_USE_MOCK_DATA,
  NEXT_PUBLIC_BACKEND_API_URL:
    process.env.NEXT_PUBLIC_BACKEND_API_URL === undefined
      ? "http://localhost:8000/api/v1"
      : process.env.NEXT_PUBLIC_BACKEND_API_URL,
  NEXT_PUBLIC_BACKEND_WS_URL:
    process.env.NEXT_PUBLIC_BACKEND_WS_URL === undefined
      ? "ws://localhost:8000/ws/v1"
      : process.env.NEXT_PUBLIC_BACKEND_WS_URL,
  NEXT_PUBLIC_MAP_STYLE_URL: process.env.NEXT_PUBLIC_MAP_STYLE_URL,
});
