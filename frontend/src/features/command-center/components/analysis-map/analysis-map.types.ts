import type { PressureTier } from "@/features/command-center/types/command-center.types";
import type { VantageGeographicModel } from "@/contracts/vantage-entities.types";

export type MapCoordinate = [longitude: number, latitude: number];

export type TrafficLevel = "free" | "slow" | "heavy";

export type AnalysisLayerVisibility = {
  crowd: boolean;
  traffic: boolean;
  cameras: boolean;
  hotels: boolean;
  hospitals: boolean;
  resources: boolean;
  // Legacy / granular flags for backwards compatibility
  contours?: boolean;
  heatmap?: boolean;
  transfers?: boolean;
  labels?: boolean;
};

export type AnalysisRegion = {
  id: string;
  name: string;
  aliases: string[];
  center: MapCoordinate;
  polygon: MapCoordinate[];
  trafficPath: MapCoordinate[];
  pressureIndex: number;
  tier: PressureTier;
  timeToBreachMinutes: number | null;
  trafficLevel: TrafficLevel;
  slackCapacity: number;
};

export type ActiveOtpRoute = {
  status: string;
  source: string;
  degraded?: boolean;
  durationSeconds: number;
  durationMinutes: number;
  walkDistanceMeters: number;
  straightLineDistanceMeters: number;
  legsCount: number;
  legs: Array<{
    mode: string;
    distance: number;
    duration: number;
    from: { name: string; lat?: number; lon?: number };
    to: { name: string; lat?: number; lon?: number };
  }>;
  coordinates: [number, number][]; // [lon, lat][]
  plannedAt: string;
  originLabel?: string;
  destLabel?: string;
};

export type AnalysisMapProps = {
  regions: AnalysisRegion[];
  selectedRegionId?: string;
  onSelectRegion: (region: AnalysisRegion) => void;
  mapStyleUrl?: string;
  visibility: AnalysisLayerVisibility;
  geographicModel?: VantageGeographicModel;
  activeOtpRoute?: ActiveOtpRoute | null;
  simulatedCrowd?: number;
  antiHerdingActive?: boolean;
};
