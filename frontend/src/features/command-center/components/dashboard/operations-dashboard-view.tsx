"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  Bot,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Layers,
  MapPin,
  Navigation,
  Send,
  Shield,
  Sparkles,
  Video,
  Eye,
  X,
} from "lucide-react";
import { MOCK_OPERATIONAL_ALERTS } from "@/mock/mock-revised-data";
import { vantageApiClient } from "@/services/api-client";
import { useAuth } from "@/context/auth-context";
import { aiPlanningEngine } from "@/services/ai-planning-engine";
import type { OperationalAlert } from "@/contracts/report-history.types";
import type {
  ConversationalPlanningSession
} from "@/contracts/ai-planning-session.types";
import { PrivateFacilityCardMatrix } from "./private-facility-card-matrix";
import { IncidentBriefing } from "@/features/command-center/components/dispatch/incident-briefing";
import { vantageMockSnapshot, type DetailedZone } from "@/mock/vantage.mock";
import { ScenarioSimulationBar } from "./scenario-simulation-bar";
import type { SimulationStateMetrics } from "@/features/command-center/lib/simulation-math";
import { MapLayerLegendWidget } from "./map-layer-legend-widget";
import { AntiHerdingBlueprintModal } from "./anti-herding-blueprint-modal";
import type { DispatchLayerKey, DispatchLayerState } from "@/features/command-center/components/dispatch/dispatch.types";
import { UnifiedDiagnosticModal } from "../common/unified-diagnostic-modal";
import {
  PlanResponseModal,
  type FinalizedEmergencyPlan,
} from "../dispatch/plan-response-modal";
import { ReviewBeforeSendingModal } from "../dispatch/dialogs/review-before-sending-modal";
import { getDiagnosticDataForZone } from "@/mock/mock-unified-diagnostics";
import type { UnifiedDiagnosticData } from "@/contracts/unified-diagnostic.types";

const ALERT_CONTEXT_DETAILS: Record<
  string,
  {
    whatsHappening: string;
    whyItMatters: string;
    expectedDevelopment: string;
    recommendedAction: string;
  }
> = {
  "alert-001": {
    whatsHappening:
      "Severe crowd choke on Ghat Steps 3 & 4. Ingress inflow of ~18,400 worshippers exceeds bottleneck capacity by 150%.",
    whyItMatters:
      "Primary emergency green corridor is obstructed; high risk of localized crowd crush if upstream inflow continues.",
    expectedDevelopment:
      "Crowd volume projected to increase by +22% in next 15 minutes due to upcoming auspicious snan timing.",
    recommendedAction:
      "Enforce one-way counter-clockwise bypass cordon; hold inflow at Laxman Jhula; stage 24 shuttle buses.",
  },
  "alert-002": {
    whatsHappening:
      "Heavy vehicular gridlock at Panchavati Junction and Malviya Chowk. Signal queues spilling into surrounding feeder roads.",
    whyItMatters:
      "Ambulance transit to Apollo Hospital is delayed behind stationary traffic queues.",
    expectedDevelopment:
      "Traffic delay projected to reach 45+ minutes across Northern perimeter if diversion signals are not forced.",
    recommendedAction:
      "Execute 90-second signal pulse hold on inward lanes; divert transit to Outer Ring Road.",
  },
  "alert-003": {
    whatsHappening:
      "Transit exit corridor bottleneck at West Exit B. Commuters arriving from railway platforms are stalling in the concourse.",
    whyItMatters:
      "Risk of surge backpressure pushing back onto active railway platform tracks.",
    expectedDevelopment:
      "Concourse waiting time increasing by 2 minutes every train arrival; full stall anticipated within 12 minutes.",
    recommendedAction:
      "Meter turnstiles to 45 passengers/min; open emergency gates C & D to flush concourse.",
  },
  "alert-004": {
    whatsHappening:
      "Camera telemetry drop on Old Bridge Sector A. Visual monitoring intermittent for crossing pedestrian stream.",
    whyItMatters:
      "Temporary blindspot on high-traffic river crossing.",
    expectedDevelopment:
      "Autonomous failsafe will attempt signal reconnection; field marshal visual dispatch recommended.",
    recommendedAction:
      "Route secondary PTZ camera 12 to bridge anchor; deploy bicycle patrol marshal.",
  },
};

interface OperationsDashboardViewProps {
  onOpenMap: () => void;
  onOpenPlanResponse?: (alertId?: string) => void;
  onEmergencyPlanSent?: (incidentId?: string) => void;
  onOpenPremises?: () => void;
  onOpenReports?: () => void;
  onOpenHistory?: () => void;
  onSelectAlertLocation?: (zoneId: string) => void;
  onOpenPoliceIncident?: (incidentId: string) => void;
  onOpenDutyOverview?: () => void;
  onEnterPredictionMode?: () => void;
  childrenMapPanel?: React.ReactNode;
  onToggleOtpRoute?: () => void;
  isOtpRouteOpen?: boolean;
  mapLayers?: DispatchLayerState;
  onToggleMapLayer?: (layer: DispatchLayerKey) => void;
  onApplyLayerPreset?: (preset: "clean" | "medical" | "crowd" | "all") => void;
  onSimulationChange?: (crowd: number, antiHerding: boolean) => void;
  onFocusCoordinates?: (coords: [number, number]) => void;
}

export function OperationsDashboardView({
  onOpenMap,
  onOpenPlanResponse,
  onEmergencyPlanSent,
  onOpenPremises,
  onOpenReports,
  onOpenHistory,
  onSelectAlertLocation,
  onOpenPoliceIncident,
  onOpenDutyOverview,
  onEnterPredictionMode,
  childrenMapPanel,
  onToggleOtpRoute,
  isOtpRouteOpen,
  mapLayers,
  onToggleMapLayer,
  onApplyLayerPreset,
  onSimulationChange,
  onFocusCoordinates,
}: OperationsDashboardViewProps) {
  const { user, activeDomain, switchDomain } = useAuth();
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>("alert-001");
  const [isDrawerOpen, setIsDrawerOpen] = useState(true);
  const [isPlanningMode, setIsPlanningMode] = useState(false);
  const [privateMode, setPrivateMode] = useState<"indoor" | "outdoor">("indoor");
  const [isBlueprintOpen, setIsBlueprintOpen] = useState(false);

  // In-Drawer Planning Session State
  const [planningSession, setPlanningSession] = useState<ConversationalPlanningSession | null>(null);
  const [inputText, setInputText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const conversationScrollRef = useRef<HTMLDivElement>(null);
  const [isAlertsCollapsed, setIsAlertsCollapsed] = useState(false);
  const [isDiagnosticModalOpen, setIsDiagnosticModalOpen] = useState(false);
  const [isPlanResponseModalOpen, setIsPlanResponseModalOpen] = useState(false);
  const [pendingPlanReview, setPendingPlanReview] = useState<FinalizedEmergencyPlan | null>(null);
  const [activeDiagnosticData, setActiveDiagnosticData] = useState<UnifiedDiagnosticData>(() =>
    getDiagnosticDataForZone("zone-ramkund", "Ramkund Sacred Basin", "public")
  );

  const handleOpenDiagnosticModal = (alertOrZoneId?: string, alertOrZoneTitle?: string, dynamicCrowd?: number) => {
    const targetId = alertOrZoneId || "zone-sanctum-hall";
    const targetName =
      alertOrZoneTitle ||
      (targetId === "zone-sanctum-hall" || targetId === "temple-sanctum-gf"
        ? "Temple Sanctum Main Courtyard"
        : targetId === "zone-triage-bay"
        ? "Red Triage Bay"
        : selectedAlert.locationName);
    const crowdToUse = dynamicCrowd ?? simulatedMetrics?.crowd;
    setActiveDiagnosticData(
      getDiagnosticDataForZone(
        targetId,
        targetName,
        targetId === "zone-sanctum-hall" || targetId === "temple-sanctum-gf" || targetId === "zone-triage-bay" || activeDomain === "private"
          ? "private"
          : "public",
        crowdToUse
      )
    );
    setIsDiagnosticModalOpen(true);
  };

  const isGov = activeDomain === "government";
  const [alerts, setAlerts] = useState<OperationalAlert[]>(MOCK_OPERATIONAL_ALERTS);
  const [zonesList, setZonesList] = useState<DetailedZone[]>(vantageMockSnapshot.zones as DetailedZone[]);

  useEffect(() => {
    let active = true;
    vantageApiClient.alerts.getAll()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          const mapped: OperationalAlert[] = data.map((a: any) => ({
            id: a.id || a.public_id,
            title: a.title,
            category: a.category || "crowd_density",
            severity: (a.severity || "warning") as "critical" | "warning" | "informational",
            timestamp: a.timestamp || "Just now",
            locationName: a.locationName || a.zoneName || "Operational Zone",
            zoneId: a.zoneId || "zone-ramkund",
            metricCurrent: a.metricCurrent ?? a.metric_current ?? 0,
            metricThreshold: a.metricThreshold ?? a.metric_threshold ?? 0,
            metricUnit: a.metricUnit ?? a.metric_unit ?? "ppl/m²",
            status: a.status || "active",
          }));
          setAlerts(mapped);
        }
      })
      .catch(() => {});

    vantageApiClient.operations.getSnapshot()
      .then((snapshot) => {
        if (active && snapshot && Array.isArray(snapshot.zones) && snapshot.zones.length > 0) {
          setZonesList(snapshot.zones as unknown as DetailedZone[]);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const selectedAlert =
    alerts.find((a) => a.id === selectedAlertId) || alerts[0] || MOCK_OPERATIONAL_ALERTS[0];
  const contextDetails =
    ALERT_CONTEXT_DETAILS[selectedAlert.id] || ALERT_CONTEXT_DETAILS["alert-001"];

  const criticalAlertCount = useMemo(() => {
    return alerts.filter((a) => a.severity === "critical").length;
  }, [alerts]);

  const matchedZone: DetailedZone = useMemo(() => {
    const zones = zonesList;
    const fromSnapshot = zones.find(
      (z) => z.id === selectedAlert.zoneId || z.name.toLowerCase().includes(selectedAlert.locationName.toLowerCase().slice(0, 8))
    );
    if (fromSnapshot) return fromSnapshot;
    return zones[0] || (vantageMockSnapshot.zones[0] as DetailedZone);
  }, [selectedAlert, zonesList]);

  const [simulatedMetrics, setSimulatedMetrics] = useState<SimulationStateMetrics | null>(null);

  const activeZone: DetailedZone = useMemo(() => {
    if (!simulatedMetrics) return matchedZone;
    return {
      ...matchedZone,
      estimatedCrowd: simulatedMetrics.crowd,
      density: simulatedMetrics.densityPeoplePerSqM,
      velocityKmH: simulatedMetrics.walkingVelocityKmH,
      timeToBreachMinutes: simulatedMetrics.timeToBreachMinutes,
      tier: simulatedMetrics.overallRiskTier,
      pressureIndex: simulatedMetrics.trafficCongestionPercent,
    };
  }, [matchedZone, simulatedMetrics]);

  // Auto-scroll conversation turns
  useEffect(() => {
    if (conversationScrollRef.current) {
      conversationScrollRef.current.scrollTop = conversationScrollRef.current.scrollHeight;
    }
  }, [planningSession?.turns.length, isSubmitting]);

  // Click on alert: focus map, update shared selected-alert, load drawer context
  const handleAlertClick = (alert: OperationalAlert) => {
    setSelectedAlertId(alert.id);
    setIsDrawerOpen(true);
    setIsPlanningMode(false);
    setIsAuthorized(false);
    setPlanningSession(null);

    const targetZone = alert.zoneId || alert.locationName;
    if (targetZone && onSelectAlertLocation) {
      onSelectAlertLocation(targetZone);
    }
  };

  // Close drawer and restore maximum map workspace
  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    setIsPlanningMode(false);
  };

  // Transition drawer into in-place HITL planning
  const handleStartPlanning = (alert: OperationalAlert) => {
    setSelectedAlertId(alert.id);
    setIsDrawerOpen(true);
    setIsPlanningMode(true);
    setIsAuthorized(false);

    const targetZone = alert.zoneId || alert.locationName;
    if (targetZone && onSelectAlertLocation) {
      onSelectAlertLocation(targetZone);
    }

    if (onOpenPlanResponse) {
      onOpenPlanResponse(alert.id);
    }

    const session = aiPlanningEngine.createSession({
      incidentId: `inc-${alert.id}`,
      incidentName: alert.title,
      locationName: alert.locationName,
      initialTelemetrySummary:
        alert.metricUnit === "ppl/m²"
          ? "Unsafe Surge Density (6.8 ppl/m²)"
          : `${alert.metricCurrent} ${alert.metricUnit}`,
      organizationCategory: activeDomain,
    });
    setPlanningSession(session);
  };

  // Submit operator answer in conversational planning
  const handleSendPlanningResponse = async (text: string, questionId?: string) => {
    if (!planningSession || !text.trim()) return;
    const targetQId = questionId || planningSession.activeQuestions[0]?.questionId;
    if (!targetQId) return;

    setIsSubmitting(true);
    try {
      const updated = await aiPlanningEngine.submitOperatorResponse(
        planningSession.sessionId,
        targetQId,
        text
      );
      setPlanningSession(updated);
      setInputText("");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Authorize directives inside drawer
  const handleAuthorizeDirectives = () => {
    setIsAuthorized(true);
    if (onOpenPlanResponse) {
      onOpenPlanResponse(selectedAlert.id);
    }
  };

  // ── RENDER ALERTS NAVIGATOR (Docked for Private Org / Floating HUD for Government) ──
  const renderAlertsNavigator = (isDocked: boolean) => {
    if (isDocked && isAlertsCollapsed) {
      return (
        <div
          className="docked-alerts-collapsed"
          style={{
            width: "52px",
            minWidth: "52px",
            height: "100%",
            flexShrink: 0,
            backgroundColor: "#FFFFFF",
            borderRight: "1px solid var(--line-soft, #E5E1D8)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "16px 0",
            gap: "16px",
            zIndex: 10,
          }}
        >
          <button
            type="button"
            title="Expand Live Operational Alerts"
            aria-label="Expand Live Operational Alerts"
            onClick={() => setIsAlertsCollapsed(false)}
            style={{
              width: 36,
              height: 36,
              borderRadius: "8px",
              backgroundColor: "#F3F4F6",
              border: "1px solid #E5E7EB",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ink-charcoal)",
            }}
          >
            <ChevronRight size={18} />
          </button>

          <div
            style={{
              writingMode: "vertical-rl",
              transform: "rotate(180deg)",
              fontSize: "11px",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--ink-muted)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span>Live Alerts</span>
            <span
              style={{
                padding: "2px 6px",
                borderRadius: "6px",
                backgroundColor: "#FEE2E2",
                color: "#DC2626",
                fontSize: "10px",
                fontWeight: 800,
              }}
            >
              2
            </span>
          </div>
        </div>
      );
    }

    return (
      <div
        suppressHydrationWarning
        className={isDocked ? "docked-alert-container" : "floating-alert-container"}
        style={
          isDocked
            ? {
                width: "320px",
                minWidth: "320px",
                height: "100%",
                flexShrink: 0,
                backgroundColor: "#FFFFFF",
                borderRight: "1px solid var(--line-soft, #E5E1D8)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                zIndex: 10,
              }
            : {
                position: "absolute",
                top: "20px",
                left: "20px",
                bottom: "20px",
                width: "330px",
                zIndex: 20,
                backgroundColor: "rgba(255, 255, 255, 0.94)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                borderRadius: "16px",
                border: "1px solid rgba(0, 0, 0, 0.08)",
                boxShadow: "0 12px 36px rgba(0, 0, 0, 0.12)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }
        }
      >
        {/* Floating / Docked Navigator Header */}
        <div
          style={{
            padding: "16px 18px 12px 18px",
            borderBottom: "1px solid rgba(0, 0, 0, 0.06)",
            backgroundColor: "#FFFFFF",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <h2
              style={{
                fontSize: "13.5px",
                fontWeight: 800,
                margin: 0,
                textTransform: "uppercase",
                letterSpacing: "0.03em",
                color: "var(--ink-charcoal, #1C1B1A)",
              }}
            >
              Live Operational Alerts
            </h2>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  padding: "2px 7px",
                  borderRadius: "8px",
                  backgroundColor: "#FEE2E2",
                  color: "#DC2626",
                  border: "1px solid #FCA5A5",
                }}
              >
                {criticalAlertCount} Critical
              </span>
              {isDocked && (
                <button
                  type="button"
                  title="Collapse Alerts Panel"
                  aria-label="Collapse Alerts Panel"
                  onClick={() => setIsAlertsCollapsed(true)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "6px",
                    backgroundColor: "transparent",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--ink-muted)",
                  }}
                >
                  <ChevronLeft size={16} />
                </button>
              )}
            </div>
          </div>
          <p style={{ fontSize: "11px", color: "var(--ink-muted, #706E6B)", margin: "4px 0 0 0" }}>
            Select an alert to center map & open incident context.
          </p>
        </div>

        {/* Operational KPI Strip */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
            padding: "10px 14px",
            borderBottom: "1px solid rgba(0, 0, 0, 0.06)",
            backgroundColor: "#FAF9F6",
          }}
        >
          <div
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              backgroundColor: "#FFF4ED",
              border: "1px solid #FFD8A8",
            }}
          >
            <div style={{ fontSize: "10px", fontWeight: 700, color: "#C2410C" }}>CRITICAL ALERTS</div>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#9A3412", marginTop: "1px" }}>{criticalAlertCount}</div>
            <div style={{ fontSize: "10px", color: "var(--ink-muted)", marginTop: "1px" }}>
              Immediate action
            </div>
          </div>

          <div
            style={{
              padding: "8px 10px",
              borderRadius: "8px",
              backgroundColor: "#FFFFFF",
              border: "1px solid rgba(0, 0, 0, 0.08)",
            }}
          >
            <div style={{ fontSize: "10px", fontWeight: 700, color: "var(--ink-muted)" }}>
              EXPECTED CROWD
            </div>
            <div style={{ fontSize: "20px", fontWeight: 800, color: "var(--ink-charcoal)", marginTop: "1px" }}>
              18.4k
            </div>
            <div style={{ fontSize: "10px", color: "var(--ink-muted)", marginTop: "1px" }}>
              Sector total
            </div>
          </div>
        </div>

        {/* Immediate Actions Quick Control Bar */}
        <div
          style={{
            padding: "10px 14px",
            borderBottom: "1px solid rgba(0, 0, 0, 0.06)",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            backgroundColor: "#FFFFFF",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span
              style={{
                fontSize: "10px",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                color: "var(--ink-muted)",
              }}
            >
              Immediate Actions
            </span>
            <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: "var(--action-orange, #f45b13)" }} />
          </div>

          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => handleOpenDiagnosticModal("zone-sanctum-hall", "Temple Sanctum Main Courtyard")}
              style={{
                flex: 1,
                minWidth: "120px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "5px",
                padding: "7px 10px",
                borderRadius: "6px",
                backgroundColor: "#DC2626",
                color: "#FFFFFF",
                fontSize: "11px",
                fontWeight: 750,
                border: "none",
                cursor: "pointer",
              }}
            >
              <Eye size={13} />
              <span>Inspect Situation</span>
            </button>

            {onOpenDutyOverview && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={onOpenDutyOverview}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  backgroundColor: "rgba(0, 0, 0, 0.04)",
                  color: "var(--ink-charcoal)",
                  fontSize: "11px",
                  fontWeight: 650,
                  border: "1px solid rgba(0, 0, 0, 0.08)",
                  cursor: "pointer",
                }}
              >
                <Layers size={12} />
                <span>Duty Overview</span>
              </button>
            )}

            {onEnterPredictionMode && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={onEnterPredictionMode}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  backgroundColor: "#E7F5FF",
                  color: "#1971C2",
                  fontSize: "11px",
                  fontWeight: 700,
                  border: "1px solid #A5D8FF",
                  cursor: "pointer",
                }}
              >
                <span>Predict Surge</span>
              </button>
            )}

            {onOpenReports && (
              <button
                suppressHydrationWarning
                type="button"
                onClick={onOpenReports}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  backgroundColor: "rgba(0, 0, 0, 0.04)",
                  color: "var(--ink-charcoal)",
                  fontSize: "11px",
                  fontWeight: 600,
                  border: "1px solid rgba(0, 0, 0, 0.08)",
                  cursor: "pointer",
                }}
              >
                <FileCheck2 size={12} />
                <span>Reports</span>
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Alert List with Visual Dominance & Receding Unselected */}
        <div
          style={{
            flex: 1,
            padding: "10px 12px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
            overflowY: "auto",
          }}
        >
          {alerts.map((alert) => {
            const isSelected = selectedAlertId === alert.id && isDrawerOpen;
            const isCritical = alert.severity === "critical";

            return (
              <div
                key={alert.id}
                onClick={() => handleAlertClick(alert)}
                role="button"
                tabIndex={0}
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  backgroundColor: isSelected ? "#FFFFFF" : "rgba(255, 255, 255, 0.65)",
                  border: isSelected
                    ? `2px solid ${isCritical ? "var(--action-orange, #f45b13)" : "#16A34A"}`
                    : "1px solid rgba(0, 0, 0, 0.07)",
                  boxShadow: isSelected
                    ? "0 6px 18px rgba(244, 91, 19, 0.16)"
                    : "none",
                  opacity: isSelected ? 1 : 0.65,
                  transform: isSelected ? "scale(1.01)" : "scale(1)",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                  <span
                    style={{
                      fontSize: "9.5px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      padding: "2px 5px",
                      borderRadius: "4px",
                      backgroundColor: isCritical ? "#FEE2E2" : "#FEF3C7",
                      color: isCritical ? "#DC2626" : "#D97706",
                    }}
                  >
                    {isCritical ? "Immediate Surge" : alert.severity}
                  </span>
                  <span style={{ fontSize: "10.5px", color: "var(--ink-muted)" }}>{alert.timestamp}</span>
                </div>

                <h4
                  style={{
                    fontSize: "12px",
                    fontWeight: isSelected ? 800 : 700,
                    margin: "5px 0 2px 0",
                    lineHeight: 1.3,
                    color: "var(--ink-charcoal)",
                  }}
                >
                  {alert.title}
                </h4>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "10.5px",
                    color: "var(--ink-muted)",
                    marginBottom: "6px",
                  }}
                >
                  <MapPin size={11} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {alert.locationName}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span
                    style={{
                      fontSize: "10.5px",
                      fontWeight: 700,
                      color: isCritical ? "#DC2626" : "var(--ink-charcoal)",
                    }}
                  >
                    {alert.metricUnit === "ppl/m²" ? "Very Crowded (High Alert)" : `${alert.metricCurrent} ${alert.metricUnit}`}
                  </span>

                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onOpenPoliceIncident) {
                        const mappedId =
                          alert.id === "alert-001"
                            ? "INC-2026-0924-A1"
                            : alert.id === "alert-002"
                            ? "INC-2026-0924-A2"
                            : alert.id === "alert-003"
                            ? "INC-2026-0924-A3"
                            : "INC-2026-0924-A4";
                        onOpenPoliceIncident(mappedId);
                      } else {
                        handleStartPlanning(alert);
                      }
                    }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "3px",
                      padding: "3px 7px",
                      borderRadius: "5px",
                      backgroundColor: isSelected ? "var(--action-orange, #f45b13)" : "rgba(244, 91, 19, 0.12)",
                      border: "none",
                      color: isSelected ? "#FFFFFF" : "var(--action-orange, #f45b13)",
                      fontSize: "10.5px",
                      fontWeight: 750,
                      cursor: "pointer",
                    }}
                  >
                    <span>Open alert</span>
                    <ChevronRight size={11} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ── RENDER CONTEXTUAL DRAWER (Docked for Private Org / Slide-over HUD for Government) ──
  const renderContextualDrawer = (isDocked: boolean) => {
    if (!isPlanningMode) {
      return (
        <IncidentBriefing
          zone={activeZone}
          onClose={handleCloseDrawer}
          onPlanResponse={() => handleStartPlanning(selectedAlert)}
          className="contextual-incident-drawer"
          style={
            isDocked
              ? {
                  position: "relative",
                  width: "392px",
                  minWidth: "392px",
                  height: "100%",
                  flexShrink: 0,
                  borderLeft: "1px solid var(--line-soft, #E5E1D8)",
                  boxShadow: "none",
                  backgroundColor: "#FFFFFF",
                  zIndex: 15,
                }
              : {
                  position: "absolute",
                  top: 0,
                  right: 0,
                  bottom: 0,
                  width: "392px",
                  zIndex: 30,
                  boxShadow: "-8px 0 32px rgba(0, 0, 0, 0.12)",
                  animation: "slideInRight 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                }
          }
        />
      );
    }

    return (
      <aside
        className="contextual-incident-drawer"
        aria-label="Interactive AI Incident Planning"
        style={
          isDocked
            ? {
                position: "relative",
                width: "392px",
                minWidth: "392px",
                height: "100%",
                flexShrink: 0,
                backgroundColor: "#FFFFFF",
                borderLeft: "1px solid var(--line-soft, #E5E1D8)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                zIndex: 15,
              }
            : {
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                width: "392px",
                zIndex: 30,
                backgroundColor: "#FFFFFF",
                boxShadow: "-8px 0 32px rgba(0, 0, 0, 0.12)",
                borderLeft: "1px solid var(--line-soft, #E5E1D8)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                animation: "slideInRight 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
              }
        }
      >
        {/* DRAWER VIEW 2: IN-DRAWER HITL PLANNING INTERFACE */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            minHeight: 0,
          }}
        >
          {/* Back to Context Context Bar */}
          <div
            style={{
              padding: "8px 16px",
              borderBottom: "1px solid var(--line-soft, #E5E1D8)",
              backgroundColor: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <button
              type="button"
              onClick={() => setIsPlanningMode(false)}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
                fontSize: "11.5px",
                fontWeight: 700,
                color: "var(--ink-muted)",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <ArrowLeft size={13} />
              <span>Back to Incident Context</span>
            </button>

            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--action-orange, #f45b13)" }}>
              Officer Guided Plan
            </span>
          </div>

          {/* Drawer Header */}
          <div
            style={{
              padding: "12px 16px",
              borderBottom: "1px solid var(--line-soft, #E5E1D8)",
              backgroundColor: "var(--surface-canvas, #FAF9F6)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "6px",
                    backgroundColor: "var(--action-orange, #f45b13)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#FFFFFF",
                  }}
                >
                  <Bot size={14} />
                </div>
                <div>
                  <h3 style={{ fontSize: "12.5px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal)" }}>
                    Interactive Response AI
                  </h3>
                  <div style={{ fontSize: "10.5px", color: "var(--ink-muted)" }}>
                    {planningSession ? `Session #${planningSession.sessionId.slice(-6)}` : "Initializing..."}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseDrawer}
                aria-label="Close Incident Drawer"
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--ink-muted)",
                  padding: "4px",
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Scrollable Conversation Stream */}
          <div
            ref={conversationScrollRef}
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "14px 16px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              backgroundColor: "#FAF9F6",
            }}
          >
            {planningSession?.turns.map((turn) => {
              const isAi = turn.sender === "ai_planner";
              return (
                <div
                  key={turn.turnId}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: isAi ? "flex-start" : "flex-end",
                  }}
                >
                  <div
                    style={{
                      maxWidth: "90%",
                      padding: "10px 13px",
                      borderRadius: isAi ? "12px 12px 12px 2px" : "12px 12px 2px 12px",
                      backgroundColor: isAi ? "#FFFFFF" : "var(--action-orange, #f45b13)",
                      color: isAi ? "var(--ink-charcoal)" : "#FFFFFF",
                      border: isAi ? "1px solid var(--line-soft, #E5E1D8)" : "none",
                      fontSize: "12px",
                      lineHeight: 1.4,
                      boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
                    }}
                  >
                    <div style={{ fontSize: "9.5px", fontWeight: 700, opacity: 0.7, marginBottom: "3px" }}>
                      {isAi ? "Tactical Planning Assistant" : "Duty Officer Response"} • {turn.timestamp}
                    </div>
                    {turn.content}
                  </div>

                  {/* Suggested Choice Chips for AI Questions */}
                  {turn.questions && turn.questions.length > 0 && !planningSession.synthesizedPlan && (
                    <div style={{ width: "100%", marginTop: "8px", display: "flex", flexDirection: "column", gap: "6px" }}>
                      <span style={{ fontSize: "10.5px", fontWeight: 700, color: "var(--ink-muted)" }}>
                        Select or Confirm Cause:
                      </span>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {turn.questions[0].suggestedAnswers?.map((answer) => (
                          <button
                            key={answer}
                            type="button"
                            disabled={isSubmitting}
                            onClick={() => handleSendPlanningResponse(answer, turn.questions![0].questionId)}
                            style={{
                              padding: "5px 9px",
                              borderRadius: "6px",
                              backgroundColor: "#FFFFFF",
                              border: "1px solid var(--line-soft, #E5E1D8)",
                              color: "var(--ink-charcoal)",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                              textAlign: "left",
                              boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04)",
                              transition: "all 0.15s ease",
                            }}
                          >
                            {answer}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Synthesized Response Plan Generated */}
            {planningSession?.synthesizedPlan && (
              <div
                style={{
                  padding: "14px",
                  borderRadius: "10px",
                  backgroundColor: "#FFFFFF",
                  border: "1.5px solid #86EFAC",
                  boxShadow: "0 2px 10px rgba(34, 197, 94, 0.1)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span
                    style={{
                      fontSize: "9.5px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      backgroundColor: "#DCFCE7",
                      color: "#15803D",
                    }}
                  >
                    Synthesized Response Protocol
                  </span>
                  <span style={{ fontSize: "10.5px", color: "var(--ink-muted)" }}>
                    ~{planningSession.synthesizedPlan.containmentTimeMinutes} mins stabilization
                  </span>
                </div>

                <h4 style={{ fontSize: "13px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal)" }}>
                  {planningSession.synthesizedPlan.title}
                </h4>

                <p style={{ fontSize: "11px", color: "var(--ink-muted)", margin: 0, lineHeight: 1.35 }}>
                  {planningSession.synthesizedPlan.inferredCauseSummary}
                </p>

                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-charcoal)", marginTop: "2px" }}>
                  Action Directives for Deployment:
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {planningSession.synthesizedPlan.recommendedDirectives.map((dir, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: "7px 9px",
                        borderRadius: "6px",
                        backgroundColor: "#FAF9F6",
                        border: "1px solid var(--line-soft, #E5E1D8)",
                        fontSize: "11px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "2px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                        <span
                          style={{
                            fontSize: "9px",
                            fontWeight: 800,
                            textTransform: "uppercase",
                            color:
                              dir.agency === "police"
                                ? "#2563EB"
                                : dir.agency === "traffic"
                                ? "#D97706"
                                : dir.agency === "transit"
                                ? "#7C3AED"
                                : "#DC2626",
                          }}
                        >
                          {dir.agency}
                        </span>
                        <span style={{ fontSize: "9.5px", color: "var(--ink-muted)" }}>• {dir.targetLocation}</span>
                      </div>
                      <div style={{ color: "var(--ink-charcoal)", fontWeight: 500 }}>{dir.action}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Planning Drawer Bottom Action Area */}
          <div
            style={{
              padding: "10px 16px",
              borderTop: "1px solid var(--line-soft, #E5E1D8)",
              backgroundColor: "#FFFFFF",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
            }}
          >
            {!planningSession?.synthesizedPlan ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendPlanningResponse(inputText);
                }}
                style={{ display: "flex", gap: "6px" }}
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type custom officer clarification..."
                  disabled={isSubmitting}
                  style={{
                    flex: 1,
                    padding: "7px 10px",
                    borderRadius: "6px",
                    border: "1px solid var(--line-soft, #E5E1D8)",
                    fontSize: "11.5px",
                    outline: "none",
                  }}
                />
                <button
                  type="submit"
                  disabled={isSubmitting || !inputText.trim()}
                  style={{
                    padding: "7px 12px",
                    borderRadius: "6px",
                    backgroundColor: "var(--ink-charcoal, #1C1B1A)",
                    color: "#FFFFFF",
                    border: "none",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Send size={12} />
                </button>
              </form>
            ) : (
              <div>
                {isAuthorized ? (
                  <div
                    style={{
                      padding: "9px 12px",
                      borderRadius: "8px",
                      backgroundColor: "#DCFCE7",
                      border: "1px solid #86EFAC",
                      color: "#15803D",
                      fontSize: "12px",
                      fontWeight: 750,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <CheckCircle2 size={15} />
                    <span>Directives Authorized & Dispatched</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleAuthorizeDirectives}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      backgroundColor: "#16A34A",
                      color: "#FFFFFF",
                      fontSize: "12.5px",
                      fontWeight: 800,
                      border: "none",
                      cursor: "pointer",
                      boxShadow: "0 3px 10px rgba(22, 163, 74, 0.25)",
                    }}
                  >
                    <Check size={15} />
                    <span>Authorize & Dispatch Directives</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    );
  };

  // ── PRIVATE ORGANIZATION LAYOUT (ADAPTIVE DOCKED 3-COLUMN WORKSPACE) ──
  if (!isGov) {
    return (
      <div
        className="operations-dashboard-console private-org-layout"
        style={{
          width: "100%",
          height: "100%",
          overflow: "hidden",
          backgroundColor: "var(--surface-canvas, #F7F5F0)",
          color: "var(--ink-charcoal, #1C1B1A)",
          display: "flex",
          flexDirection: "row",
          position: "relative",
        }}
      >
        {/* 1. DOCKED ALERT LIST (LEFT COLUMN) */}
        {renderAlertsNavigator(true)}

        {/* 2. ADAPTIVE CENTER WORKSPACE (CCTV MATRIX / OUTDOOR MAP) */}
        <div
          className="private-dashboard-main-area"
          style={{
            flex: 1,
            minWidth: 0,
            height: "100%",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            backgroundColor: "var(--surface-canvas, #F7F5F0)",
            position: "relative",
          }}
        >
          {/* Top Facility Control & Identity Bar */}
          <div
            style={{
              padding: "10px 16px",
              backgroundColor: "#FFFFFF",
              borderBottom: "1px solid var(--line-soft, #E5E1D8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              flexShrink: 0,
              zIndex: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "8px",
                  backgroundColor: "#EFF6FF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #BFDBFE",
                }}
              >
                <Building2 size={16} style={{ color: "#1D4ED8" }} />
              </div>
              <div>
                <div style={{ fontSize: "13px", fontWeight: 800, color: "var(--ink-charcoal)" }}>
                  {user?.privateOrgProfile?.organizationName || "Apollo Healthcare Campus"}
                </div>
                <div style={{ fontSize: "10.5px", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>GSTIN: 27AABCA1234F1Z5</span>
                  <span>•</span>
                  <span style={{ color: "#16A34A", fontWeight: 600 }}>Active Sector Monitoring</span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setPrivateMode(privateMode === "indoor" ? "outdoor" : "indoor")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 12px",
                  borderRadius: "7px",
                  backgroundColor: "#F3F4F6",
                  border: "1px solid #E5E7EB",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                  color: "var(--ink-charcoal)",
                }}
              >
                {privateMode === "indoor" ? (
                  <>
                    <Layers size={13} />
                    <span>Outdoor Map View</span>
                  </>
                ) : (
                  <>
                    <Video size={13} />
                    <span>Indoor CCTV Matrix</span>
                  </>
                )}
              </button>

              {switchDomain && (
                <button
                  type="button"
                  onClick={() => switchDomain("government")}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "7px",
                    backgroundColor: "#FAF9F6",
                    border: "1px solid var(--line-soft, #E5E1D8)",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    color: "var(--ink-muted)",
                  }}
                >
                  Switch Domain
                </button>
              )}

              {!isDrawerOpen && (
                <button
                  type="button"
                  onClick={() => setIsDrawerOpen(true)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "7px",
                    backgroundColor: "var(--action-orange, #f45b13)",
                    color: "#FFFFFF",
                    border: "none",
                    fontSize: "11px",
                    fontWeight: 750,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <span>Contextual Incident Intelligence</span>
                  <ChevronRight size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Adaptive Surface (CCTV Matrix / Outdoor Map) */}
          <div style={{ flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" }}>
            {privateMode === "indoor" ? (
              <PrivateFacilityCardMatrix
                onPlanResponse={(room) => {
                  const matchedAlert = MOCK_OPERATIONAL_ALERTS[0];
                  handleStartPlanning(matchedAlert);
                }}
                onOpenOutdoorMap={() => setPrivateMode("outdoor")}
              />
            ) : (
              <div style={{ width: "100%", height: "100%", position: "relative" }}>
                {childrenMapPanel}
              </div>
            )}
          </div>
        </div>

        {/* 3. DOCKED CONTEXTUAL INTELLIGENCE DRAWER (RIGHT COLUMN) */}
        {isDrawerOpen && renderContextualDrawer(true)}
      </div>
    );
  }

  // ── GOVERNMENT COCKPIT LAYOUT (FULL MAP SURFACE WITH FLOATING HUD OVERLAYS) ──
  return (
    <div
      className="operations-dashboard-console"
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        backgroundColor: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
      }}
    >
      {/* 1. PRIMARY OPERATIONAL SURFACE (Central Map Workspace — 100% Canvas) */}
      <div
        className="primary-operational-surface"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 1,
        }}
      >
        <div style={{ width: "100%", height: "100%", position: "relative" }}>
          {childrenMapPanel}
        </div>
      </div>

      {/* 2. LEFT SIDE = ALERT NAVIGATOR (Floating) */}
      {renderAlertsNavigator(false)}

      {/* 3. FLOATING AUTHORITY IDENTITY BADGE (Top-Right Edge) */}
      <div
        suppressHydrationWarning
        className="floating-authority-badge"
        style={{
          position: "absolute",
          top: "20px",
          right: isDrawerOpen ? "420px" : "20px",
          zIndex: 25,
          transition: "right 0.25s ease",
          backgroundColor: "rgba(255, 255, 255, 0.94)",
          backdropFilter: "blur(16px)",
          borderRadius: "12px",
          padding: "8px 14px",
          border: "1px solid rgba(0, 0, 0, 0.08)",
          boxShadow: "0 4px 16px rgba(0, 0, 0, 0.08)",
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <Shield size={14} style={{ color: "#D9480F" }} />
          <div>
            <div style={{ fontSize: "11px", fontWeight: 800, color: "var(--ink-charcoal)" }}>
              Mumbai Traffic Command
            </div>
            <div style={{ fontSize: "9.5px", color: "var(--ink-muted)" }}>
              Badge: MH-IPS-8841
            </div>
          </div>
        </div>

        {onToggleOtpRoute && (
          <button
            suppressHydrationWarning
            type="button"
            onClick={onToggleOtpRoute}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              borderRadius: "8px",
              background: isOtpRouteOpen ? "linear-gradient(135deg, #0090FF, #00C6FF)" : "#0090FF",
              color: "#FFFFFF",
              border: "none",
              fontSize: "11px",
              fontWeight: 750,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0, 144, 255, 0.3)",
              transition: "all 0.15s ease",
            }}
          >
            <Navigation size={13} />
            <span>{isOtpRouteOpen ? "Close OTP2" : "OTP2 Evacuation Route"}</span>
          </button>
        )}

        {switchDomain && (
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => switchDomain("private")}
            style={{
              padding: "4px 8px",
              borderRadius: "6px",
              backgroundColor: "rgba(0, 0, 0, 0.04)",
              border: "1px solid rgba(0, 0, 0, 0.08)",
              fontSize: "10px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Switch Domain
          </button>
        )}

        {!isDrawerOpen && (
          <button
            suppressHydrationWarning
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            style={{
              padding: "4px 8px",
              borderRadius: "6px",
              backgroundColor: "var(--action-orange, #f45b13)",
              color: "#FFFFFF",
              border: "none",
              fontSize: "10.5px",
              fontWeight: 750,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <span>Show Incident Context</span>
            <ChevronRight size={12} />
          </button>
        )}
      </div>

      {/* 4. MAP LAYER FILTER & SLEEK SIDE LEGEND */}
      {mapLayers && onToggleMapLayer && (
        <MapLayerLegendWidget
          layers={mapLayers}
          onToggleLayer={onToggleMapLayer}
          onApplyPreset={onApplyLayerPreset}
          style={{
            top: "76px",
            right: isDrawerOpen ? "420px" : "20px",
          }}
        />
      )}

      {/* 5. ANTI-HERDING TACTICAL BLUEPRINT CALLOUT */}
      <AntiHerdingBlueprintModal
        isOpen={isBlueprintOpen}
        onClose={() => setIsBlueprintOpen(false)}
        onFocusArc={() => {
          onSelectAlertLocation?.("zone-ramkund");
        }}
        simulatedCrowd={simulatedMetrics?.crowd ?? 22000}
      />

      {/* 6. FLOATING DIGITAL TWIN SCENARIO SIMULATION BAR */}
      <ScenarioSimulationBar
        onMetricsChange={setSimulatedMetrics}
        onSimulationChange={(crowd, antiHerding) => {
          onSimulationChange?.(crowd, antiHerding);
          if (antiHerding) {
            handleOpenDiagnosticModal("zone-sanctum-hall", "Temple Sanctum Main Courtyard", crowd);
          }
        }}
        onOpenBlueprint={() =>
          handleOpenDiagnosticModal("zone-sanctum-hall", "Temple Sanctum Main Courtyard", simulatedMetrics?.crowd)
        }
        style={{
          left: isAlertsCollapsed ? "72px" : "356px",
          right: isDrawerOpen ? "408px" : "20px",
        }}
      />

      {/* 7. RIGHT SIDE = CONTEXTUAL INTELLIGENCE DRAWER (Floating Slide-Over) */}
      {isDrawerOpen && renderContextualDrawer(false)}

      {/* 5. UNIFIED SITUATION INSPECTOR (CARD MODAL) */}
      {isDiagnosticModalOpen && (
        <UnifiedDiagnosticModal
          data={activeDiagnosticData}
          isOpen={isDiagnosticModalOpen}
          onClose={() => setIsDiagnosticModalOpen(false)}
          onInspectPhysicalSector={(diag) => {
            setIsDiagnosticModalOpen(false);
            if (onSelectAlertLocation) onSelectAlertLocation(diag.zoneId);
          }}
          onRunEmergencyActionPlan={() => {
            setIsDiagnosticModalOpen(false);
            setIsPlanResponseModalOpen(true);
          }}
        />
      )}

      {/* 6. BEFORE & AFTER PROPOSED PLAN RESPONSE WORKSPACE */}
      {isPlanResponseModalOpen && (
        <PlanResponseModal
          data={activeDiagnosticData}
          isOpen={isPlanResponseModalOpen}
          onClose={() => setIsPlanResponseModalOpen(false)}
          onDeployPlan={(plan) => {
            setIsPlanResponseModalOpen(false);
            setPendingPlanReview(plan);
          }}
        />
      )}

      {pendingPlanReview && (
        <ReviewBeforeSendingModal
          draft={pendingPlanReview}
          onBack={() => {
            setPendingPlanReview(null);
            setIsPlanResponseModalOpen(true);
          }}
          onClose={() => setPendingPlanReview(null)}
          onOrderSent={() => {
            setPendingPlanReview(null);
            onEmergencyPlanSent?.(activeDiagnosticData.incidentId);
          }}
        />
      )}
    </div>
  );
}
