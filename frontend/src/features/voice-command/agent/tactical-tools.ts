import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  ApiZoneTelemetrySchema,
  ApiOperationsSnapshotSchema,
  ApiAlertSchema,
  ApiIncidentSchema,
  ApiResourceSchema,
  ApiDirectiveSchema,
} from "@/contracts/api.types";

const BACKEND_BASE_URL =
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_API_URL ||
  "http://localhost:8000/api/v1";

const BACKEND_TIMEOUT_MS = Number(process.env.BACKEND_REQUEST_TIMEOUT_MS) || 4000;

/**
 * Helper to execute backend HTTP requests with strict timeouts and error handling
 */
async function fetchBackend<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${BACKEND_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new Error(`Backend API Error [${response.status}] for ${endpoint}: ${errorBody}`);
  }

  return response.json();
}

/**
 * Tool: Fetch real-time operational crowd telemetry for a specific zone
 */
export const getZoneTelemetryTool = tool(
  async ({ zoneId }: { zoneId: string }) => {
    try {
      const raw = await fetchBackend(`/operations/zones/${encodeURIComponent(zoneId)}`);
      const data = ApiZoneTelemetrySchema.parse(raw);
      return JSON.stringify({
        id: data.id,
        name: data.name,
        pressureIndex: data.pressureIndex,
        tier: data.tier,
        density: data.density,
        estimatedCrowd: data.estimatedCrowd,
        flowRate: data.flowRate,
        velocity: data.velocity,
        safeCapacity: data.safeCapacity,
        surgeCapacity: data.surgeCapacity,
        timeToBreachMinutes: data.timeToBreachMinutes,
        inferredCause: data.inferredCause,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return JSON.stringify({ error: `Failed to query zone telemetry: ${msg}` });
    }
  },
  {
    name: "get_zone_telemetry",
    description:
      "Fetch real-time crowd telemetry, pressure index, density, and surge capacity status for any monitored operational sector or zone by ID (e.g. 'zone-ramkund', 'zone-tapovan', etc.).",
    schema: z.object({
      zoneId: z.string().describe("The tactical sector ID to inspect (e.g. 'zone-ramkund', 'zone-tapovan', 'zone-panchavati', 'zone-ghat-route-1')"),
    }),
  }
);

/**
 * Tool: Fetch city-wide operations snapshot & weather
 */
export const getOperationsSnapshotTool = tool(
  async () => {
    try {
      const raw = await fetchBackend("/operations/snapshot");
      const data = ApiOperationsSnapshotSchema.parse(raw);
      return JSON.stringify({
        destinationName: data.destinationName,
        weather: data.weather,
        summary: data.summary,
        globalCriticality: data.globalCriticality,
        activeSurgeEvents: data.activeSurgeEvents,
        zonesCount: data.zones?.length || 0,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return JSON.stringify({ error: `Failed to query operations snapshot: ${msg}` });
    }
  },
  {
    name: "get_operations_snapshot",
    description:
      "Fetch the global tactical snapshot of the operational perimeter, including weather conditions, heat index, and network-wide pressure summary.",
    schema: z.object({}),
  }
);

/**
 * Tool: Fetch all active alerts from the database
 */
export const getActiveAlertsTool = tool(
  async () => {
    try {
      const raw = await fetchBackend("/alerts");
      const data = z.array(ApiAlertSchema).parse(raw);
      const activeAlerts = (data || []).map((a) => ({
        id: a.id,
        zoneId: a.zoneId,
        zoneName: a.zoneName,
        title: a.title,
        severity: a.severity,
        status: a.status,
        metricCurrent: a.metricCurrent,
        metricThreshold: a.metricThreshold,
        metricUnit: a.metricUnit,
      }));
      return JSON.stringify({ activeAlerts });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return JSON.stringify({ error: `Failed to query alerts: ${msg}` });
    }
  },
  {
    name: "get_active_alerts",
    description: "Fetch all active early-warning and critical crowd surge alerts across monitored sectors.",
    schema: z.object({}),
  }
);

/**
 * Tool: Fetch active incidents and directives
 */
export const getActiveIncidentsTool = tool(
  async () => {
    try {
      const raw = await fetchBackend("/incidents");
      const data = z.array(ApiIncidentSchema).parse(raw);
      const incidents = (data || []).map((inc) => ({
        id: inc.id,
        title: inc.title,
        severity: inc.severity,
        status: inc.status,
        zoneId: inc.zoneId,
        directivesCount: inc.directives?.length || 0,
        directives: inc.directives?.map((d) => ({
          id: d.id,
          agency: d.agency,
          action: d.action,
          status: d.status,
          milestoneChecked: d.milestoneChecked,
        })),
      }));
      return JSON.stringify({ incidents });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return JSON.stringify({ error: `Failed to query incidents: ${msg}` });
    }
  },
  {
    name: "get_active_incidents",
    description: "Fetch all active multi-agency tactical incidents and their operational action directives.",
    schema: z.object({}),
  }
);

/**
 * Tool: Fetch field resource units
 */
export const getFieldResourcesTool = tool(
  async ({ agency, zoneId }: { agency?: string; zoneId?: string }) => {
    try {
      const raw = await fetchBackend("/resources");
      let data = z.array(ApiResourceSchema).parse(raw);
      if (agency && agency !== "all") {
        data = data.filter((r) => r.agency === agency || r.type === agency);
      }
      if (zoneId) {
        data = data.filter((r) => r.assignedZoneId === zoneId);
      }
      const units = data.map((u) => ({
        id: u.id,
        callsign: u.callsign,
        agency: u.agency,
        type: u.type,
        leadOfficer: u.leadOfficer,
        personnelCount: u.personnelCount,
        status: u.status,
        assignedZoneId: u.assignedZoneId,
        assignedZoneName: u.assignedZoneName,
        radioChannel: u.radioChannel,
      }));
      return JSON.stringify({ units, count: units.length });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return JSON.stringify({ error: `Failed to query resources: ${msg}` });
    }
  },
  {
    name: "get_field_resources",
    description:
      "Query deployed tactical field units (police, traffic, medical, transit) optionally filtered by agency or assigned zone.",
    schema: z.object({
      agency: z.enum(["police", "traffic", "medical", "transit", "all"]).optional().describe("Filter by agency branch"),
      zoneId: z.string().optional().describe("Filter by assigned sector ID (e.g. 'zone-ramkund')"),
    }),
  }
);

/**
 * Tool: Reassign field resource unit to a new zone
 */
export const reassignResourceTool = tool(
  async ({ unitId, newZoneId }: { unitId: string; newZoneId: string }) => {
    try {
      const raw = await fetchBackend(`/resources/${encodeURIComponent(unitId)}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "en_route",
          assignedZoneId: newZoneId,
        }),
      });
      const data = ApiResourceSchema.parse(raw);
      return JSON.stringify({
        success: true,
        message: `Resource ${unitId} reassigned to ${newZoneId}. Unit status updated to en_route.`,
        unit: data,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return JSON.stringify({ error: `Failed to reassign resource: ${msg}` });
    }
  },
  {
    name: "reassign_field_resource",
    description: "Dispatch or reassign an active tactical field unit to a specific zone.",
    schema: z.object({
      unitId: z.string().describe("ID of the resource unit (e.g. 'RES-POL-02', 'RES-MED-01')"),
      newZoneId: z.string().describe("The destination sector ID (e.g. 'zone-ramkund', 'zone-tapovan')"),
    }),
  }
);

/**
 * Tool: Toggle / update directive status
 */
export const toggleDirectiveTool = tool(
  async ({
    incidentId,
    directiveId,
    milestoneChecked,
    status,
  }: {
    incidentId: string;
    directiveId: string;
    milestoneChecked?: boolean;
    status?: string;
  }) => {
    try {
      const raw = await fetchBackend(
        `/incidents/${encodeURIComponent(incidentId)}/directives/${encodeURIComponent(directiveId)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ milestoneChecked, status }),
        }
      );
      const data = ApiDirectiveSchema.parse(raw);
      return JSON.stringify({
        success: true,
        message: `Directive ${directiveId} updated.`,
        directive: data,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return JSON.stringify({ error: `Failed to update directive: ${msg}` });
    }
  },
  {
    name: "update_incident_directive",
    description: "Update the operational execution status or milestone check of a multi-agency tactical directive.",
    schema: z.object({
      incidentId: z.string().describe("ID of the incident (e.g. 'INC-2026-0001')"),
      directiveId: z.string().describe("ID of the directive (e.g. 'DIR-0001-01')"),
      milestoneChecked: z.boolean().optional().describe("Whether the milestone checklist is checked"),
      status: z.enum(["dispatched", "executing", "acknowledged", "completed"]).optional().describe("Execution status"),
    }),
  }
);

/**
 * Tool: Infer root cause of crowd surge in a zone using AI
 */
export const inferZoneCauseTool = tool(
  async ({ zoneId }: { zoneId: string }) => {
    try {
      const data = await fetchBackend(
        `/operations/zones/${encodeURIComponent(zoneId)}/infer-cause`,
        { method: "POST" }
      );
      return JSON.stringify(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return JSON.stringify({ error: `Failed to infer zone cause: ${msg}` });
    }
  },
  {
    name: "infer_zone_cause",
    description: "Analyze crowd ingress vectors, acoustic signals, and transit bottlenecks to diagnose the operational root cause of pressure in a sector.",
    schema: z.object({
      zoneId: z.string().describe("The tactical sector ID to analyze (e.g. 'zone-ramkund')"),
    }),
  }
);

export const ALL_TACTICAL_TOOLS = [
  getZoneTelemetryTool,
  getOperationsSnapshotTool,
  getActiveAlertsTool,
  getActiveIncidentsTool,
  getFieldResourcesTool,
  reassignResourceTool,
  toggleDirectiveTool,
  inferZoneCauseTool,
];
