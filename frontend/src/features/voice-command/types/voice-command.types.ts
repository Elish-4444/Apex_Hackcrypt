import { z } from "zod";
import type { DispatchNavItem, DispatchLayerKey } from "@/features/command-center/components/dispatch/dispatch.types";
import { ApiProblemSchema, type ApiProblem } from "@/contracts/api.types";

export type { ApiProblem };

export type VoiceHudStatus = "idle" | "listening" | "analyzing" | "executing" | "speaking" | "error";

export const UIActionTypeSchema = z.enum([
  "NAVIGATE_TAB",
  "SELECT_ZONE",
  "TOGGLE_LAYER",
  "SET_LAYERS",
  "SET_HORIZON",
  "SET_SEARCH",
  "TOGGLE_TIMELINE",
  "TOGGLE_BRIEFING",
  "OPEN_PLANNING_WIZARD",
  "OPEN_AUTH_PORTAL",
  "SWITCH_DOMAIN",
  "RESET_VIEW",
]);

export type UIActionType = z.infer<typeof UIActionTypeSchema>;

export const UIActionSchema = z.object({
  type: UIActionTypeSchema,
  payload: z.any().optional(),
  label: z.string().optional(),
});

export type UIAction = z.infer<typeof UIActionSchema>;

export interface UIStateSnapshot {
  activeNav: DispatchNavItem;
  selectedRegionId: string | null;
  layers: Record<DispatchLayerKey, boolean>;
  selectedHorizon: number;
  isTimelineOpen?: boolean;
  isBriefingOpen?: boolean;
  responsePlanOpen?: boolean;
  domain?: "government" | "private";
}

export interface VoiceCommandPayload {
  transcript: string;
  currentUiState?: Partial<UIStateSnapshot>;
}

export const TelemetryContextSchema = z.object({
  zoneId: z.string().nullable().optional(),
  zoneName: z.string().nullable().optional(),
  pressureIndex: z.number().nullable().optional(),
  density: z.number().nullable().optional(),
  headcount: z.number().nullable().optional(),
  heatIndex: z.number().nullable().optional(),
  estimatedCrowd: z.number().nullable().optional(),
});

export const VoiceAgentAvailableSchema = z.object({
  status: z.literal("available").default("available"),
  spokenResponse: z.string(),
  tacticalSummary: z.string(),
  actions: z.array(UIActionSchema).default([]),
  confidence: z.number().default(0.95),
  telemetryContext: TelemetryContextSchema.nullable().optional(),
  problem: ApiProblemSchema.optional(),
});

export const VoiceAgentDegradedSchema = z.object({
  status: z.enum(["unavailable", "invalid_output"]),
  spokenResponse: z.string(),
  tacticalSummary: z.string(),
  actions: z.array(UIActionSchema).default([]),
  confidence: z.number().default(0),
  telemetryContext: TelemetryContextSchema.nullable().optional(),
  problem: ApiProblemSchema.optional(),
});

export const VoiceAgentResultSchema = z.discriminatedUnion("status", [
  VoiceAgentAvailableSchema,
  VoiceAgentDegradedSchema,
]);

export type VoiceAgentResult = z.infer<typeof VoiceAgentResultSchema>;
export type VoiceCommandResult = VoiceAgentResult;
