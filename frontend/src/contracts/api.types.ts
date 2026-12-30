import { z } from "zod";

/**
 * Standardized API Problem Schema matching backend error envelopes
 */
export const apiProblemSchema = z.object({
  code: z.string().default("internal_error"),
  message: z.string(),
  retryable: z.boolean().default(false),
});

export type ApiProblem = z.infer<typeof apiProblemSchema>;

/**
 * Tri-state data container for operational screens
 */
export type DataState<T> =
  | { status: "ready"; data: T }
  | { status: "degraded"; data: T | null; problem: ApiProblem }
  | { status: "error"; problem: ApiProblem };

/**
 * Result envelope for typed API boundaries
 */
export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; problem: ApiProblem };

/**
 * Operational Zone Telemetry Schema
 */
export const apiZoneTelemetrySchema = z.object({
  id: z.string(),
  zoneId: z.string().optional(),
  name: z.string(),
  zoneType: z.string().optional(),
  estimatedCrowd: z.number(),
  density: z.number(),
  flowRate: z.number(),
  velocity: z.number(),
  pressureIndex: z.number().optional(),
  tier: z.enum(["normal", "watch", "warning", "critical"]).optional(),
  timeToBreachMinutes: z.number().nullable().optional(),
  slackCapacity: z.number().optional(),
  safeCapacity: z.number().optional(),
  nominalCapacity: z.number().optional(),
  surgeCapacity: z.number().optional(),
  inferredCause: z.string().optional(),
});

export type ApiZoneTelemetry = z.infer<typeof apiZoneTelemetrySchema>;

/**
 * Operational Snapshot Schema
 */
export const apiOperationsSnapshotSchema = z.object({
  destinationId: z.string().optional(),
  destinationName: z.string().optional(),
  globalCriticality: z.string().optional(),
  meanFlowRate: z.number().optional(),
  activeSurgeEvents: z.number().optional(),
  networkPressureIndex: z.number().optional(),
  summary: z.record(z.string(), z.unknown()).optional(),
  weather: z
    .object({
      temperatureC: z.number(),
      heatIndexC: z.number(),
      apparentTemperatureC: z.number().optional(),
      precipitationMm: z.number().optional(),
      condition: z.string().optional(),
    })
    .optional(),
  zones: z.array(apiZoneTelemetrySchema).default([]),
});

export type ApiOperationsSnapshot = z.infer<typeof apiOperationsSnapshotSchema>;

/**
 * Alert Schema
 */
export const apiAlertSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.enum(["watch", "warning", "critical"]),
  status: z.enum(["open", "acknowledged", "investigating", "resolved", "dismissed"]),
  zone: z.string().optional(),
  zoneId: z.string().optional(),
  zoneName: z.string().optional(),
  locationName: z.string().optional(),
  category: z.string().optional(),
  timestamp: z.string().optional(),
  jurisdiction: z.string().optional(),
  inflowRate: z.number().optional(),
  densityValue: z.number().optional(),
  metricCurrent: z.number().optional(),
  metricThreshold: z.number().optional(),
  metricUnit: z.string().optional(),
  description: z.string().optional(),
});

export type ApiAlert = z.infer<typeof apiAlertSchema>;

/**
 * Directive Schema
 */
export const apiDirectiveSchema = z.object({
  id: z.string(),
  agency: z.string(),
  action: z.string(),
  status: z.string(),
  callsign: z.string().optional(),
  frequency: z.string().optional(),
  leadUnit: z.string().optional(),
  unitCount: z.number().optional(),
  location: z.string().optional(),
  milestoneChecked: z.boolean().default(false),
  timestamp: z.string().optional(),
});

export type ApiDirective = z.infer<typeof apiDirectiveSchema>;

/**
 * Incident Schema
 */
export const apiIncidentSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.string(),
  status: z.string().optional(),
  zone: z.string().optional(),
  zoneId: z.string().optional(),
  crowdCount: z.number().optional(),
  peakDensity: z.number().optional(),
  selectedStrategy: z.string().optional(),
  directives: z.array(apiDirectiveSchema).default([]),
  timestamp: z.string().optional(),
});

export type ApiIncident = z.infer<typeof apiIncidentSchema>;

/**
 * Resource Schema
 */
export const apiResourceSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  agency: z.string(),
  type: z.string().optional(),
  status: z.string(),
  assignedZone: z.string().optional(),
  assignedZoneId: z.string().optional(),
  assignedZoneName: z.string().optional(),
  callsign: z.string().optional(),
  leadOfficer: z.string().optional(),
  personnelCount: z.number().optional(),
  radioChannel: z.string().optional(),
  signalReadiness: z.number().optional(),
  specialEquipment: z.array(z.string()).optional(),
  equipment: z.array(z.string()).optional(),
  lastCheckIn: z.string().optional(),
  location: z.unknown().optional(),
});

export type ApiResource = z.infer<typeof apiResourceSchema>;

/**
 * User and Auth Schemas
 */
export const apiUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
  department: z.string().optional(),
  badgeNumber: z.string().optional(),
  organizationId: z.string().optional(),
  allowedDomains: z.array(z.string()).default([]),
  activeDomain: z.string().default("government"),
});

export type ApiUser = z.infer<typeof apiUserSchema>;

export const apiAuthResponseSchema = z.object({
  accessToken: z.string(),
  tokenType: z.string().default("bearer"),
  user: apiUserSchema,
});

export type ApiAuthResponse = z.infer<typeof apiAuthResponseSchema>;

/**
 * Planning Engine Schemas
 */
export const apiStrategicOptionSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  riskScore: z.number(),
  containmentEtaMinutes: z.number(),
  resourceCommitmentPercentage: z.number(),
  interventions: z.array(z.string()),
  reversibility: z.string(),
  tradeoffs: z.array(z.string()),
});

export type ApiStrategicOption = z.infer<typeof apiStrategicOptionSchema>;

export const apiPlanningSessionSchema = z.object({
  sessionId: z.string(),
  incidentId: z.string(),
  zoneId: z.string(),
  problemStatement: z.string(),
  status: z.string(),
  recommendedOptions: z.array(apiStrategicOptionSchema),
  selectedOptionId: z.string().nullable().optional(),
  authorizedAt: z.string().nullable().optional(),
  authorizedBy: z.string().nullable().optional(),
});

export type ApiPlanningSession = z.infer<typeof apiPlanningSessionSchema>;

export const apiPlanningTurnSchema = z.object({
  type: z.literal("chat_response").optional(),
  author: z.string(),
  timestamp: z.string(),
  text: z.string().nullable(),
  aiStatus: z.enum(["available", "unavailable"]),
  confidenceScore: z.number().nullable().optional(),
  recommendedStrategy: z.string().nullable().optional(),
  computedFacts: z.array(z.string()).default([]),
});

export type ApiPlanningTurn = z.infer<typeof apiPlanningTurnSchema>;

export const ApiProblemSchema = apiProblemSchema;
export const ApiZoneTelemetrySchema = apiZoneTelemetrySchema;
export const ApiOperationsSnapshotSchema = apiOperationsSnapshotSchema;
export const ApiAlertSchema = apiAlertSchema;
export const ApiIncidentSchema = apiIncidentSchema;
export const ApiDirectiveSchema = apiDirectiveSchema;
export const ApiResourceSchema = apiResourceSchema;
export const ApiUserSchema = apiUserSchema;
export const ApiAuthResponseSchema = apiAuthResponseSchema;
export const ApiStrategicOptionSchema = apiStrategicOptionSchema;
export const ApiPlanningSessionSchema = apiPlanningSessionSchema;
export const ApiPlanningTurnSchema = apiPlanningTurnSchema;

