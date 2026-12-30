export type PressureTier = "normal" | "watch" | "warning" | "critical";

export type ZonePressure = {
  id: string;
  name: string;
  type: string;
  pressureIndex: number;
  tier: PressureTier;
  timeToBreachMinutes: number | null;
  breachProbability: number;
  slackCapacity: number;
  freshnessSeconds: number;
  confidence: number;
  drivers: string[];
};

export type Intervention = {
  id: string;
  title: string;
  owner: string;
  autonomyLevel: "L0" | "L1" | "L2" | "L3";
  impactLabel: string;
  costLabel: string;
  confidence: number;
};

export type TimelineEvent = {
  id: string;
  time: string;
  title: string;
  requirementIds: string[];
};

export type CommandCenterSnapshot = {
  provenance: "synthetic" | "replay" | "real";
  seed: number;
  scenario: string;
  generatedAt: string;
  advisoryCopy: string;
  summary: {
    pressureIndex: number;
    watchZones: number;
    warningZones: number;
    criticalZones: number;
    earliestTimeToBreachMinutes: number;
    reachableSlack: number;
  };
  zones: ZonePressure[];
  interventions: Intervention[];
  timeline: TimelineEvent[];
};
