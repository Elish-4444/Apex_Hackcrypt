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
  scenario: "REF-A Nashik Simhastha pilgrimage surge",
  generatedAt: "2026-09-23T14:37:00.000Z",
  advisoryCopy: "Advisory dispatch instrument. Official command retains operational authority.",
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
      name: "Ramkund-Panchavati Ghats",
      type: "Ritual Bathing Precinct",
      pressureIndex: 94,
      tier: "critical",
      timeToBreachMinutes: 11,
      breachProbability: 0.89,
      slackCapacity: 0,
      freshnessSeconds: 14,
      confidence: 0.88,
      drivers: ["Counter-flow at old bridge", "Heat index 39°C", "Arrival surge +22% / 15m"],
      estimatedCrowd: 18400,
      growthRate: "+22% in 15 min",
      movementDirection: "North-East",
      velocityKmH: 1.6,
      impactBullets: [
        "Road 12 is nearing usable capacity (86% congestion)",
        "17 BEST buses delayed behind crowd front",
        "Emergency vehicle corridor at risk of obstruction",
      ],
      inferredCause: {
        cause: "Shahi Snan Procession / Ghat Gathering",
        confidence: 0.87,
        supportingSignals: [
          "Crowd trajectory aligning with river access corridors",
          "Historical peak ritual bathing timetable match",
          "Road choke point telemetry at Bridge 2",
        ],
      },
      forecastSummary: "Crowd is projected to spread toward Road 12 within 11–15 minutes, saturating pedestrian spillover lanes.",
    },
    {
      id: "zone-rail",
      name: "Nashik Road Station Precinct",
      type: "Rail Transit Hub",
      pressureIndex: 79,
      tier: "warning",
      timeToBreachMinutes: 42,
      breachProbability: 0.72,
      slackCapacity: 1200,
      freshnessSeconds: 26,
      confidence: 0.77,
      drivers: ["Platform dwell time rising", "Connecting shuttle bunching on Arterial 3"],
      estimatedCrowd: 14200,
      growthRate: "+12% in 15 min",
      movementDirection: "West toward Ghats",
      velocityKmH: 2.1,
      impactBullets: [
        "Connecting shuttle headways slipping from 6m to 14m",
        "Circulating area approaching level of service D",
      ],
      forecastSummary: "Next special express train arriving in 24 minutes with estimated 3,200 disembarking pilgrims.",
    },
    {
      id: "zone-gangapur",
      name: "Gangapur Road Lodging Belt",
      type: "Accommodation Slack Reserve",
      pressureIndex: 38,
      tier: "normal",
      timeToBreachMinutes: null,
      breachProbability: 0.08,
      slackCapacity: 8900,
      freshnessSeconds: 210,
      confidence: 0.69,
      drivers: ["420 hotel rooms & 8,900 beds available", "Shuttle transit transfer time 17 min"],
      estimatedCrowd: 3100,
      growthRate: "-2% in 15 min",
      movementDirection: "Stationary / Dispersed",
      velocityKmH: 0.4,
      impactBullets: [
        "Reachable capacity can absorb 3,500 redirected visitors",
        "Direct shuttle corridor currently clear (18 km/h free flow)",
      ],
      forecastSummary: "Surplus accommodation buffer remains stable for the next 4 hours.",
    },
    {
      id: "zone-tapovan",
      name: "Tapovan Pilgrim Staging Area",
      type: "Temporary Camp & Holding Ground",
      pressureIndex: 62,
      tier: "watch",
      timeToBreachMinutes: 120,
      breachProbability: 0.32,
      slackCapacity: 8300,
      freshnessSeconds: 95,
      confidence: 0.73,
      drivers: ["Check-in queue stable", "Holding area available for bus turnbacks"],
      estimatedCrowd: 9600,
      growthRate: "+6% in 15 min",
      movementDirection: "North toward Ramkund",
      velocityKmH: 1.2,
      impactBullets: [
        "Water distribution and shaded holding sheds operating at 64% capacity",
        "Can stage 22 buses for emergency diversion",
      ],
      forecastSummary: "Staging area ready to receive diverted foot traffic from northern approaches.",
    },
  ],
  interventions: [
    {
      id: "intervention-split",
      title: "Split Crowd: Open Secondary Pedestrian Route via Old Bridge",
      owner: "Police Command",
      autonomyLevel: "L2",
      impactLabel: "-31% peak pressure in 22 min",
      costLabel: "24 personnel",
      confidence: 0.84,
    },
    {
      id: "intervention-reroute",
      title: "Reroute Vehicles on Road 12 & Lock Emergency Corridor",
      owner: "Traffic Control",
      autonomyLevel: "L2",
      impactLabel: "Emergency access restored in 8 min",
      costLabel: "14 traffic officers",
      confidence: 0.79,
    },
    {
      id: "intervention-shuttle",
      title: "Activate 14 Express Shuttles to Gangapur Accommodation Reserve",
      owner: "Transport Authority",
      autonomyLevel: "L2",
      impactLabel: "+8.9k reachable slack",
      costLabel: "14 buses",
      confidence: 0.76,
    },
  ],
  timelineHorizons: [
    {
      id: "horizon-now",
      horizonMinutes: 0,
      label: "NOW",
      summary: "Live observed condition: Ramkund at critical threshold with 11m to safe capacity breach.",
      trafficImpact: "High",
      emergencyAccess: "At risk",
      predictedCrowd: 18400,
    },
    {
      id: "horizon-15m",
      horizonMinutes: 15,
      label: "+15m",
      summary: "Crowd likely to expand toward Road 12. Pedestrian spillover onto main vehicular corridor.",
      trafficImpact: "Severe",
      emergencyAccess: "Restricted",
      predictedCrowd: 22400,
    },
    {
      id: "horizon-30m",
      horizonMinutes: 30,
      label: "+30m",
      summary: "Peak ritual wave. Complete standstill on Road 12 without upstream splitting.",
      trafficImpact: "Severe",
      emergencyAccess: "Restricted",
      predictedCrowd: 26100,
    },
    {
      id: "horizon-45m",
      horizonMinutes: 45,
      label: "+45m",
      summary: "Bathing cycle conclusion begins; egress wave concentrates toward railway artery.",
      trafficImpact: "High",
      emergencyAccess: "At risk",
      predictedCrowd: 24800,
    },
    {
      id: "horizon-60m",
      horizonMinutes: 60,
      label: "+60m",
      summary: "Dispersal phase into accommodation belts and transit terminals.",
      trafficImpact: "Moderate",
      emergencyAccess: "Open",
      predictedCrowd: 20200,
    },
  ],
  timeline: [
    {
      id: "timeline-ingest",
      time: "14:15 IST",
      title: "Special train arrivals confirmed; sensor mesh synchronised",
      requirementIds: ["FR-DAT-02", "FR-FOR-07"],
    },
    {
      id: "timeline-alert",
      time: "14:26 IST",
      title: "Ramkund cluster threshold raised to Critical with TTB 11m",
      requirementIds: ["FR-SIT-03", "FR-RSK-03"],
    },
    {
      id: "timeline-review",
      time: "14:32 IST",
      title: "Recommended response generated: Crowd Split + Road 12 Rerouting",
      requirementIds: ["FR-CMD-02", "FR-OPT-07"],
    },
  ],
};

// Backward-compatible alias for existing consumers
export const commandCenterMockSnapshot: CommandCenterSnapshot = vantageMockSnapshot;
