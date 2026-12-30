/**
 * Unified Diagnostic and Plan Comparison Type Contracts
 * Spec-driven schema for ground-level police operations.
 * Zero-math labels with high-contrast semantic badges.
 */

export type SimpleCrowdStatus = 'VERY_CROWDED' | 'CROWDED' | 'NORMAL';
export type SimpleFlowStatus = 'FILLING_FAST' | 'STEADY' | 'CLEARING';
export type SimpleUrgencyLevel = 'CRITICAL' | 'WARNING' | 'SAFE';

export interface DiagnosticKpis {
  occupancy: {
    current: number;
    maxCapacity: number;
    saturationPct: number;
    status: SimpleCrowdStatus;
    plainBadgeText: string; // e.g. "184% Capacity (Very Crowded)"
  };
  flowVelocity: {
    ratePerMinute: number; // e.g. +85
    status: SimpleFlowStatus;
    plainBadgeText: string; // e.g. "Filling Up Fast (+85/min)"
  };
  timeToChoke: {
    minutesRemaining: number; // e.g. 8
    status: SimpleUrgencyLevel;
    plainBadgeText: string; // e.g. "Action Needed Now (~8 mins)"
  };
}

export interface SensorEvidenceItem {
  id: string;
  name: string;
  type: 'beam' | 'turnstile' | 'strain' | 'acoustic' | 'camera_counter' | 'ir_ceiling';
  reading: string; // e.g. "+140 entries/min", "Critical Overrun"
  statusBadge: 'CRITICAL' | 'WARNING' | 'NORMAL';
  statusLabel: string; // e.g. "CRITICAL OVERRUN", "28.4% Reserve (Normal)"
}

export interface BeforeAfterPoint {
  id: string;
  name: string;
  state: 'BLOCKED' | 'OVER_CAPACITY' | 'RESTRICTED' | 'OPEN' | 'FREE_FLOW' | 'DIVERSION_ROUTE';
  stateLabel: string; // e.g. "Gate 1: BLOCKED 🔴" or "Gate 3: OPEN 🟢"
  isSafe: boolean;
  xPct?: number; // relative coordinate percentage on map
  yPct?: number;
}

export interface BeforeAfterComparisonData {
  locationId: string;
  locationName: string;
  before: {
    title: string; // "Current Live Condition (Overcrowded)"
    headcount: number;
    status: SimpleCrowdStatus;
    statusBadgeText: string; // "18,400 People (Very Crowded 🔴)"
    imageUrl: string;
    points: BeforeAfterPoint[];
    heatIntensity: 'extreme' | 'high' | 'moderate' | 'safe';
  };
  after: {
    title: string; // "Projected at T+30 Mins (Safe Dispersion)"
    headcount: number;
    status: SimpleCrowdStatus;
    statusBadgeText: string; // "6,200 People (Safe & Normal 🟢)"
    imageUrl: string;
    points: BeforeAfterPoint[];
    heatIntensity: 'extreme' | 'high' | 'moderate' | 'safe';
    clearanceTimeMinutes: number; // e.g. 25-30 mins
  };
}

export interface UnifiedDiagnosticData {
  incidentId: string;
  badgeLevel: string; // e.g. "CRITICAL CROWD SURGE DETECTED | ZONE: NSK-SEC-01 | Q-LEVEL 4"
  title: string; // e.g. "Ramkund Sacred Basin Surge & Chokepoint"
  zoneId: string;
  zoneName: string;
  locationBreadcrumb: string; // e.g. "Ramkund Sacred Basin (Sector 1, Zone B)"
  domain: 'public' | 'private';
  facilityContext?: {
    buildingName?: string;
    floorLevel?: string;
    roomName?: string;
  };
  kpis: DiagnosticKpis;
  supportingSensors: SensorEvidenceItem[];
  groundReportNote: string;
  camera: {
    id: string;
    label: string; // e.g. "CAM ID: CAM-SEC01-PTZ02 | 1080p 30FPS"
    streamUrl?: string;
    isOnline: boolean;
    detectedHeadcount: number;
    fps?: number;
    heatmapFallbackUrl?: string;
  };
  beforeAfterComparison?: BeforeAfterComparisonData;
}

/**
 * Plain English Mappers for Police Duty Officers
 */
export function getPlainCrowdBadge(occupancy: number, maxCapacity: number): {
  status: SimpleCrowdStatus;
  plainBadgeText: string;
  colorClass: string;
} {
  const pct = Math.round((occupancy / Math.max(1, maxCapacity)) * 100);
  if (pct >= 120 || occupancy >= maxCapacity * 1.2) {
    return {
      status: 'VERY_CROWDED',
      plainBadgeText: `${pct}% Capacity (Very Crowded)`,
      colorClass: 'bg-red-600 text-white font-bold',
    };
  }
  if (pct >= 85 || occupancy >= maxCapacity * 0.85) {
    return {
      status: 'CROWDED',
      plainBadgeText: `${pct}% Capacity (Crowded)`,
      colorClass: 'bg-amber-500 text-slate-900 font-bold',
    };
  }
  return {
    status: 'NORMAL',
    plainBadgeText: `${pct}% Capacity (Normal / Safe)`,
    colorClass: 'bg-green-600 text-white font-medium',
  };
}

export function getPlainFlowBadge(ratePerMinute: number): {
  status: SimpleFlowStatus;
  plainBadgeText: string;
  colorClass: string;
} {
  if (ratePerMinute >= 45) {
    return {
      status: 'FILLING_FAST',
      plainBadgeText: `Filling Up Fast (+${ratePerMinute}/min)`,
      colorClass: 'bg-amber-500 text-slate-900 font-bold',
    };
  }
  if (ratePerMinute <= -10) {
    return {
      status: 'CLEARING',
      plainBadgeText: `Crowd Clearing (${ratePerMinute}/min)`,
      colorClass: 'bg-green-600 text-white font-medium',
    };
  }
  return {
    status: 'STEADY',
    plainBadgeText: `Steady Movement (+${ratePerMinute}/min)`,
    colorClass: 'bg-slate-200 text-slate-800 font-medium',
  };
}

export function getPlainUrgencyBadge(minutesRemaining: number): {
  status: SimpleUrgencyLevel;
  plainBadgeText: string;
  colorClass: string;
} {
  if (minutesRemaining <= 10) {
    return {
      status: 'CRITICAL',
      plainBadgeText: `Action Needed Now (~${Math.round(minutesRemaining)} mins)`,
      colorClass: 'bg-red-600 text-white font-bold',
    };
  }
  if (minutesRemaining <= 25) {
    return {
      status: 'WARNING',
      plainBadgeText: `Watch Closely (~${Math.round(minutesRemaining)} mins)`,
      colorClass: 'bg-amber-500 text-slate-900 font-bold',
    };
  }
  return {
    status: 'SAFE',
    plainBadgeText: `Safe Operating State (>30 mins)`,
    colorClass: 'bg-green-600 text-white font-medium',
  };
}
