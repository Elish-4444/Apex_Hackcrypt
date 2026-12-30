export type OperationalAlert = {
  id: string;
  severity: "critical" | "warning" | "advisory";
  domain: "public" | "private";
  title: string;
  location: string;
  sourceSensor: string;
  telemetrySummary: string;
  suggestedAction: string;
  timestamp: string;
  status: "active" | "investigating" | "acknowledged" | "resolved";
};

export interface AlertDiagnosticsData {
  alertId: string;
  title: string;
  zoneId: string;
  zoneName: string;
  severity: "critical" | "warning" | "advisory";
  currentOccupancy: number;
  maxSafeCapacity: number;
  capacityUtilizationPct: number;
  surgeStartTime: string;
  surgeDurationMinutes: number;
  crowdVelocity: {
    rateOfChangePerMinute: number;
    direction: string;
    accelerationTrend: "accelerating" | "steady" | "decelerating";
  };
  timeToCriticalMinutes: number;
  hazardThresholdName: string;
  supportingSensors: {
    id: string;
    name: string;
    type: string;
    reading: string;
    status: string;
  }[];
  supportingCameras: {
    id: string;
    label: string;
    streamUrl: string;
    fps: number;
    opticalFlow: string;
  }[];
  recommendedIntervention: string;
}
