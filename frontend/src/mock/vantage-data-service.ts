import type {
  AgencyDirective,
  CrowdCauseIntelligence,
  ResponseContextForm,
  ResponseStrategyOption,
  SimulationHorizon,
  VantageGeographicModel,
} from "@/contracts/vantage-entities.types";
import { crowdClustersGeoJson, crowdHeatPointsData } from "./geo/crowd-clusters.geojson";
import { trafficRoutesGeoJson } from "./geo/roads-network.geojson";
import {
  accommodationGeoJson,
  hospitalsGeoJson,
  publicCamerasGeoJson,
  resourcesGeoJson,
} from "./geo/facilities.geojson";
import { clientEnv } from "@/lib/env";
import { vantageApiClient } from "@/services/api-client";

/**
 * Base Geographic Model (T+0 Live Observed State)
 */
const baseGeographicModel: VantageGeographicModel = {
  crowdClusters: crowdClustersGeoJson,
  crowdHeatPoints: crowdHeatPointsData,
  trafficRoutes: trafficRoutesGeoJson,
  publicCameras: publicCamerasGeoJson,
  accommodations: accommodationGeoJson,
  hospitals: hospitalsGeoJson,
  resources: resourcesGeoJson,
};

/**
 * Horizon-Specific Simulated States (PRD §§ 22, 23, 35)
 */
export const simulationHorizons: SimulationHorizon[] = [
  {
    id: "horizon-0",
    horizonMinutes: 0,
    label: "NOW",
    summary: "Live observed condition: Ramkund at critical threshold with 11m to safe capacity breach. Road 12 at 86% congestion.",
    estimatedTotalCrowd: 18400,
    criticalZonesCount: 1,
    trafficCongestion: "severe",
    emergencyAccess: "at_risk",
    visitorDemandBeds: 8400,
    usableBedsSupply: 8380,
    projectedShortageBeds: 20,
    geographicData: baseGeographicModel,
  },
  {
    id: "horizon-15",
    horizonMinutes: 15,
    label: "+15m",
    summary: "Crowd expanding toward Road 12. Pedestrian spillover onto main vehicular corridor. 17 buses halted.",
    estimatedTotalCrowd: 22400,
    criticalZonesCount: 2,
    trafficCongestion: "severe",
    emergencyAccess: "blocked",
    visitorDemandBeds: 9200,
    usableBedsSupply: 8380,
    projectedShortageBeds: 820,
    geographicData: {
      ...baseGeographicModel,
      crowdHeatPoints: crowdHeatPointsData.map((pt) => ({
        ...pt,
        weight: Math.min(100, Math.round(pt.weight * 1.2)),
      })),
      trafficRoutes: {
        ...trafficRoutesGeoJson,
        features: trafficRoutesGeoJson.features.map((f) =>
          f.id === "route-road-12"
            ? {
                ...f,
                properties: {
                  ...f.properties,
                  congestionPercent: 94,
                  congestionLevel: "severe",
                  emergencyCorridorStatus: "blocked",
                },
              }
            : f
        ),
      },
    },
  },
  {
    id: "horizon-30",
    horizonMinutes: 30,
    label: "+30m",
    summary: "Peak Snan ritual wave. Secondary Old Bridge pedestrian split active; traffic diversion stabilizing Road 12.",
    estimatedTotalCrowd: 26100,
    criticalZonesCount: 2,
    trafficCongestion: "heavy",
    emergencyAccess: "at_risk",
    visitorDemandBeds: 9800,
    usableBedsSupply: 9100,
    projectedShortageBeds: 700,
    geographicData: {
      ...baseGeographicModel,
      crowdHeatPoints: crowdHeatPointsData.map((pt) => ({
        ...pt,
        weight: Math.min(100, Math.round(pt.weight * 1.35)),
      })),
      trafficRoutes: {
        ...trafficRoutesGeoJson,
        features: trafficRoutesGeoJson.features.map((f) =>
          f.id === "route-old-bridge-split"
            ? {
                ...f,
                properties: {
                  ...f.properties,
                  congestionPercent: 78,
                  congestionLevel: "heavy",
                },
              }
            : f
        ),
      },
    },
  },
  {
    id: "horizon-45",
    horizonMinutes: 45,
    label: "+45m",
    summary: "Bathing cycle conclusion begins; egress wave concentrates toward railway artery and Gangapur lodging belt.",
    estimatedTotalCrowd: 24800,
    criticalZonesCount: 1,
    trafficCongestion: "moderate",
    emergencyAccess: "open",
    visitorDemandBeds: 9400,
    usableBedsSupply: 9350,
    projectedShortageBeds: 50,
    geographicData: {
      ...baseGeographicModel,
      crowdHeatPoints: crowdHeatPointsData.map((pt) => ({
        ...pt,
        weight: Math.max(20, Math.round(pt.weight * 0.9)),
      })),
      trafficRoutes: {
        ...trafficRoutesGeoJson,
        features: trafficRoutesGeoJson.features.map((f) =>
          f.id === "route-road-12"
            ? {
                ...f,
                properties: {
                  ...f.properties,
                  congestionPercent: 62,
                  congestionLevel: "moderate",
                  emergencyCorridorStatus: "open",
                },
              }
            : f
        ),
      },
    },
  },
  {
    id: "horizon-60",
    horizonMinutes: 60,
    label: "+60m",
    summary: "Dispersal phase into accommodation belts and transit terminals. All emergency corridors fully restored.",
    estimatedTotalCrowd: 20200,
    criticalZonesCount: 0,
    trafficCongestion: "free",
    emergencyAccess: "open",
    visitorDemandBeds: 8600,
    usableBedsSupply: 9200,
    projectedShortageBeds: 0,
    geographicData: {
      ...baseGeographicModel,
      crowdHeatPoints: crowdHeatPointsData.map((pt) => ({
        ...pt,
        weight: Math.max(15, Math.round(pt.weight * 0.65)),
      })),
      trafficRoutes: {
        ...trafficRoutesGeoJson,
        features: trafficRoutesGeoJson.features.map((f) => ({
          ...f,
          properties: {
            ...f.properties,
            congestionPercent: Math.max(18, Math.round(f.properties.congestionPercent * 0.4)),
            congestionLevel: "free",
            emergencyCorridorStatus: "open",
          },
        })),
      },
    },
  },
];

/**
 * Default Cause Intelligence for Ramkund Basin (PRD § 11)
 */
export const defaultRamkundCauseIntelligence: CrowdCauseIntelligence = {
  inferredCause: "religious_pilgrimage",
  inferredCauseLabel: "Shahi Snan Holy Bath Congregation",
  confidencePercent: 88,
  isOperatorOverridden: false,
  supportingSignals: [
    {
      id: "sig-cctv-flow",
      signalType: "cctv_flow",
      label: "CCTV Vision Telemetry (CAM-RK-01)",
      value: "4,120 pax/min ingress at Ramkund Ghat steps, 1.2 km/h moving towards sacred basin",
      confidenceImpact: "+high",
    },
    {
      id: "sig-calendar",
      signalType: "calendar_match",
      label: "Municipal Event & Astrological Calendar",
      value: "Auspicious planetary alignment window (06:00 - 11:30 IST) aligns with historic Kumbh surges",
      confidenceImpact: "+high",
    },
    {
      id: "sig-transit",
      signalType: "transit_surge",
      label: "Nashik Road Station & CBS Inflow",
      value: "+34% special pilgrimage rail passenger ticketing logged over past 90 minutes",
      confidenceImpact: "+moderate",
    },
    {
      id: "sig-acoustic",
      signalType: "acoustic_sensor",
      label: "Audio Sensor Array (Panchavati Karanja)",
      value: "Chanting / prayer decibel frequency signature confirmed; zero panic decibel spikes",
      confidenceImpact: "+moderate",
    },
  ],
};

/**
 * Data Service Interface (Contracts for future Backend API replacement)
 */
export interface IVantageDataService {
  getSimulationHorizons(): Promise<SimulationHorizon[]>;
  getHorizonByMinutes(minutes: number): Promise<SimulationHorizon>;
  getGeographicModel(minutes?: number): Promise<VantageGeographicModel>;
  getCauseIntelligence(zoneId: string): Promise<CrowdCauseIntelligence>;
  synthesizeStrategies(context: ResponseContextForm): Promise<ResponseStrategyOption[]>;
  generateAgencyDirectives(strategy: ResponseStrategyOption, context: ResponseContextForm): Promise<AgencyDirective[]>;
}

class VantageMockDataService implements IVantageDataService {
  async getSimulationHorizons(): Promise<SimulationHorizon[]> {
    if (!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      try {
        const live = await vantageApiClient.operations.getTimelineHorizons(true);
        if (live && live.length > 0) return live;
      } catch (e) {
        console.warn("Live simulation horizons unavailable, using fallback:", e);
      }
    }
    return Promise.resolve(simulationHorizons);
  }

  async getHorizonByMinutes(minutes: number): Promise<SimulationHorizon> {
    const horizons = await this.getSimulationHorizons();
    return horizons.find((h) => h.horizonMinutes === minutes) ?? horizons[0];
  }

  async getGeographicModel(minutes = 0): Promise<VantageGeographicModel> {
    if (!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      try {
        const liveModel = await vantageApiClient.operations.getGeographicModel(minutes);
        if (liveModel && liveModel.crowdClusters) return liveModel;
      } catch (e) {
        console.warn("Live geographic model unavailable, using fallback:", e);
      }
    }
    const horizon = await this.getHorizonByMinutes(minutes);
    return horizon.geographicData;
  }

  async getCauseIntelligence(zoneId: string): Promise<CrowdCauseIntelligence> {
    if (!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) {
      try {
        const live = await vantageApiClient.operations.inferCause(zoneId);
        if (live && (live.synthesisSummary || live.supportingSignals)) {
          const signals = Array.isArray(live.supportingSignals)
            ? live.supportingSignals.map((sig: string, idx: number) => ({
                id: `sig-${idx}`,
                signalType: "cctv_flow" as const,
                label: "Live Telemetry Signal",
                value: String(sig),
                confidenceImpact: "+high" as const,
              }))
            : [];
          return {
            inferredCause: live.inferredCause || "religious_procession",
            inferredCauseLabel: live.synthesisSummary
              ? live.synthesisSummary.slice(0, 50) + "..."
              : live.zoneName
              ? `${live.zoneName} Surge Wave`
              : "Auspicious Snan Wave",
            confidencePercent: live.confidenceScore
              ? Math.round(live.confidenceScore * 100)
              : 92,
            isOperatorOverridden: false,
            supportingSignals: signals.length > 0 ? signals : [
              {
                id: "sig-cctv-rk",
                signalType: "cctv_flow",
                label: "CCTV Telemetry Stream",
                value: `Current density: ${live.currentDensity || 6.8} ppl/m²`,
                confidenceImpact: "+high",
              },
            ],
          };
        }
      } catch (e) {
        console.warn("Live cause inference unavailable, using fallback:", e);
      }
    }
    if (zoneId.includes("tapovan")) {
      return Promise.resolve({
        inferredCause: "cultural_concert",
        inferredCauseLabel: "Tapovan Staging Bhajan Assembly",
        confidencePercent: 91,
        isOperatorOverridden: false,
        supportingSignals: [
          {
            id: "sig-cctv-tp",
            signalType: "cctv_flow",
            label: "CCTV Camera Tapovan Gate (CAM-TP-01)",
            value: "Static crowd gathered facing main pavilion; steady entry at 2.4 km/h",
            confidenceImpact: "+high",
          },
        ],
      });
    }
    return Promise.resolve(defaultRamkundCauseIntelligence);
  }

  async synthesizeStrategies(context: ResponseContextForm): Promise<ResponseStrategyOption[]> {
    const isProtestOrEmergency =
      context.cause === "unregistered_protest" ||
      context.cause === "political_gathering" ||
      context.cause === "emergency_evacuation";

    const strat1: ResponseStrategyOption = {
      id: "strat-dynamic-split",
      strategyNumber: 1,
      title: isProtestOrEmergency ? "Tactical Cordon & Evacuation Channel" : "Strategy 1 — Dynamic Crowd Splitting",
      subtitle: "Redirect 28% of incoming human surge via Ahilyabai Holkar Bridge into Tapovan Buffer",
      category: "crowd_split",
      description:
        "Erect directional turnstiles and split barriers at Panchavati Karanja. Divert 28% of pedestrian volume across the historic bridge toward the open grounds, preventing crush at the river ghat steps.",
      recommendedRole: "primary",
      confidenceScore: 0.92,
      keyActions: [
        "Deploy 24 police officers at Ahilyabai Holkar bridge north abutment for directional funneling",
        "Erect modular pedestrian split barriers along Route 12 spine",
        "Broadcast audio diversion advisories in Marathi, Hindi, and English across municipal PA columns",
        "Maintain zero vehicular friction on south bank approach",
      ],
      impactScorecard: {
        peakDensityReductionPercent: -31,
        criticalZonesDelta: { from: 3, to: 1 },
        delayedBusesDelta: 0,
        timeToCriticalExtensionMinutes: 45,
        workforceRequired: Math.min(context.availablePersonnel.policeOfficers, 32),
      },
      affectedCorridors: ["Route 12 Pedestrian Spine", "Ahilyabai Holkar Bridge", "Panchavati Karanja"],
    };

    const strat2: ResponseStrategyOption = {
      id: "strat-vehicular-reroute",
      strategyNumber: 2,
      title: "Strategy 2 — Vehicular Rerouting & Green Corridor",
      subtitle: "Enforce complete vehicular closure of Route 12; lock green wave to Civil Hospital",
      category: "traffic_reroute",
      description:
        "Halt all private vehicle ingress from Gangapur Road and Dwarka circle. Dedicate Lane 4 as an unimpeded Green Corridor for District Civil Hospital trauma ambulances.",
      recommendedRole: "alternative",
      confidenceScore: 0.88,
      keyActions: [
        "Redirect 14 scheduled MSRTC buses through Tilak Wadi bypass",
        "Switch automated traffic signals on Tilak Wadi Road to permanent 180s green wave",
        "Deploy 12 traffic marshals at Gangapur junction to enforce private vehicle diversions",
        "Designate rapid ambulance holding zone at Panchavati entry",
      ],
      impactScorecard: {
        peakDensityReductionPercent: -18,
        criticalZonesDelta: { from: 3, to: 2 },
        delayedBusesDelta: 14,
        timeToCriticalExtensionMinutes: 28,
        workforceRequired: Math.min(context.availablePersonnel.trafficMarshals, 18),
      },
      affectedCorridors: ["Route 12 Vehicular Spine", "Tilak Wadi Green Corridor", "Dwarka Circle Bypass"],
    };

    const strat3: ResponseStrategyOption = {
      id: "strat-lane-reallocation",
      strategyNumber: 3,
      title: "Strategy 3 — Lane Reallocation & Staged Holding",
      subtitle: "Convert 2 vehicular lanes into pedestrian holding; stage flow at Tapovan camps",
      category: "lane_reallocation",
      description:
        "Reallocate Route 12: Lanes 1 & 2 for pedestrian overflow, Lane 3 for essential transit, Lane 4 reserved for emergency services. Regulate release in 15-minute batches.",
      recommendedRole: "aggressive",
      confidenceScore: 0.84,
      keyActions: [
        "Reallocate 4-lane cross section with water-filled movable barriers",
        "Establish holding pens at Tapovan with 5,000 person buffer capacity",
        "Release crowd in metered 15-minute pulses matching ghat drainage rates",
        "Coordinate with temple trust to regulate inner sanctorum darshan speed",
      ],
      impactScorecard: {
        peakDensityReductionPercent: -24,
        criticalZonesDelta: { from: 3, to: 1 },
        delayedBusesDelta: 8,
        timeToCriticalExtensionMinutes: 38,
        workforceRequired: Math.min(
          context.availablePersonnel.policeOfficers + context.availablePersonnel.volunteers,
          48
        ),
      },
      affectedCorridors: ["Route 12 Arterial", "Tapovan Holding Area", "Ramkund Steps"],
    };

    return Promise.resolve([strat1, strat2, strat3]);
  }

  async generateAgencyDirectives(
    strategy: ResponseStrategyOption,
    context: ResponseContextForm
  ): Promise<AgencyDirective[]> {
    const directives: AgencyDirective[] = [
      {
        id: "dir-pol-01",
        department: "police",
        departmentLabel: "City Police Headquarters",
        actionTitle: "Deploy Pedestrian Directional Barricades",
        location: "Ahilyabai Holkar Bridge North Foot",
        instruction: `Establish one-way pedestrian split. Channel incoming ${context.cause.replace("_", " ")} volume toward Tapovan. Station 20 officers with body cameras.`,
        priority: "critical",
        status: "pending_authorization",
        assignedUnits: "Sarkarwada Division Squad (20 Personnel)",
      },
      {
        id: "dir-traf-01",
        department: "traffic",
        departmentLabel: "Traffic Police Control Room",
        actionTitle: "Enforce Route 12 Arterial Closure & Green Wave",
        location: "Panchavati Karanja to Tilak Wadi Hospital Gate",
        instruction: "Halt non-emergency private vehicles. Lock green wave for Civil Hospital corridor.",
        priority: "critical",
        status: "pending_authorization",
        assignedUnits: "Traffic Division 2 (12 Marshals)",
      },
      {
        id: "dir-tran-01",
        department: "transit",
        departmentLabel: "MSRTC & City Bus Dispatch",
        actionTitle: "Divert Scheduled Bus Lines 104 & 108",
        location: "Dwarka Junction to CBS Central Stand",
        instruction: "Reroute 14 transit buses via Gangapur bypass. Announce temporary terminus at Tapovan.",
        priority: "high",
        status: "pending_authorization",
        assignedUnits: "City Transport Ops Room",
      },
      {
        id: "dir-med-01",
        department: "medical",
        departmentLabel: "District Civil Hospital Emergency EMS",
        actionTitle: "Activate Trauma Surge Bed Readiness",
        location: "District Civil Hospital & Panchavati Karanja",
        instruction: "Keep 24 trauma beds and 4 rapid ALS ambulances on hot standby at Tilak Wadi gate.",
        priority: "critical",
        status: "pending_authorization",
        assignedUnits: "Civil Hospital Rapid EMS Fleet",
      },
      {
        id: "dir-acc-01",
        department: "accommodations",
        departmentLabel: "Municipal Hospitality & Dharamshala Coordination",
        actionTitle: "Release Emergency Buffer Lodging",
        location: "Tapovan Camps & Mid-City Dharamshalas",
        instruction: "Activate 150 temporary shelter beds for pilgrims arriving after 20:00 IST.",
        priority: "standard",
        status: "pending_authorization",
        assignedUnits: "Municipal Relief Cell",
      },
    ];

    return Promise.resolve(directives);
  }
}

export const vantageDataService = new VantageMockDataService();
