import type { CommandCenterSnapshot, ZonePressure } from "@/features/command-center/types/command-center.types";

export type DetailedZone = ZonePressure & {
  estimatedCrowd: number;
  growthRate: string;
  movementDirection: string;
  velocityKmH: number;
  impactBullets: string[];
  inferredCause?: {
    cause: string;
    confidence: number;
    supportingSignals: string[];
  };
  forecastSummary: string;
};

export type VantageMockState = CommandCenterSnapshot & {
  zones: DetailedZone[];
  timelineHorizons: {
    id: string;
    horizonMinutes: number;
    label: string;
    summary: string;
    trafficImpact: "Low" | "Moderate" | "High" | "Severe";
    emergencyAccess: "Open" | "At risk" | "Restricted";
    predictedCrowd: number;
  }[];
  activeResources: {
    police: number;
    trafficPersonnel: number;
    medicalTeams: number;
    volunteers: number;
    transportUnits: number;
    barricadeTeams: number;
  };
};

export const vantageMockSnapshot: VantageMockState = {
  provenance: "synthetic",
  seed: 42,
  scenario: "PS-03 Mumbai WEH · BKC · Dadar TT · Sion urban traffic twin",
  generatedAt: "2026-12-30T18:15:00.000Z",
  advisoryCopy: "Advisory traffic command instrument. Authorized traffic control retains operational authority.",
  summary: {
    pressureIndex: 84,
    watchZones: 1,
    warningZones: 1,
    criticalZones: 1,
    earliestTimeToBreachMinutes: 11,
    reachableSlack: 18400,
  },
  activeResources: {
    police: 42,
    trafficPersonnel: 18,
    medicalTeams: 8,
    volunteers: 65,
    transportUnits: 14,
    barricadeTeams: 6,
  },
  zones: [
    {
      id: "zone-ramkund",
      name: "Dadar TT Circle & Mahim Causeway",
      type: "Critical Arterial Intersection",
      pressureIndex: 94,
      tier: "critical",
      timeToBreachMinutes: 11,
      breachProbability: 0.89,
      slackCapacity: 0,
      freshnessSeconds: 14,
      confidence: 0.88,
      drivers: ["Lane blockage southbound (INC-101)", "Evening peak surge +22% / 15m", "Downstream spillover 94%"],
      estimatedCrowd: 3560,
      growthRate: "+22% veh/hr inflow",
      movementDirection: "Southbound Dr. B.A. Road",
      velocityKmH: 1.4,
      impactBullets: [
        "Mahim Causeway approaching saturation (94% V/C ratio)",
        "17 BEST buses delayed behind arterial queue tailback",
        "AMB-108-WEST emergency corridor to KEM Hospital at risk",
      ],
      inferredCause: {
        cause: "Multi-vehicle Lane Blockage + Peak Spillover",
        confidence: 0.91,
        supportingSignals: [
          "CCTV/CV stopped-vehicle detection on approach lane 2 & 3",
          "GPS probe speed collapse to 14.2 km/h",
          "Downstream green-wave desynchronisation at Dadar TT",
        ],
      },
      forecastSummary: "Queue tailback projected to spill upstream onto Kalanagar within 11–15 minutes without anti-herding diversion.",
    },
    {
      id: "zone-rail",
      name: "Kalanagar Junction (WEH-01)",
      type: "Highway Interchange Hub",
      pressureIndex: 79,
      tier: "warning",
      timeToBreachMinutes: 42,
      breachProbability: 0.72,
      slackCapacity: 1200,
      freshnessSeconds: 26,
      confidence: 0.85,
      drivers: ["WEH southbound demand rising", "BKC office egress wave merging"],
      estimatedCrowd: 3420,
      growthRate: "+12% veh/hr inflow",
      movementDirection: "South toward Mahim / BKC",
      velocityKmH: 1.9,
      impactBullets: [
        "Spillover guard recommends -9s N-S green throttle",
        "BKC eastbound egress absorbing +28% overflow traffic",
      ],
      forecastSummary: "Office egress peak adds ~680 veh/hr over the next 25 minutes unless green-wave offsets sync.",
    },
    {
      id: "zone-gangapur",
      name: "Chembur Relief Expressway",
      type: "Alternate Capacity Corridor",
      pressureIndex: 38,
      tier: "normal",
      timeToBreachMinutes: null,
      breachProbability: 0.08,
      slackCapacity: 8900,
      freshnessSeconds: 45,
      confidence: 0.82,
      drivers: ["Free-flow speed 48 km/h", "Residual capacity 1,280 veh/hr"],
      estimatedCrowd: 1820,
      growthRate: "-2% veh/hr load",
      movementDirection: "Eastbound Relief Axis",
      velocityKmH: 4.1,
      impactBullets: [
        "Anti-herding buffer can absorb 35% of diverted eastbound flow",
        "Emergency corridor clearance fully open",
      ],
      forecastSummary: "Relief corridor maintains healthy spare capacity across the next 60 minutes.",
    },
    {
      id: "zone-tapovan",
      name: "BKC–Sion Elevated Connector",
      type: "Coordinated Bypass Corridor",
      pressureIndex: 62,
      tier: "watch",
      timeToBreachMinutes: 120,
      breachProbability: 0.32,
      slackCapacity: 8300,
      freshnessSeconds: 32,
      confidence: 0.84,
      drivers: ["Green-wave sync ready (42 km/h)", "Moderate merge load at Sion Circle"],
      estimatedCrowd: 2690,
      growthRate: "+6% veh/hr inflow",
      movementDirection: "East toward Sion Circle",
      velocityKmH: 2.6,
      impactBullets: [
        "Supports 44% balanced anti-herding diversion share",
        "Coordinated offsets reduce estimated arterial stops by ~22%",
      ],
      forecastSummary: "Ready to receive anti-herding diverted traffic from Kalanagar and Mahim corridors.",
    },
  ],
  interventions: [
    {
      id: "intervention-split",
      title: "Anti-Herding Split: Distribute Traffic via BKC–Sion & Dharavi Bypass",
      owner: "Traffic Control",
      autonomyLevel: "L2",
      impactLabel: "-31% peak queue delay in 22 min",
      costLabel: "4 VMS signs + signal sync",
      confidence: 0.88,
    },
    {
      id: "intervention-reroute",
      title: "Approve AMB-108-WEST Emergency Green Corridor (Vakola → Dadar TT)",
      owner: "Emergency Dispatch",
      autonomyLevel: "L2",
      impactLabel: "-7.2 min ambulance ETA saved",
      costLabel: "4 coordinated signals",
      confidence: 0.90,
    },
    {
      id: "intervention-shuttle",
      title: "Sync Green-Wave Progression: King's Circle → Sion → Kurla → Chembur",
      owner: "Signal Engineering",
      autonomyLevel: "L2",
      impactLabel: "-22% stops along relief axis",
      costLabel: "42 km/h offset plan",
      confidence: 0.87,
    },
  ],
  timelineHorizons: [
    {
      id: "horizon-now",
      horizonMinutes: 0,
      label: "NOW",
      summary: "Current simulated state: Dadar TT at critical V/C 0.99 with 11m to upstream spillover.",
      trafficImpact: "High",
      emergencyAccess: "At risk",
      predictedCrowd: 3560,
    },
    {
      id: "horizon-15m",
      horizonMinutes: 15,
      label: "+15m",
      summary: "Tailback expands onto Mahim Causeway. Spillover guard throttles Kalanagar N-S green.",
      trafficImpact: "Severe",
      emergencyAccess: "Restricted",
      predictedCrowd: 3890,
    },
    {
      id: "horizon-30m",
      horizonMinutes: 30,
      label: "+30m",
      summary: "Peak evening wave. Severe arterial delay without anti-herding split control.",
      trafficImpact: "Severe",
      emergencyAccess: "Restricted",
      predictedCrowd: 4210,
    },
    {
      id: "horizon-45m",
      horizonMinutes: 45,
      label: "+45m",
      summary: "Diverted flow clears through BKC–Sion & Chembur Relief green-wave progression.",
      trafficImpact: "High",
      emergencyAccess: "At risk",
      predictedCrowd: 3940,
    },
    {
      id: "horizon-60m",
      horizonMinutes: 60,
      label: "+60m",
      summary: "Corridor stabilizes as office egress demand tapers and lanes reopen.",
      trafficImpact: "Moderate",
      emergencyAccess: "Open",
      predictedCrowd: 3180,
    },
  ],
  timeline: [
    {
      id: "timeline-ingest",
      time: "18:04 IST",
      title: "CCTV/CV & GPS probe streams detected blockage at Dadar TT",
      requirementIds: ["PS03-ING-01", "PS03-INC-02"],
    },
    {
      id: "timeline-alert",
      time: "18:09 IST",
      title: "Mahim Causeway spillover guard raised; TTG estimated at 11m",
      requirementIds: ["PS03-PRD-01", "PS03-SIG-04"],
    },
    {
      id: "timeline-review",
      time: "18:15 IST",
      title: "Anti-herding split & AMB-108-WEST green corridor queued for human approval",
      requirementIds: ["PS03-AHR-02", "PS03-EMR-01"],
    },
  ],
};

// Backward-compatible alias for existing consumers
export const commandCenterMockSnapshot: CommandCenterSnapshot = vantageMockSnapshot;
