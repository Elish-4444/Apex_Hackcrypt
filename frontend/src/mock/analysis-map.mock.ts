import type { ZonePressure } from "@/features/command-center/types/command-center.types";
import type { AnalysisRegion, MapCoordinate, TrafficLevel } from "@/features/command-center/components/analysis-map/analysis-map.types";

type GeometrySeed = {
  center: MapCoordinate;
  polygon: MapCoordinate[];
  trafficPath: MapCoordinate[];
  aliases: string[];
  trafficLevel: TrafficLevel;
};

export const geometryByZoneId: Record<string, GeometrySeed> = {
  "zone-ramkund": {
    center: [73.79249, 20.00726],
    polygon: [[73.7895, 20.0055], [73.7915, 20.0075], [73.7945, 20.0078], [73.7955, 20.0050], [73.7930, 20.0040], [73.7905, 20.0045]],
    trafficPath: [[73.7845, 20.0118], [73.7885, 20.0069], [73.79249, 20.00726]],
    aliases: ["dadar", "mahim", "causeway", "weh", "arterial", "ramkund", "road 12"],
    trafficLevel: "heavy",
  },
  "zone-rail": {
    center: [73.8425, 19.9565],
    polygon: [[73.837, 19.954], [73.842, 19.959], [73.8475, 19.957], [73.846, 19.952], [73.84, 19.951]],
    trafficPath: [[73.828, 19.95], [73.8425, 19.9565]],
    aliases: ["kalanagar", "bandra", "weh", "bkc", "nashik road", "rail", "junction"],
    trafficLevel: "slow",
  },
  "zone-gangapur": {
    center: [73.75434, 19.95727],
    polygon: [[73.748, 19.94], [73.762, 19.965], [73.772, 19.96], [73.77, 19.942], [73.754, 19.938]],
    trafficPath: [[73.744, 19.945], [73.75434, 19.95727]],
    aliases: ["chembur", "relief", "expressway", "alternate", "gangapur", "corridor"],
    trafficLevel: "free",
  },
  "zone-tapovan": {
    center: [73.7905, 20.0515],
    polygon: [[73.784, 20.046], [73.791, 20.054], [73.798, 20.052], [73.796, 20.044], [73.787, 20.042]],
    trafficPath: [[73.781, 20.048], [73.7905, 20.0515]],
    aliases: ["bkc", "sion", "connector", "bypass", "green wave", "tapovan"],
    trafficLevel: "slow",
  },
};

export function createAnalysisRegions(zones: ZonePressure[]): AnalysisRegion[] {
  return zones.flatMap((zone) => {
    const geometry = geometryByZoneId[zone.id];
    if (!geometry) return [];

    return [{
      id: zone.id,
      name: zone.name,
      aliases: geometry.aliases,
      center: geometry.center,
      polygon: geometry.polygon,
      trafficPath: geometry.trafficPath,
      pressureIndex: zone.pressureIndex,
      tier: zone.tier,
      timeToBreachMinutes: zone.timeToBreachMinutes,
      trafficLevel: geometry.trafficLevel,
      slackCapacity: zone.slackCapacity,
    } satisfies AnalysisRegion];
  });
}

export type HeatPoint = {
  position: MapCoordinate;
  weight: number;
};

export type FlowVector = {
  id: string;
  path: MapCoordinate[];
  head: MapCoordinate[];
};

export type TransitBadge = {
  id: string;
  position: MapCoordinate;
  code: string;
  label: string;
  type: "bus" | "rail" | "shuttle";
};

export const crowdHeatPoints: HeatPoint[] = [
  // Core Ramkund Ghats multi-lobed cluster
  { position: [73.7920, 20.0060], weight: 100 },
  { position: [73.7915, 20.0068], weight: 95 },
  { position: [73.7928, 20.0055], weight: 92 },
  { position: [73.7935, 20.0048], weight: 88 },
  { position: [73.7905, 20.0075], weight: 85 },
  { position: [73.7942, 20.0040], weight: 80 },
  { position: [73.7895, 20.0082], weight: 75 },
  { position: [73.7950, 20.0035], weight: 70 },
  { position: [73.7885, 20.0090], weight: 65 },
  { position: [73.7960, 20.0030], weight: 60 },
  { position: [73.7910, 20.0045], weight: 85 },
  { position: [73.7930, 20.0075], weight: 80 },
  { position: [73.7880, 20.0050], weight: 60 },
  { position: [73.7955, 20.0065], weight: 70 },
  { position: [73.7900, 20.0030], weight: 55 },
  // Tapovan Tent City cluster
  { position: [73.7900, 20.0500], weight: 65 },
  { position: [73.7880, 20.0480], weight: 55 },
  { position: [73.7930, 20.0520], weight: 50 },
  { position: [73.7910, 20.0540], weight: 45 },
  // Nashik Road Station transit cluster
  { position: [73.8420, 19.9560], weight: 75 },
  { position: [73.8440, 19.9580], weight: 60 },
  { position: [73.8400, 19.9540], weight: 55 },
  // Gangapur belt
  { position: [73.7600, 20.0050], weight: 45 },
  { position: [73.7630, 20.0080], weight: 35 },
];

export const crowdScatterDots: MapCoordinate[] = [
  [73.7918, 20.0062], [73.7924, 20.0058], [73.7912, 20.0066], [73.7930, 20.0052],
  [73.7908, 20.0071], [73.7936, 20.0046], [73.7898, 20.0078], [73.7944, 20.0038],
  [73.7914, 20.0051], [73.7926, 20.0070], [73.7888, 20.0085], [73.7952, 20.0032],
  [73.7902, 20.0038], [73.7938, 20.0060], [73.7892, 20.0046], [73.7948, 20.0050],
  [73.7910, 20.0080], [73.7922, 20.0040], [73.7904, 20.0056], [73.7932, 20.0068],
  [73.7896, 20.0064], [73.7940, 20.0042], [73.7916, 20.0074], [73.7928, 20.0036],
  [73.8418, 19.9558], [73.8425, 19.9565], [73.8432, 19.9572], [73.8410, 19.9550],
  [73.7898, 20.0495], [73.7905, 20.0510], [73.7915, 20.0525], [73.7885, 20.0485],
];

export const activePerimeterLoop: MapCoordinate[] = [
  [73.7875, 20.0050],
  [73.7890, 20.0088],
  [73.7925, 20.0092],
  [73.7960, 20.0070],
  [73.7972, 20.0038],
  [73.7950, 20.0018],
  [73.7915, 20.0020],
  [73.7882, 20.0032],
  [73.7875, 20.0050],
];

export const flowArrowVectors: FlowVector[] = [
  {
    id: "flow-north-inbound",
    path: [[73.7890, 20.0135], [73.7912, 20.0085]],
    head: [[73.7904, 20.0098], [73.7912, 20.0085], [73.7919, 20.0095]],
  },
  {
    id: "flow-east-inbound",
    path: [[73.7995, 20.0050], [73.7945, 20.0056]],
    head: [[73.7958, 20.0064], [73.7945, 20.0056], [73.7958, 20.0048]],
  },
  {
    id: "flow-south-outbound",
    path: [[73.7925, 20.0035], [73.7905, 19.9985]],
    head: [[73.7914, 19.9998], [73.7905, 19.9985], [73.7898, 19.9996]],
  },
  {
    id: "flow-bridge-corridor",
    path: [[73.7865, 20.0030], [73.7900, 20.0050]],
    head: [[73.7888, 20.0052], [73.7900, 20.0050], [73.7892, 20.0040]],
  },
];

export const transitBadges: TransitBadge[] = [
  { id: "transit-bus-12", position: [73.7965, 20.0085], code: "12", label: "Panchavati Terminal", type: "bus" },
  { id: "transit-shuttle-s1", position: [73.7850, 20.0025], code: "S1", label: "Ghat Shuttle", type: "shuttle" },
  { id: "transit-rail-hub", position: [73.8420, 19.9560], code: "Rail", label: "Nashik Road Station", type: "rail" },
];
