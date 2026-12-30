/**
 * Contracts for Police Crowd Safety incident response and premises flow.
 * Adheres strictly to updated_design.md and userflow.md specifications.
 */

export type PoliceUrgency = "act_now" | "watch" | "info";
export type PoliceCrowdLevel = "busy" | "crowded" | "very_crowded";
export type PoliceIncidentStatus = "active" | "in_response" | "closed";
export type PoliceRouteVerification = "open" | "blocked" | "needs_checking";

export interface PoliceEvidenceItem {
  id: string;
  sourceType: "camera" | "gate_count" | "officer_report";
  sourceName: string;
  finding: string;
  status: "working" | "not_working" | "not_received";
  lastObservedTime: string;
  cameraStreamUrl?: string;
  inflowCountPerMin?: number;
  outflowCountPerMin?: number;
  reportNote?: string;
}

export interface PolicePlanAction {
  id: string;
  stepNumber: number;
  instruction: string;
  targetPlace: string;
  assignedTeam: string;
  isCheckedOnGround: boolean;
  routeStatus?: PoliceRouteVerification;
  routeCheckedBy?: string;
}

export interface PoliceSuggestedPlan {
  planId: string;
  incidentId: string;
  version: number;
  status: "draft" | "reviewed" | "sent";
  actions: PolicePlanAction[];
  lastSavedAt: string;
}

export interface PoliceOrderRecord {
  orderId: string;
  incidentId: string;
  planVersion: number;
  recipientTeams: string[];
  message: string;
  sentAt: string;
  sentBy: string;
  checkedPlaceAndRoute: boolean;
  deliveryStatus: "sent" | "received" | "in_progress" | "completed";
}

export interface PoliceTimelineEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  deliveryState?: string;
  note?: string;
}

export interface PoliceClosureRecord {
  incidentId: string;
  outcome: "crowd_cleared" | "handed_over" | "false_alert" | "other";
  shortNote: string;
  closedAt: string;
  closedBy: string;
  reportReference: string;
}

export interface PoliceIncident {
  id: string;
  placeName: string;
  zoneId: string;
  urgency: PoliceUrgency;
  updatedTime: string;
  shortReason: string;
  crowdLevel: PoliceCrowdLevel;
  movementTrend: string;
  timeEstimateMinutes: number | null;
  whyThisAlert: string;
  status: PoliceIncidentStatus;
  isIndoor?: boolean;
  siteId?: string;
  buildingId?: string;
  floorId?: string;
  evidences: PoliceEvidenceItem[];
  plan: PoliceSuggestedPlan;
  orders: PoliceOrderRecord[];
  timeline: PoliceTimelineEntry[];
  closure?: PoliceClosureRecord;
}

export interface PoliceCorrectionReport {
  incidentId: string;
  wrongType: "Wrong place" | "Crowd level is wrong" | "Route is wrong" | "Other";
  description: string;
  observedTime: string;
  reportedBy: string;
}
