// Operational Reports, History Archive & Alert Center Contracts (PRD §§ 17, 18, 19)

export type AlertSeverity = "informational" | "warning" | "critical";

export interface OperationalAlert {
  id: string;
  title: string;
  category: "crowd_density" | "road_blockage" | "camera_offline" | "stampede_risk" | "egress_choke";
  severity: AlertSeverity;
  timestamp: string;
  locationName: string;
  coordinates?: [number, number];
  zoneId?: string;
  floorId?: string;
  metricCurrent: number;
  metricThreshold: number;
  metricUnit: string;
  status: "active" | "acknowledged" | "in_planning" | "resolved";
}

export interface IncidentReport {
  reportId: string;
  incidentId: string;
  incidentName: string;
  organizationId: string;
  environment: "open_public" | "closed_indoor";
  startTime: string;
  endTime?: string;
  peakCrowdCount: number;
  peakDensitySqm: number;
  criticalAlertCount: number;
  authorizedStrategies: string[];
  operatorBadgeId: string;
  summaryExecutive: string;
  timelineChronology: {
    timestamp: string;
    description: string;
    source: "telemetry" | "operator" | "ai_planner";
  }[];
  complianceSignoff: {
    signedBy: string;
    signedAt: string;
    digestHash: string;
  };
}

export interface HistoricalEventRecord {
  id: string;
  title: string;
  type: "festival" | "protest" | "commercial_gathering" | "emergency_diversion";
  siteName: string;
  dateStart: string;
  dateEnd: string;
  totalFootfallEstimate: number;
  maxPressureIndex: number;
  status: "resolved" | "archived";
  reportId?: string;
}
