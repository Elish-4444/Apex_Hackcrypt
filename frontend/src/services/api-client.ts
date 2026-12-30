/**
 * Vantage Tactical Command API Client
 * Connects the live frontend data adapter to the configured FastAPI backend.
 */
import { clientEnv } from "@/lib/env";
import {
  type ApiAlert,
  type ApiAuthResponse,
  type ApiDirective,
  type ApiIncident,
  type ApiOperationsSnapshot,
  type ApiProblem,
  apiProblemSchema,
  type ApiResource,
  type ApiUser,
  type ApiZoneTelemetry,
} from "@/contracts/api.types";
import type {
  SimulationHorizon,
  VantageGeographicModel,
} from "@/contracts/vantage-entities.types";

const BACKEND_BASE_URL = clientEnv.NEXT_PUBLIC_BACKEND_API_URL;
const BACKEND_WS_URL = clientEnv.NEXT_PUBLIC_BACKEND_WS_URL;

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${BACKEND_BASE_URL}${endpoint}`;
  const token = typeof window !== "undefined" ? localStorage.getItem("vantage_token") : null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let problem: ApiProblem;
    try {
      const errJson = await response.json();
      problem = apiProblemSchema.parse(errJson);
    } catch {
      const errorBody = await response.text().catch(() => "");
      problem = {
        code: `http_${response.status}`,
        message: errorBody || response.statusText || "Request failed",
        retryable: response.status >= 500,
      };
    }
    const error = new Error(problem.message);
    Object.assign(error, { problem });
    throw error;
  }

  return response.json();
}

export const vantageApiClient = {
  baseUrl: BACKEND_BASE_URL,
  wsUrl: BACKEND_WS_URL,

  auth: {
    login: (email: string, password: string): Promise<ApiAuthResponse & { authMethod?: string; isMock?: boolean; distinctionNote?: string }> =>
      request<ApiAuthResponse & { authMethod?: string; isMock?: boolean; distinctionNote?: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    quickMockLogin: (persona: "government" | "private" = "government", badgeOrReg?: string) =>
      request<ApiAuthResponse & { authMethod: string; isMock: boolean; distinctionNote: string }>("/auth/quick-mock-login", {
        method: "POST",
        body: JSON.stringify({ persona, badgeOrReg }),
      }),
    signup: (data: Record<string, unknown>): Promise<ApiAuthResponse & { authMethod?: string; isMock?: boolean; distinctionNote?: string }> =>
      request<ApiAuthResponse & { authMethod?: string; isMock?: boolean; distinctionNote?: string }>("/auth/signup", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    getMe: (): Promise<ApiUser> => request<ApiUser>("/auth/me"),
    switchDomain: (domain: string): Promise<ApiUser> =>
      request<ApiUser>("/auth/switch-domain", {
        method: "POST",
        body: JSON.stringify({ domain }),
      }),
    updateRole: (clearanceLevel: string) =>
      request<any>("/auth/role", {
        method: "POST",
        body: JSON.stringify({ clearanceLevel }),
      }),
    logout: () =>
      request<{ success: boolean; message: string; authMethod: string }>("/auth/logout", {
        method: "POST",
      }),
    quickMockLogout: () =>
      request<{ success: boolean; message: string; authMethod: string }>("/auth/quick-mock-logout", {
        method: "POST",
      }),
  },

  operations: {
    getSnapshot: (): Promise<ApiOperationsSnapshot> =>
      request<ApiOperationsSnapshot>("/operations/snapshot"),
    getZones: (): Promise<ApiZoneTelemetry[]> =>
      request<ApiZoneTelemetry[]>("/operations/zones"),
    getTimelineHorizons: (includeGeo: boolean = false): Promise<SimulationHorizon[]> =>
      request<SimulationHorizon[]>(`/operations/timeline-horizons?include_geo=${includeGeo}`),
    getGeographicModel: (horizon: number = 0): Promise<VantageGeographicModel> =>
      request<VantageGeographicModel>(`/operations/geographic-model?horizon=${horizon}`),
    getIntelligence: <T = any>(): Promise<T> =>
      request<T>("/operations/intelligence"),
    inferCause: <T = any>(zoneId: string): Promise<T> =>
      request<T>(`/operations/zones/${zoneId}/infer-cause`, { method: "POST" }),
  },

  knowledgeGraph: {
    getSummary: <T = any>(): Promise<T> =>
      request<T>("/knowledge-graph/summary"),
    getNode: <T = any>(id: string): Promise<T> =>
      request<T>(`/knowledge-graph/nodes/${id}`),
    trace: <T = any>(id: string): Promise<T> =>
      request<T>(`/knowledge-graph/trace/${id}`),
    getMitigations: <T = any>(zoneId: string): Promise<T> =>
      request<T>(`/knowledge-graph/mitigations/${zoneId}`),
  },

  alerts: {
    getAll: (): Promise<ApiAlert[]> => request<ApiAlert[]>("/alerts"),
    getById: (id: string): Promise<ApiAlert> => request<ApiAlert>(`/alerts/${id}`),
    getDiagnostics: <T = any>(id: string): Promise<T> => request<T>(`/alerts/${id}/diagnostics`),
    updateStatus: (id: string, status: string): Promise<ApiAlert> =>
      request<ApiAlert>(`/alerts/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
  },

  incidents: {
    getAll: (): Promise<ApiIncident[]> => request<ApiIncident[]>("/incidents"),
    getById: (id: string): Promise<ApiIncident> =>
      request<ApiIncident>(`/incidents/${id}`),
    create: (data: Record<string, unknown>): Promise<ApiIncident> =>
      request<ApiIncident>("/incidents", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    toggleDirective: (
      incidentId: string,
      directiveId: string,
      payload: { milestoneChecked?: boolean; status?: string }
    ): Promise<ApiDirective> =>
      request<ApiDirective>(`/incidents/${incidentId}/directives/${directiveId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
  },

  resources: {
    getAll: (): Promise<ApiResource[]> => request<ApiResource[]>("/resources"),
    getById: (id: string): Promise<ApiResource> =>
      request<ApiResource>(`/resources/${id}`),
    updateStatus: (
      id: string,
      payload: { status?: string; assignedZoneId?: string }
    ): Promise<ApiResource> =>
      request<ApiResource>(`/resources/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
  },

  premises: {
    getAll: <T = any>(): Promise<T[]> => request<T[]>("/premises"),
    getById: <T = any>(id: string): Promise<T> => request<T>(`/premises/${id}`),
    getFloorPlan: <T = any>(siteId: string, floorId: string): Promise<T> =>
      request<T>(`/premises/${siteId}/floors/${floorId}`),
    vectorizeFloorPlan: <T = any>(siteId: string, buildingId: string, metadata: any): Promise<T> =>
      request<T>(`/premises/${siteId}/buildings/${buildingId}/floors/vectorize`, {
        method: "POST",
        body: JSON.stringify(metadata),
      }),
    saveFloorLayout: <T = any>(siteId: string, buildingId: string, floorId: string, layout: any): Promise<T> =>
      request<T>(`/premises/${siteId}/buildings/${buildingId}/floors/${floorId}/layout`, {
        method: "PUT",
        body: JSON.stringify(layout),
      }),
  },

  planning: {
    createSession: <T = any>(incidentId: string, zoneId?: string, problemStatement?: string): Promise<T> =>
      request<T>("/planning/sessions", {
        method: "POST",
        body: JSON.stringify({ incidentId, zoneId, problemStatement }),
      }),
    getSession: <T = any>(sessionId: string): Promise<T> =>
      request<T>(`/planning/sessions/${sessionId}`),
    authorize: <T = any>(
      sessionId: string,
      payload: { selectedOptionId: string; operatorBadgeId: string; digitalSignature: string }
    ): Promise<T> =>
      request<T>(`/planning/sessions/${sessionId}/authorize`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    createWebSocket: (sessionId: string): WebSocket | null => {
      if (typeof window === "undefined" || process.env.NODE_ENV === "test") {
        return null;
      }
      try {
        const url = `${BACKEND_WS_URL}/planning/${sessionId}`;
        return new WebSocket(url);
      } catch {
        return null;
      }
    },
  },

  reports: {
    getAll: <T = any>(): Promise<T[]> => request<T[]>("/reports"),
    getById: <T = any>(id: string): Promise<T> => request<T>(`/reports/${id}`),
  },

  history: {
    getAll: <T = any>(): Promise<T[]> => request<T[]>("/history"),
  },

  settings: {
    get: <T = any>(): Promise<T> => request<T>("/settings"),
    updateThresholds: <T = any>(thresholds: {
      criticalDensityThreshold: number;
      dwellTimeMinutes: number;
      soundDecibelLimit: number;
    }): Promise<T> =>
      request<T>("/settings/thresholds", {
        method: "PUT",
        body: JSON.stringify(thresholds),
      }),
    getAuditLogs: <T = any>(): Promise<T[]> => request<T[]>("/settings/audit-logs"),
    createAuditLog: <T = any>(entry: { action: string; resource: string; clearanceRequired?: string }): Promise<T> =>
      request<T>("/settings/audit-logs", {
        method: "POST",
        body: JSON.stringify(entry),
      }),
  },

  routing: {
    planTrip: (req: {
      origin_lat: number;
      origin_lon: number;
      dest_lat: number;
      dest_lon: number;
      modes?: string;
    }) =>
      request<any>("/routing/plan", {
        method: "POST",
        body: JSON.stringify(req),
      }),
    checkHealth: () => request<any>("/routing/health"),
  },

  ingestion: {
    getAccommodationSummary: () => request<any>("/ingestion/accommodation/summary"),
    getSources: () => request<any>("/ingestion/sources"),
    triggerRun: (payload?: any) =>
      request<any>("/ingestion/runs", {
        method: "POST",
        body: JSON.stringify(payload || { source_type: "all" }),
      }),
  },

  simulations: {
    run: <T = any>(payload: {
      scenarioName: string;
      zoneId?: string;
      crowdDelta?: number;
      crowdMultiplier?: number;
      targetZoneCrowd?: number;
      antiHerdingActive?: boolean;
      inflowMultiplier?: number;
      outflowMultiplier?: number;
      trafficCongestionPercent?: number;
      transitCapacityMultiplier?: number;
      heatIndexDeltaC?: number;
      precipitationMm?: number;
      accommodationDemandBeds?: number;
      accommodationCapacityBeds?: number;
      availableResourcePercent?: number;
      horizonMinutes?: number;
    }): Promise<T> =>
      request<T>("/simulations/run", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    optimizeAntiHerding: <T = any>(payload: {
      sourceZoneId?: string;
      targetSectorId?: string;
      simulatedCrowd?: number;
    }): Promise<T> =>
      request<T>("/simulations/anti-herding/optimize", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    contextPredict: <T = any>(payload: {
      query: string;
      zoneId?: string;
      overrideCrowd?: number;
      overrideCongestion?: number;
      overrideEventType?: string;
      overrideEventIntensity?: number;
    }): Promise<T> =>
      request<T>("/simulations/context-predict", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },
};
