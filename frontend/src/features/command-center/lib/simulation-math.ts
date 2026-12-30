/**
 * Vantage Mathematical Simulation Engine (Client-side mirror of FastAPI models)
 * Evaluates Weidmann (1993) pedestrian dynamics, Greenshields traffic congestion,
 * non-linear transit delays, and hospitality capacity balancing with 60 FPS slider reactivity.
 */

export interface SimulationStateMetrics {
  crowd: number;
  safeCapacity: number;
  surgeCapacity: number;
  densityPeoplePerSqM: number;
  walkingVelocityKmH: number;
  fruinLevelOfService: "A" | "B" | "C" | "D" | "E" | "F";
  utilizationPercent: number;
  timeToBreachMinutes: number | null;
  trafficCongestionPercent: number;
  delayedBusesCount: number;
  accommodationDemandBeds: number;
  coreBedShortage: number;
  antiHerdingShuttlesNeeded: number;
  antiHerdingRebalanceActive: boolean;
  overallRiskTier: "normal" | "watch" | "warning" | "critical";
  movementDescription: string;
}

const RAMKUND_AREA_SQ_METERS = 4000;
const RAMKUND_SAFE_CAPACITY = 12000;
const RAMKUND_SURGE_CAPACITY = 18000;
const CORE_SECTOR_BED_CAPACITY = 2800; // Ramkund + Panchavati core guesthouses
const BASE_INFLOW_PER_MIN = 120;
const BASE_OUTFLOW_PER_MIN = 96; // 80% of inflow

export function calculateWeidmannSpeed(density: number): number {
  const speed = 4.8 * Math.max(0.0, 1.0 - density / 8.0);
  return Math.max(0.2, Math.min(5.0, Math.round(speed * 100) / 100));
}

export function getFruinLevelOfService(density: number): {
  los: "A" | "B" | "C" | "D" | "E" | "F";
  description: string;
} {
  if (density < 0.5) return { los: "A", description: "Free Flow (Unrestricted)" };
  if (density < 0.9) return { los: "B", description: "Reasonably Free Flow" };
  if (density < 1.4) return { los: "C", description: "Noticeable Restrictions" };
  if (density < 2.2) return { los: "D", description: "Severely Restricted" };
  if (density < 3.8) return { los: "E", description: "Unstable Shuffling" };
  return { los: "F", description: "Crush Hazard / Standstill Breakdown" };
}

export function calculateDelayedBuses(trafficPercent: number): number {
  if (trafficPercent <= 25.0) return 0;
  return Math.round(24.0 * Math.pow(trafficPercent / 100.0, 1.8));
}

export function calculateTimeToBreach(
  crowd: number,
  surgeCapacity: number,
  netFlow: number
): number | null {
  if (crowd >= surgeCapacity) return 0;
  if (netFlow <= 0) return null;
  const minutes = Math.round((surgeCapacity - crowd) / netFlow);
  if (minutes > 240) return null;
  return Math.max(1, minutes);
}

export function calculateSimulationState(
  targetCrowd: number,
  antiHerdingActive: boolean = false
): SimulationStateMetrics {
  const safeCapacity = RAMKUND_SAFE_CAPACITY;
  const surgeCapacity = RAMKUND_SURGE_CAPACITY;

  // Anti-herding diverts 35% crowd from Ramkund to Tapovan staging grounds
  const effectiveCrowd = antiHerdingActive
    ? Math.round(targetCrowd * 0.65)
    : targetCrowd;

  const density = Math.round((effectiveCrowd / RAMKUND_AREA_SQ_METERS) * 100) / 100;
  const walkingSpeed = calculateWeidmannSpeed(density);
  const { los, description: movementDescription } = getFruinLevelOfService(density);

  const utilization = Math.round((effectiveCrowd / safeCapacity) * 1000) / 10;

  const netFlow = antiHerdingActive
    ? (BASE_INFLOW_PER_MIN * 0.7) - BASE_OUTFLOW_PER_MIN
    : BASE_INFLOW_PER_MIN - BASE_OUTFLOW_PER_MIN;

  let rawTtb = calculateTimeToBreach(effectiveCrowd, surgeCapacity, Math.max(1, netFlow));
  let timeToBreachMinutes: number | null = rawTtb;
  if (antiHerdingActive) {
    timeToBreachMinutes = rawTtb !== null ? rawTtb + 45 : 60;
  }

  // Greenshields spillover traffic
  const crowdRatio = effectiveCrowd / 8000;
  let traffic = 18.0 + Math.max(0.0, crowdRatio - 1.0) * 28.0;
  if (antiHerdingActive) traffic *= 0.68;
  const trafficCongestionPercent = Math.min(100, Math.max(18, Math.round(traffic)));

  const delayedBusesCount = calculateDelayedBuses(trafficCongestionPercent);

  // Hospitality Bed Demand (40% of religious gathering visitors seek overnight stay)
  const demandBeds = Math.round(effectiveCrowd * 0.4);
  let coreBedShortage = Math.max(0, demandBeds - CORE_SECTOR_BED_CAPACITY);
  let shuttlesNeeded = Math.ceil(coreBedShortage / 100);

  if (antiHerdingActive) {
    // Tapovan Mega Tent City slack absorbs core deficit
    coreBedShortage = 0;
    shuttlesNeeded = 18;
  }

  // Risk Tier calculation
  let overallRiskTier: "normal" | "watch" | "warning" | "critical" = "normal";
  if (utilization >= 120 || trafficCongestionPercent >= 85 || density >= 4.0) {
    overallRiskTier = "critical";
  } else if (utilization >= 85 || trafficCongestionPercent >= 65 || density >= 2.5) {
    overallRiskTier = "warning";
  } else if (utilization >= 50 || trafficCongestionPercent >= 45) {
    overallRiskTier = "watch";
  }

  return {
    crowd: effectiveCrowd,
    safeCapacity,
    surgeCapacity,
    densityPeoplePerSqM: density,
    walkingVelocityKmH: walkingSpeed,
    fruinLevelOfService: los,
    utilizationPercent: utilization,
    timeToBreachMinutes,
    trafficCongestionPercent,
    delayedBusesCount,
    accommodationDemandBeds: demandBeds,
    coreBedShortage,
    antiHerdingShuttlesNeeded: shuttlesNeeded,
    antiHerdingRebalanceActive: antiHerdingActive,
    overallRiskTier,
    movementDescription,
  };
}
