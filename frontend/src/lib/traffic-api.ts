import type {
  AntiHerdingPlanResponse,
  ApprovalQueueItem,
  AuditTrailResponse,
  IncidentCategory,
  InterventionType,
  SafetyConstraintsConfig,
  Severity,
  SimulationRunResponse,
  TrafficDashboardSnapshot,
  TrafficIncident,
} from "@/features/traffic/types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ||
  "http://localhost:8000/api/v1";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => res.statusText);
    throw new Error(`API ${res.status}: ${detail}`);
  }
  return res.json() as Promise<T>;
}

export const trafficApi = {
  getSnapshot: () => requestJson<TrafficDashboardSnapshot>("/traffic/snapshot"),

  getAntiHerdingRoutes: () =>
    requestJson<AntiHerdingPlanResponse>("/traffic/anti-herding-routes"),

  getAuditTrail: () => requestJson<AuditTrailResponse>("/traffic/audit-trail"),

  getSimulationHistory: () =>
    requestJson<SimulationRunResponse[]>("/traffic/simulations/history"),

  createIncident: (payload: {
    title: string;
    location: string;
    intersectionId?: string;
    corridorId?: string;
    category: IncidentCategory;
    severity: Severity;
    recommendedResponse?: string;
  }) =>
    requestJson<TrafficIncident>("/traffic/incidents", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateIncident: (
    incidentId: string,
    action: "acknowledge" | "mitigate" | "resolve",
    operator = "Duty Traffic Controller",
    note = ""
  ) =>
    requestJson<TrafficIncident>(`/traffic/incidents/${incidentId}/${action}`, {
      method: "POST",
      body: JSON.stringify({ operator, note }),
    }),

  runSimulation: (payload: {
    scenarioName: string;
    interventionType: InterventionType;
    targetIntersectionId?: string;
    targetCorridorId?: string;
    greenDeltaSec?: number;
    demandMultiplier?: number;
    rerouteSplitPct?: number;
    emergencyPriorityEnabled?: boolean;
    greenWaveEnabled?: boolean;
    roadClosed?: boolean;
    weatherFrictionPct?: number;
  }) =>
    requestJson<SimulationRunResponse>("/traffic/simulations/counterfactual", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  decideApproval: (
    approvalId: string,
    decision: "approve" | "reject" | "verify",
    operator = "Chief Traffic Controller",
    note = ""
  ) =>
    requestJson<ApprovalQueueItem>(`/traffic/approvals/${approvalId}/decide`, {
      method: "POST",
      body: JSON.stringify({ decision, operator, note }),
    }),

  getSafetyConstraints: () =>
    requestJson<SafetyConstraintsConfig>("/traffic/settings/safety-constraints"),

  updateSafetyConstraints: (cfg: SafetyConstraintsConfig) =>
    requestJson<SafetyConstraintsConfig>("/traffic/settings/safety-constraints", {
      method: "PUT",
      body: JSON.stringify(cfg),
    }),
};
