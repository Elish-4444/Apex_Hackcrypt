import type {
  UnifiedDiagnosticData,
  BeforeAfterComparisonData,
} from "@/contracts/unified-diagnostic.types";
import {
  getPlainCrowdBadge,
  getPlainFlowBadge,
  getPlainUrgencyBadge,
} from "@/contracts/unified-diagnostic.types";

export const MOCK_BEFORE_AFTER_RAMKUND: BeforeAfterComparisonData = {
  locationId: "zone-ramkund",
  locationName: "Ramkund Sacred Basin",
  before: {
    title: "Current Live Condition (Overcrowded)",
    headcount: 18400,
    status: "VERY_CROWDED",
    statusBadgeText: "18,400 People (Very Crowded 🔴)",
    imageUrl: "/images/mock-ramkund-before.png",
    heatIntensity: "extreme",
    points: [
      {
        id: "pt-gate-1",
        name: "Gate 1",
        state: "BLOCKED",
        stateLabel: "Gate 1: BLOCKED 🔴",
        isSafe: false,
        xPct: 28,
        yPct: 35,
      },
      {
        id: "pt-water-edge",
        name: "Water Edge Steps 3 & 4",
        state: "OVER_CAPACITY",
        stateLabel: "Water Steps: OVER CAPACITY 🔴",
        isSafe: false,
        xPct: 52,
        yPct: 58,
      },
      {
        id: "pt-south-marg",
        name: "South Marg Junction",
        state: "RESTRICTED",
        stateLabel: "South Marg: RESTRICTED 🟡",
        isSafe: false,
        xPct: 78,
        yPct: 40,
      },
    ],
  },
  after: {
    title: "Projected at T+30 Mins (Safe Dispersion)",
    headcount: 6200,
    status: "NORMAL",
    statusBadgeText: "6,200 People (Safe & Normal 🟢)",
    imageUrl: "/images/mock-ramkund-after.png",
    heatIntensity: "safe",
    clearanceTimeMinutes: 30,
    points: [
      {
        id: "pt-gate-1",
        name: "Gate 1",
        state: "RESTRICTED",
        stateLabel: "Gate 1: Inflow Curbed 🟡",
        isSafe: true,
        xPct: 28,
        yPct: 35,
      },
      {
        id: "pt-gate-3",
        name: "Gate 3",
        state: "OPEN",
        stateLabel: "Gate 3: OPEN (Free Flow) 🟢",
        isSafe: true,
        xPct: 40,
        yPct: 22,
      },
      {
        id: "pt-water-edge",
        name: "Water Edge Steps 3 & 4",
        state: "FREE_FLOW",
        stateLabel: "Water Steps: NORMAL DENSITY 🟢",
        isSafe: true,
        xPct: 52,
        yPct: 58,
      },
      {
        id: "pt-south-marg",
        name: "South Marg Diversion",
        state: "DIVERSION_ROUTE",
        stateLabel: "South Marg: ACTIVE DIVERSION 🟢",
        isSafe: true,
        xPct: 78,
        yPct: 40,
      },
    ],
  },
};

export const MOCK_BEFORE_AFTER_SANCTUM: BeforeAfterComparisonData = {
  locationId: "zone-sanctum-hall",
  locationName: "Sanctum Waiting Hall (Ground Floor)",
  before: {
    title: "Current Live Floor State (Overrun)",
    headcount: 284,
    status: "VERY_CROWDED",
    statusBadgeText: "284 Occupants (Very Crowded 🔴)",
    imageUrl: "/images/mock-sanctum-before.png",
    heatIntensity: "extreme",
    points: [
      {
        id: "pt-turn-a",
        name: "Ingress Turnstiles A1-A4",
        state: "OVER_CAPACITY",
        stateLabel: "Turnstiles A1-A4: OVERRUN 🔴",
        isSafe: false,
        xPct: 20,
        yPct: 45,
      },
      {
        id: "pt-corridor-b",
        name: "Exit Corridor B",
        state: "BLOCKED",
        stateLabel: "Corridor B: BOTTLENECK 🔴",
        isSafe: false,
        xPct: 75,
        yPct: 50,
      },
    ],
  },
  after: {
    title: "Projected at T+10 Mins (Exit Doors Open)",
    headcount: 98,
    status: "NORMAL",
    statusBadgeText: "98 Occupants (Safe & Normal 🟢)",
    imageUrl: "/images/mock-sanctum-after.png",
    heatIntensity: "safe",
    clearanceTimeMinutes: 10,
    points: [
      {
        id: "pt-turn-a",
        name: "Ingress Turnstiles A1-A4",
        state: "RESTRICTED",
        stateLabel: "Turnstiles A1-A4: Regulated 🟡",
        isSafe: true,
        xPct: 20,
        yPct: 45,
      },
      {
        id: "pt-exit-north",
        name: "North Emergency Exit 2",
        state: "OPEN",
        stateLabel: "North Exit 2: UNLOCKED 🟢",
        isSafe: true,
        xPct: 50,
        yPct: 15,
      },
      {
        id: "pt-corridor-b",
        name: "Exit Corridor B",
        state: "FREE_FLOW",
        stateLabel: "Corridor B: CLEAR FLOW 🟢",
        isSafe: true,
        xPct: 75,
        yPct: 50,
      },
    ],
  },
};

export const MOCK_UNIFIED_DIAGNOSTICS: Record<string, UnifiedDiagnosticData> = {
  "zone-ramkund": {
    incidentId: "inc-ramkund-01",
    badgeLevel: "CRITICAL CROWD SURGE DETECTED | ZONE: NSK-SEC-01 | Q-LEVEL 4",
    title: "Ramkund Sacred Basin Surge & Chokepoint",
    zoneId: "zone-ramkund",
    zoneName: "Ramkund Sacred Basin",
    locationBreadcrumb: "Ramkund Sacred Basin (Sector 1, Zone B)",
    domain: "public",
    kpis: {
      occupancy: {
        current: 18400,
        maxCapacity: 10000,
        saturationPct: 184,
        ...getPlainCrowdBadge(18400, 10000),
      },
      flowVelocity: {
        ratePerMinute: 85,
        ...getPlainFlowBadge(85),
      },
      timeToChoke: {
        minutesRemaining: 8,
        ...getPlainUrgencyBadge(8),
      },
    },
    supportingSensors: [
      {
        id: "BEAM-GATE-01",
        name: "Ramkund Ingress Barricade Beam",
        type: "beam",
        reading: "+140 entries/min",
        statusBadge: "CRITICAL",
        statusLabel: "CRITICAL OVERRUN",
      },
      {
        id: "ACCEL-LJ-02",
        name: "Laxman Jhula Strain Sensor",
        type: "strain",
        reading: "28.4% Structural Load Reserve",
        statusBadge: "NORMAL",
        statusLabel: "28.4% Reserve (Normal)",
      },
      {
        id: "CAM-OPT-PAN-04",
        name: "Panchavati Outer Ring CCTV",
        type: "camera_counter",
        reading: "Vehicular backup towards junction",
        statusBadge: "WARNING",
        statusLabel: "BACKUP IN PROGRESS",
      },
    ],
    groundReportNote:
      "Sub-officer reports queue spilled beyond capacity by ~150 people/minute; need immediate access point opening at Gate 3.",
    camera: {
      id: "CAM-SEC01-PTZ02",
      label: "CAM ID: CAM-SEC01-PTZ02 | 1080p 30FPS",
      streamUrl: "rtsp://live.vantage.internal/stream/ramkund-02",
      isOnline: true,
      detectedHeadcount: 18412,
      fps: 30,
    },
    beforeAfterComparison: MOCK_BEFORE_AFTER_RAMKUND,
  },
  "zone-sanctum-hall": {
    incidentId: "inc-sanctum-02",
    badgeLevel: "CRITICAL INDOOR CONGESTION | ZONE: TEMPLE-SANCTUM-GF | Q-LEVEL 4",
    title: "Sanctum Waiting Hall Surge & Chokepoint",
    zoneId: "zone-sanctum-hall",
    zoneName: "Sanctum Waiting Hall",
    locationBreadcrumb: "Main Temple Complex (Ground Floor, Sanctum Wing)",
    domain: "private",
    facilityContext: {
      buildingName: "Main Temple Complex",
      floorLevel: "Ground Floor",
      roomName: "Sanctum Waiting Hall",
    },
    kpis: {
      occupancy: {
        current: 284,
        maxCapacity: 150,
        saturationPct: 189,
        ...getPlainCrowdBadge(284, 150),
      },
      flowVelocity: {
        ratePerMinute: 34,
        ...getPlainFlowBadge(34),
      },
      timeToChoke: {
        minutesRemaining: 6,
        ...getPlainUrgencyBadge(6),
      },
    },
    supportingSensors: [
      {
        id: "sens-turn-01",
        name: "Ingress Optical Turnstiles A1-A4",
        type: "turnstile",
        reading: "+48 entries/min",
        statusBadge: "CRITICAL",
        statusLabel: "CRITICAL OVERRUN",
      },
      {
        id: "sens-turn-02",
        name: "Egress Corridor Turnstiles B1-B2",
        type: "turnstile",
        reading: "-14 exits/min",
        statusBadge: "WARNING",
        statusLabel: "BOTTLENECK (-14 exits/min)",
      },
      {
        id: "sens-ir-ceiling",
        name: "Overhead Optical Counter 04",
        type: "ir_ceiling",
        reading: "284 detected in zone",
        statusBadge: "CRITICAL",
        statusLabel: "284 DETECTED (OVER LIMIT)",
      },
    ],
    groundReportNote:
      "Head Guard reports devotees crowded at inner sanctum door; need immediate opening of North Emergency Exit 2.",
    camera: {
      id: "CAM-SANCTUM-02",
      label: "CAM ID: CAM-SANCTUM-02 | 1080p 30FPS",
      streamUrl: "rtsp://live.vantage.internal/stream/sanctum-02",
      isOnline: true,
      detectedHeadcount: 284,
      fps: 30,
    },
    beforeAfterComparison: MOCK_BEFORE_AFTER_SANCTUM,
  },
  "temple-sanctum-gf": {
    incidentId: "inc-temple-sanctum-01",
    badgeLevel: "CRITICAL INDOOR CONGESTION | ZONE: TEMPLE-SANCTUM-GF | Q-LEVEL 4",
    title: "Temple Sanctum Main Courtyard Surge & Chokepoint",
    zoneId: "temple-sanctum-gf",
    zoneName: "Temple Sanctum Main Courtyard",
    locationBreadcrumb: "Main Temple Complex (Ground Floor, Sanctum Wing)",
    domain: "private",
    facilityContext: {
      buildingName: "Main Temple Complex",
      floorLevel: "Ground Floor",
      roomName: "Sanctum Waiting Hall",
    },
    kpis: {
      occupancy: {
        current: 284,
        maxCapacity: 150,
        saturationPct: 189,
        ...getPlainCrowdBadge(284, 150),
      },
      flowVelocity: {
        ratePerMinute: 34,
        ...getPlainFlowBadge(34),
      },
      timeToChoke: {
        minutesRemaining: 6,
        ...getPlainUrgencyBadge(6),
      },
    },
    supportingSensors: [
      {
        id: "sens-turn-01",
        name: "Ingress Optical Turnstiles A1-A4",
        type: "turnstile",
        reading: "+48 entries/min",
        statusBadge: "CRITICAL",
        statusLabel: "CRITICAL OVERRUN",
      },
      {
        id: "sens-ir-ceiling",
        name: "Overhead Optical Counter 04",
        type: "ir_ceiling",
        reading: "284 detected in zone",
        statusBadge: "CRITICAL",
        statusLabel: "284 DETECTED (OVER LIMIT)",
      },
    ],
    groundReportNote:
      "Head Guard reports devotees crowded at inner sanctum door; need immediate opening of North Emergency Exit 2.",
    camera: {
      id: "CAM-SANCTUM-02",
      label: "CAM ID: CAM-SANCTUM-02 | 1080p 30FPS",
      streamUrl: "rtsp://live.vantage.internal/stream/sanctum-02",
      isOnline: true,
      detectedHeadcount: 284,
      fps: 30,
    },
    beforeAfterComparison: MOCK_BEFORE_AFTER_SANCTUM,
  },
  "zone-triage-bay": {
    incidentId: "inc-triage-01",
    badgeLevel: "CRITICAL INDOOR CONGESTION | ZONE: ZONE-TRIAGE-BAY | Q-LEVEL 4",
    title: "Red Triage Bay Surge & Chokepoint",
    zoneId: "zone-triage-bay",
    zoneName: "Red Triage Bay",
    locationBreadcrumb: "Main Facility (Red Triage Bay)",
    domain: "private",
    facilityContext: {
      buildingName: "Main Facility",
      floorLevel: "Ground Floor",
      roomName: "Red Triage Bay",
    },
    kpis: {
      occupancy: {
        current: 240,
        maxCapacity: 150,
        saturationPct: 160,
        ...getPlainCrowdBadge(240, 150),
      },
      flowVelocity: {
        ratePerMinute: 28,
        ...getPlainFlowBadge(28),
      },
      timeToChoke: {
        minutesRemaining: 7,
        ...getPlainUrgencyBadge(7),
      },
    },
    supportingSensors: [
      {
        id: "sens-zone-triage-bay-1",
        name: "Primary Entry Turnstiles",
        type: "turnstile",
        reading: "+38 entries/min",
        statusBadge: "CRITICAL",
        statusLabel: "OVER CAPACITY",
      },
      {
        id: "sens-zone-triage-bay-2",
        name: "Ceiling Optical Counter",
        type: "ir_ceiling",
        reading: "240 occupants detected",
        statusBadge: "CRITICAL",
        statusLabel: "ZONE OVERRUN",
      },
    ],
    groundReportNote:
      "Duty guard reports doorway bottleneck; queue spilling into adjacent hallway.",
    camera: {
      id: "CAM-ZONE-T",
      label: "CAM ID: CAM-ZONE-T | 1080p",
      streamUrl: "rtsp://live.vantage.internal/stream/triage-bay",
      isOnline: true,
      detectedHeadcount: 240,
      fps: 30,
    },
    beforeAfterComparison: MOCK_BEFORE_AFTER_SANCTUM,
  },
};

/**
 * Generate fallback or specific diagnostic data for any requested zone
 */
export function getDiagnosticDataForZone(
  zoneId: string,
  zoneTitle?: string,
  domain: "public" | "private" = "public",
  dynamicCrowd?: number
): UnifiedDiagnosticData {
  if (MOCK_UNIFIED_DIAGNOSTICS[zoneId] && dynamicCrowd === undefined) {
    return MOCK_UNIFIED_DIAGNOSTICS[zoneId];
  }

  const isIndoor =
    domain === "private" ||
    /sanctum|hall|room|floor|corridor|triage|hospital|terminal/i.test(zoneTitle || zoneId);

  const baseItem = MOCK_UNIFIED_DIAGNOSTICS[zoneId];
  let max = baseItem ? baseItem.kpis.occupancy.maxCapacity : (isIndoor ? 150 : 10000);
  let occ: number;

  if (isIndoor) {
    const baseOcc = baseItem ? baseItem.kpis.occupancy.current : 284;
    if (dynamicCrowd !== undefined) {
      if (dynamicCrowd > 1000) {
        // dynamicCrowd is a city-scale macro crowd (baseline 8,000) - scale indoor room proportionally
        const ratio = Math.min(3.0, Math.max(0.4, dynamicCrowd / 8000));
        occ = Math.round(baseOcc * ratio);
      } else {
        // Explicit indoor crowd count
        occ = dynamicCrowd;
      }
    } else {
      occ = baseOcc;
    }
  } else {
    occ = dynamicCrowd !== undefined ? dynamicCrowd : (baseItem ? baseItem.kpis.occupancy.current : 14200);
  }

  const delta = isIndoor ? 28 : 65;
  const time = isIndoor ? 7 : 9;

  const baseComparison = isIndoor ? MOCK_BEFORE_AFTER_SANCTUM : MOCK_BEFORE_AFTER_RAMKUND;
  const targetProjected = Math.min(occ, Math.round(max * 0.65));
  const dynamicComparison: BeforeAfterComparisonData = {
    ...baseComparison,
    before: {
      ...baseComparison.before,
      headcount: occ,
      statusBadgeText: `${occ.toLocaleString()} Occupants (${occ > max ? "Very Crowded 🔴" : "Normal 🟢"})`,
    },
    after: {
      ...baseComparison.after,
      headcount: targetProjected,
      statusBadgeText: `${targetProjected.toLocaleString()} Occupants (Safe & Normal 🟢)`,
      clearanceTimeMinutes: Math.max(8, Math.min(45, Math.round(Math.max(0, occ - max) / 12) + 8)),
    },
  };

  return {
    incidentId: `inc-${zoneId}`,
    badgeLevel: isIndoor
      ? `CRITICAL INDOOR CONGESTION | ZONE: ${zoneId.toUpperCase()} | Q-LEVEL 4`
      : baseItem?.badgeLevel || `CRITICAL CROWD SURGE DETECTED | ZONE: ${zoneId.toUpperCase()} | Q-LEVEL 4`,
    title: `${zoneTitle || zoneId} Surge & Chokepoint`,
    zoneId,
    zoneName: zoneTitle || zoneId,
    locationBreadcrumb: isIndoor
      ? `Main Facility (${zoneTitle || zoneId})`
      : `${zoneTitle || zoneId} (Active Sector)`,
    domain: isIndoor ? "private" : "public",
    kpis: {
      occupancy: {
        current: occ,
        maxCapacity: max,
        saturationPct: Math.round((occ / Math.max(1, max)) * 100),
        ...getPlainCrowdBadge(occ, max),
      },
      flowVelocity: {
        ratePerMinute: delta,
        ...getPlainFlowBadge(delta),
      },
      timeToChoke: {
        minutesRemaining: time,
        ...getPlainUrgencyBadge(time),
      },
    },
    supportingSensors: isIndoor
      ? [
          {
            id: `sens-${zoneId}-1`,
            name: "Primary Entry Turnstiles",
            type: "turnstile",
            reading: "+38 entries/min",
            statusBadge: "CRITICAL",
            statusLabel: "OVER CAPACITY",
          },
          {
            id: `sens-${zoneId}-2`,
            name: "Ceiling Optical Counter",
            type: "ir_ceiling",
            reading: `${occ} occupants detected`,
            statusBadge: "CRITICAL",
            statusLabel: "ZONE OVERRUN",
          },
        ]
      : [
          {
            id: `sens-${zoneId}-1`,
            name: "Ingress Barricade Beam",
            type: "beam",
            reading: `+${delta} entries/min`,
            statusBadge: "CRITICAL",
            statusLabel: "CRITICAL OVERRUN",
          },
          {
            id: `sens-${zoneId}-2`,
            name: "Acoustic Noise Sensor",
            type: "acoustic",
            reading: "84 dB (High crowd pressure)",
            statusBadge: "WARNING",
            statusLabel: "WARNING THRESHOLD",
          },
        ],
    groundReportNote: isIndoor
      ? "Duty guard reports doorway bottleneck; queue spilling into adjacent hallway."
      : "Sub-officer wireless: Access route reaching full saturation, diversion recommended.",
    camera: {
      id: `CAM-${zoneId.slice(0, 8).toUpperCase()}`,
      label: `CAM ID: CAM-${zoneId.slice(0, 6).toUpperCase()} | 1080p`,
      isOnline: true,
      detectedHeadcount: occ,
    },
    beforeAfterComparison: dynamicComparison,
  };
}
