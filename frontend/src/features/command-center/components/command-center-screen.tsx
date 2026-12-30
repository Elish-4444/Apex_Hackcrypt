"use client";

import {
  useMemo,
  useState,
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type PropsWithChildren,
} from "react";
import { motion } from "framer-motion";
import { AlertCircle, ChevronRight, MapPin, Search, X, Bell, ChevronLeftIcon, ChevronRightIcon, Navigation } from "lucide-react";
import { AnalysisMap } from "@/features/command-center/components/analysis-map/analysis-map";
import type { AnalysisRegion, ActiveOtpRoute } from "@/features/command-center/components/analysis-map/analysis-map.types";
import { OtpRoutePlanner } from "@/features/command-center/components/dispatch/otp-route-planner";
import { DispatchNavigation } from "@/features/command-center/components/dispatch/dispatch-navigation";
import type { DispatchLayerKey, DispatchLayerState, DispatchNavItem } from "@/features/command-center/components/dispatch/dispatch.types";
import { toAnalysisLayerVisibility } from "@/features/command-center/components/dispatch/dispatch.types";
import { ForecastTimeline } from "@/features/command-center/components/dispatch/forecast-timeline";
import { MapLayerControl } from "@/features/command-center/components/dispatch/map-layer-control";
import dynamic from "next/dynamic";
import { ConversationalAiPlanningModal } from "@/features/command-center/components/dispatch/conversational-ai-planning-modal";
import { ChunkErrorBoundary } from "@/features/command-center/components/common/chunk-error-boundary";
import { AuthPortalDialog } from "@/features/auth/components/auth-portal-dialog";

function ConsoleLoadingFallback({ label }: { label: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        width: "100%",
        backgroundColor: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
        gap: "12px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      <div
        style={{
          width: "24px",
          height: "24px",
          border: "2.5px solid rgba(0,0,0,0.1)",
          borderTopColor: "var(--action-orange, #F45B13)",
          borderRadius: "50%",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink-muted, #706E6B)" }}>
        {label}
      </span>
    </div>
  );
}

const UnifiedAlertCenter = dynamic(
  () => import("@/features/command-center/components/alerts/unified-alert-center").then((m) => m.UnifiedAlertCenter),
  { loading: () => <ConsoleLoadingFallback label="Loading Early Warning Alerts..." /> }
);
const PremisesFloorPlanViewer = dynamic(
  () => import("@/features/command-center/components/premises/premises-floor-plan-viewer").then((m) => m.PremisesFloorPlanViewer),
  { loading: () => <ConsoleLoadingFallback label="Loading Premises Floor Plan..." /> }
);
const IncidentExecutionConsole = dynamic(
  () => import("@/features/command-center/components/incidents/incident-execution-console").then((m) => m.IncidentExecutionConsole),
  { loading: () => <ConsoleLoadingFallback label="Loading Tactical Directives..." /> }
);
const HistoricalReplayConsole = dynamic(
  () => import("@/features/command-center/components/history/historical-replay-console").then((m) => m.HistoricalReplayConsole),
  { loading: () => <ConsoleLoadingFallback label="Loading Historical Incident Replay..." /> }
);
const IncidentReportViewer = dynamic(
  () => import("@/features/command-center/components/reports/incident-report-viewer").then((m) => m.IncidentReportViewer),
  { loading: () => <ConsoleLoadingFallback label="Loading Incident Reports..." /> }
);
const AssetManagementConsole = dynamic(
  () => import("@/features/command-center/components/assets/asset-management-console").then((m) => m.AssetManagementConsole),
  { loading: () => <ConsoleLoadingFallback label="Loading Asset & CCTV Registry..." /> }
);
const ResourceManagementConsole = dynamic(
  () => import("@/features/command-center/components/resources/resource-management-console").then((m) => m.ResourceManagementConsole),
  { loading: () => <ConsoleLoadingFallback label="Loading Resource Dispatch..." /> }
);
const OrganizationAdminConsole = dynamic(
  () => import("@/features/command-center/components/settings/organization-admin-console").then((m) => m.OrganizationAdminConsole),
  { loading: () => <ConsoleLoadingFallback label="Loading Administration Console..." /> }
);
import { OperationsDashboardView } from "@/features/command-center/components/dashboard/operations-dashboard-view";
import { PoliceAlertDetailModal } from "@/features/command-center/components/dispatch/dialogs/police-alert-detail-modal";
import { PoliceProofModal } from "@/features/command-center/components/dispatch/dialogs/police-proof-modal";
import { PoliceSuggestedPlanDrawer } from "@/features/command-center/components/dispatch/dialogs/police-suggested-plan-drawer";
import { PoliceReviewSendModal } from "@/features/command-center/components/dispatch/dialogs/police-review-send-modal";
import { PoliceResponseTimelineDrawer } from "@/features/command-center/components/dispatch/dialogs/police-response-timeline-drawer";
import { PoliceCloseIncidentModal } from "@/features/command-center/components/dispatch/dialogs/police-close-incident-modal";
import { PoliceDutyOverviewModal } from "@/features/command-center/components/dispatch/dialogs/police-duty-overview-modal";
import { ReportMistakeDialog } from "@/features/command-center/components/dispatch/dialogs/report-mistake-dialog";
import { policeIncidentService } from "@/features/command-center/services/police-incident-service";
import type { PoliceIncident } from "@/contracts/police-incident-flow.types";
import { TacticalVoiceHud } from "@/features/voice-command/components/tactical-voice-hud";
import { useVoiceCommand } from "@/features/voice-command/context/voice-command-context";
import { useCommandCenter } from "@/features/command-center/hooks/use-command-center";
import { clientEnv } from "@/lib/env";
import { cn } from "@/lib/utils";
import { createAnalysisRegions } from "@/mock/analysis-map.mock";
import { vantageDataService } from "@/mock/vantage-data-service";
import type { DetailedZone } from "@/mock/vantage.mock";
import type { VantageGeographicModel } from "@/contracts/vantage-entities.types";
import { rankRegions } from "./analysis-map/region-search";

type VoiceHudDragState = {
  pointerId: number;
  startPointerX: number;
  startPointerY: number;
  startOffsetX: number;
  startOffsetY: number;
  minOffsetX: number;
  maxOffsetX: number;
  minOffsetY: number;
  maxOffsetY: number;
};

function DraggableVoiceHudBoundary({ children }: PropsWithChildren) {
  const hostRef = useRef<HTMLDivElement>(null);
  const hudRootRef = useRef<HTMLElement | null>(null);
  const dragStateRef = useRef<VoiceHudDragState | null>(null);
  const offsetRef = useRef({ x: 0, y: 0 });

  const applyOffset = (x: number, y: number) => {
    const hudRoot = hudRootRef.current;
    if (!hudRoot) return;

    offsetRef.current = { x, y };
    hudRoot.style.translate = `${x}px ${y}px`;
  };

  const keepHudInViewport = () => {
    const hudRoot = hudRootRef.current;
    if (!hudRoot) return;

    const rect = hudRoot.getBoundingClientRect();
    const correctionX = rect.left < 0
      ? -rect.left
      : rect.right > window.innerWidth
        ? window.innerWidth - rect.right
        : 0;
    const correctionY = rect.top < 0
      ? -rect.top
      : rect.bottom > window.innerHeight
        ? window.innerHeight - rect.bottom
        : 0;

    if (correctionX !== 0 || correctionY !== 0) {
      applyOffset(
        offsetRef.current.x + correctionX,
        offsetRef.current.y + correctionY,
      );
    }
  };

  useEffect(() => {
    const host = hostRef.current;
    const hudRoot = host?.querySelector<HTMLElement>(":scope > div");
    if (!hudRoot) return;

    hudRootRef.current = hudRoot;
    const previousTouchAction = hudRoot.style.touchAction;
    hudRoot.style.touchAction = "none";

    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(keepHudInViewport);
    resizeObserver?.observe(hudRoot);
    window.addEventListener("resize", keepHudInViewport);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", keepHudInViewport);
      hudRoot.style.touchAction = previousTouchAction;
      hudRootRef.current = null;
    };
  }, []);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const target = event.target;
    const hudRoot = hudRootRef.current;
    if (!(target instanceof Element) || !hudRoot || event.button !== 0) return;
    if (target.closest("button, input, textarea, select, a, [role='button'], [contenteditable='true']")) return;

    const rect = hudRoot.getBoundingClientRect();
    const { x, y } = offsetRef.current;
    dragStateRef.current = {
      pointerId: event.pointerId,
      startPointerX: event.clientX,
      startPointerY: event.clientY,
      startOffsetX: x,
      startOffsetY: y,
      minOffsetX: x - rect.left,
      maxOffsetX: x + window.innerWidth - rect.right,
      minOffsetY: y - rect.top,
      maxOffsetY: y + window.innerHeight - rect.bottom,
    };

    hudRoot.setPointerCapture(event.pointerId);
    hudRoot.style.cursor = "grabbing";
    hudRoot.style.userSelect = "none";
    event.preventDefault();
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId) return;

    const nextX = Math.min(
      dragState.maxOffsetX,
      Math.max(dragState.minOffsetX, dragState.startOffsetX + event.clientX - dragState.startPointerX),
    );
    const nextY = Math.min(
      dragState.maxOffsetY,
      Math.max(dragState.minOffsetY, dragState.startOffsetY + event.clientY - dragState.startPointerY),
    );
    applyOffset(nextX, nextY);
    event.preventDefault();
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const dragState = dragStateRef.current;
    const hudRoot = hudRootRef.current;
    if (!dragState || dragState.pointerId !== event.pointerId || !hudRoot) return;

    if (hudRoot.hasPointerCapture(event.pointerId)) {
      hudRoot.releasePointerCapture(event.pointerId);
    }
    hudRoot.style.removeProperty("cursor");
    hudRoot.style.removeProperty("user-select");
    dragStateRef.current = null;
  };

  return (
    <div
      ref={hostRef}
      style={{ display: "contents" }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
    >
      {children}
    </div>
  );
}

const initialLayers: DispatchLayerState = {
  crowd: true,
  traffic: true,
  cameras: false,
  hotels: false, // Default uncluttered view; togglable with 1 click
  hospitals: true,
  resources: true,
};

export function CommandCenterScreen() {
  const commandCenter = useCommandCenter();
  const [activeNav, setActiveNav] = useState<DispatchNavItem>("dashboard");
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [isBriefingOpen, setIsBriefingOpen] = useState(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const [isOtpRouteOpen, setIsOtpRouteOpen] = useState(false);
  const [activeOtpRoute, setActiveOtpRoute] = useState<ActiveOtpRoute | null>(null);

  const [selectedHorizon, setSelectedHorizon] = useState(0);
  const [layers, setLayers] = useState<DispatchLayerState>(initialLayers);
  const [simulatedCrowd, setSimulatedCrowd] = useState<number>(8000);
  const [antiHerdingActive, setAntiHerdingActive] = useState<boolean>(false);
  const [query, setQuery] = useState("");
  const [responsePlanOpen, setResponsePlanOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [geographicModel, setGeographicModel] = useState<VantageGeographicModel | undefined>(undefined);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [selectedPremisesZoneId, setSelectedPremisesZoneId] = useState<string | null>(null);

  // Police crowd safety flow states
  const [isPredictionMode, setIsPredictionMode] = useState(false);
  const [policeModalStep, setPoliceModalStep] = useState<
    "none" | "alert_detail" | "proof" | "suggested_plan" | "review_send" | "timeline" | "close_incident" | "duty_overview"
  >("none");
  const [activePoliceIncidentId, setActivePoliceIncidentId] = useState<string>("INC-2026-0924-A1");
  const [isMistakeDialogOpen, setIsMistakeDialogOpen] = useState(false);
  const [policeIncidents, setPoliceIncidents] = useState<PoliceIncident[]>(() => policeIncidentService.getIncidents());

  useEffect(() => {
    return policeIncidentService.subscribe(() => {
      setPoliceIncidents([...policeIncidentService.getIncidents()]);
    });
  }, []);

  const activePoliceIncident = useMemo(() => {
    return policeIncidents.find((inc) => inc.id === activePoliceIncidentId) || policeIncidents[0];
  }, [policeIncidents, activePoliceIncidentId]);

  // Synchronize dynamic geographic data with selected timeline simulation horizon (PRD §§ 22, 23)
  useEffect(() => {
    let isMounted = true;
    vantageDataService.getGeographicModel(selectedHorizon).then((model) => {
      if (isMounted) setGeographicModel(model);
    });
    return () => {
      isMounted = false;
    };
  }, [selectedHorizon]);

  const regions = useMemo(() => {
    if (commandCenter.status !== "ready") return [];
    return createAnalysisRegions(commandCenter.snapshot.zones);
  }, [commandCenter]);

  const searchResults = useMemo(() => rankRegions(query, regions).slice(0, 4), [query, regions]);

  const [notifications, setNotifications] = useState<AnalysisRegion[]>([]);
  const [hasShownNotifications, setHasShownNotifications] = useState(false);

  useEffect(() => {
    if (regions.length > 0 && !hasShownNotifications) {
      setHasShownNotifications(true);
      
      const criticalRegions = regions.filter(r => r.tier === 'critical' || r.tier === 'warning').slice(0, 3);
      if (criticalRegions.length === 0) criticalRegions.push(regions[0]);

      criticalRegions.forEach((region, idx) => {
        setTimeout(() => {
          setNotifications(prev => {
            if (prev.some(n => n.id === region.id)) return prev;
            return [...prev, region];
          });
          
          setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== region.id));
          }, 8000);
        }, 1500 + idx * 800);
      });
    }
  }, [regions, hasShownNotifications]);

  const selectRegion = (region: AnalysisRegion) => {
    setSelectedRegionId(region.id);
    setQuery("");
    setIsBriefingOpen(true);
  };

  const toggleLayer = (layer: DispatchLayerKey) => {
    setLayers((current) => ({ ...current, [layer]: !current[layer] }));
  };

  const handleApplyLayerPreset = (preset: "clean" | "medical" | "crowd" | "all") => {
    switch (preset) {
      case "clean":
        setLayers({
          crowd: true,
          traffic: true,
          cameras: false,
          hotels: false,
          hospitals: false,
          resources: false,
        });
        break;
      case "medical":
        setLayers({
          crowd: true,
          traffic: true,
          cameras: false,
          hotels: false,
          hospitals: true,
          resources: true,
        });
        break;
      case "crowd":
        setLayers({
          crowd: true,
          traffic: true,
          cameras: true,
          hotels: false,
          hospitals: false,
          resources: false,
        });
        break;
      case "all":
        setLayers({
          crowd: true,
          traffic: true,
          cameras: true,
          hotels: true,
          hospitals: true,
          resources: true,
        });
        break;
    }
  };

  const { registerActionHandler, registerUiStateProvider } = useVoiceCommand();

  useEffect(() => {
    registerUiStateProvider(() => ({
      activeNav,
      selectedRegionId,
      layers,
      selectedHorizon,
      isTimelineOpen,
      isBriefingOpen,
      responsePlanOpen,
    }));
  }, [activeNav, selectedRegionId, layers, selectedHorizon, isTimelineOpen, isBriefingOpen, responsePlanOpen, registerUiStateProvider]);

  useEffect(() => {
    const unregister = registerActionHandler((action) => {
      switch (action.type) {
        case "NAVIGATE_TAB":
          if (action.payload?.tab) setActiveNav(action.payload.tab);
          break;
        case "SELECT_ZONE":
          if (action.payload?.zoneId) {
            setSelectedRegionId(action.payload.zoneId);
            const matched = regions.find((r) => r.id === action.payload.zoneId);
            if (matched) {
              selectRegion(matched);
            }
          }
          break;
        case "TOGGLE_LAYER":
          if (action.payload?.layer) toggleLayer(action.payload.layer as DispatchLayerKey);
          break;
        case "SET_LAYERS":
          if (action.payload) setLayers((prev) => ({ ...prev, ...action.payload }));
          break;
        case "SET_HORIZON": {
          const mins = typeof action.payload === "number" ? action.payload : action.payload?.minutes;
          if (typeof mins === "number") setSelectedHorizon(mins);
          break;
        }
        case "SET_SEARCH":
          setQuery(action.payload?.query || "");
          break;
        case "TOGGLE_TIMELINE":
          setIsTimelineOpen(action.payload?.open ?? !isTimelineOpen);
          break;
        case "TOGGLE_BRIEFING":
          setIsBriefingOpen(action.payload?.open ?? !isBriefingOpen);
          break;
        case "OPEN_PLANNING_WIZARD":
          setResponsePlanOpen(true);
          break;
        case "OPEN_AUTH_PORTAL":
          setIsAuthOpen(true);
          break;
        case "RESET_VIEW":
          setActiveNav("dashboard");
          setSelectedRegionId(null);
          setLayers(initialLayers);
          setSelectedHorizon(0);
          setIsTimelineOpen(false);
          setIsBriefingOpen(false);
          setResponsePlanOpen(false);
          break;
      }
    });
    return unregister;
  }, [regions, isTimelineOpen, isBriefingOpen, registerActionHandler]);

  if (commandCenter.status === "unconfigured") {
    return (
      <main className="service-state">
        <AlertCircle size={22} aria-hidden="true" />
        <h1>Live service connection required</h1>
        <p>{commandCenter.message}</p>
      </main>
    );
  }

  const { snapshot } = commandCenter;
  const selectedZone = (selectedRegionId ? snapshot.zones.find((zone) => zone.id === selectedRegionId) : null) as DetailedZone | null;
  const selectedRegion = selectedRegionId ? regions.find((region) => region.id === selectedRegionId) : null;
  const visibility = toAnalysisLayerVisibility(layers);

  return (
    <div 
      className="dispatch-shell"
      style={{
        gridTemplateColumns: `${isNavOpen ? '74px' : '0px'} minmax(0, 1fr)`,
        gridTemplateRows: `minmax(0, 1fr) ${isTimelineOpen ? '88px' : '0px'}`,
        transition: 'grid-template-columns 200ms ease',
      }}
    >
      {isNavOpen ? (
        <div 
          className="dispatch-sidebar-wrapper"
          style={{ 
            gridColumn: 1,
            gridRow: '1 / -1',
            position: 'relative', 
            zIndex: 40, 
            background: 'var(--surface-ivory)',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '4px 0 20px rgba(0,0,0,0.06)',
          }}
        >
          <DispatchNavigation active={activeNav} onChange={setActiveNav} onOpenAuth={() => setIsAuthOpen(true)} />
          <button 
            suppressHydrationWarning 
            onClick={() => setIsNavOpen(false)} 
            aria-label="Hide navigation"
            title="Hide navigation"
            style={{ 
              position: 'absolute', 
              left: '80%', 
              top: '7%', 
              transform: 'translateY(-50%)', 
              zIndex: 100, 
              background: 'var(--surface-bone)', 
              color: 'var(--ink-charcoal)',
              padding: '5px', 
              borderRadius: '100%', 
              boxShadow: '2px 0 10px rgba(0,0,0,0.1)', 
              border: '1px solid rgba(0,0,0,0.08)',
              borderLeft: 'none',
              cursor: 'pointer', 
              fontWeight: 600, 
              fontSize: '11px', 
              writingMode: 'vertical-rl',
              letterSpacing: '0.04em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronLeftIcon size={16}/>
          </button>
        </div>
      ) : (
        <button suppressHydrationWarning 
          className="toggle-bar-btn toggle-bar-left" 
          onClick={() => setIsNavOpen(true)}
          aria-label="Show navigation"
          title="Show navigation"
          style={{ 
            position: 'absolute', 
            left: 0, 
            top: '7%', 
            transform: 'translateY(-50%)', 
            zIndex: 100, 
            background: 'var(--surface-bone)', 
            color: 'var(--ink-charcoal)',
            padding: '5px', 
            borderRadius: '0 50% 50% 0', 
            boxShadow: '2px 0 10px rgba(0,0,0,0.1)', 
            border: '1px solid rgba(0,0,0,0.08)',
            borderLeft: 'none',
            cursor: 'pointer', 
            fontWeight: 600, 
            fontSize: '11px', 
            writingMode: 'vertical-rl',
            letterSpacing: '0.04em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ChevronRightIcon size={16}/>
        </button>
      )}

      {activeNav === "dashboard" || activeNav === "monitor" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Operations Dashboard"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <OperationsDashboardView
            onOpenMap={() => setActiveNav("dashboard")}
            onOpenPlanResponse={(alertId) => {
              setResponsePlanOpen(true);
            }}
            onEmergencyPlanSent={() => {
              setResponsePlanOpen(false);
              setSelectedHorizon(60);
            }}
            onSelectAlertLocation={(zoneId) => {
              const query = zoneId.toLowerCase();
              const matched = regions.find(
                (r) =>
                  r.id.toLowerCase() === query ||
                  r.id.toLowerCase().includes(query) ||
                  query.includes(r.id.toLowerCase().replace("zone-", "")) ||
                  r.name.toLowerCase().includes(query) ||
                  query.includes(r.name.toLowerCase()) ||
                  r.aliases?.some((a) => query.includes(a.toLowerCase()) || a.toLowerCase().includes(query))
              );
              if (matched) {
                selectRegion(matched);
              }
            }}
            onToggleOtpRoute={() => setIsOtpRouteOpen((prev) => !prev)}
            isOtpRouteOpen={isOtpRouteOpen}
            mapLayers={layers}
            onToggleMapLayer={toggleLayer}
            onApplyLayerPreset={handleApplyLayerPreset}
            onSimulationChange={(crowd, antiHerding) => {
              setSimulatedCrowd(crowd);
              setAntiHerdingActive(antiHerding);
            }}
            onOpenPoliceIncident={(incidentId) => {
              setActivePoliceIncidentId(incidentId);
              setPoliceModalStep("alert_detail");
            }}
            onOpenDutyOverview={() => {
              setPoliceModalStep("duty_overview");
            }}
            onEnterPredictionMode={() => {
              setIsPredictionMode(true);
              setIsTimelineOpen(true);
              setSelectedHorizon(30);
            }}
            childrenMapPanel={
              <AnalysisMap
                regions={regions}
                selectedRegionId={selectedRegionId || undefined}
                onSelectRegion={selectRegion}
                mapStyleUrl={clientEnv.NEXT_PUBLIC_MAP_STYLE_URL}
                visibility={visibility}
                geographicModel={geographicModel}
                activeOtpRoute={activeOtpRoute}
                simulatedCrowd={simulatedCrowd}
                antiHerdingActive={antiHerdingActive}
              />
            }
          />
        </main>
      ) : activeNav === "premises" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Closed Facility Premises Viewer"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <ChunkErrorBoundary fallbackTitle="Premises Viewer Unavailable">
            <PremisesFloorPlanViewer
              targetZoneId={selectedPremisesZoneId || undefined}
              onPlanAiResponse={(zoneTitle, telemetry) => {
                setResponsePlanOpen(true);
              }}
              onEmergencyPlanSent={() => {
                setResponsePlanOpen(false);
                setSelectedHorizon(60);
              }}
              onOpenPoliceIncident={(incidentId) => {
                setActivePoliceIncidentId(incidentId);
                setPoliceModalStep("alert_detail");
              }}
              onOpenPoliceProof={(incidentId) => {
                setActivePoliceIncidentId(incidentId);
                setPoliceModalStep("proof");
              }}
              onReportMistake={(incidentId) => {
                setActivePoliceIncidentId(incidentId);
                setIsMistakeDialogOpen(true);
              }}
            />
          </ChunkErrorBoundary>
        </main>
      ) : activeNav === "incidents" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Incident and Tactical Directive Execution"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <ChunkErrorBoundary fallbackTitle="Incident Execution Console Unavailable">
            <IncidentExecutionConsole
              onOpenAiPlanner={() => setResponsePlanOpen(true)}
              onOpenMap={() => setActiveNav("dashboard")}
              onOpenReport={() => setActiveNav("reports")}
            />
          </ChunkErrorBoundary>
        </main>
      ) : activeNav === "alerts" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Unified Early Warning Alerts"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <ChunkErrorBoundary fallbackTitle="Unified Alert Center Unavailable">
            <UnifiedAlertCenter
              onPlanAiResponse={() => setResponsePlanOpen(true)}
              onLocateMap={(alert) => {
                if (alert?.location) {
                  const locLower = alert.location.toLowerCase();
                  const isIndoor =
                    alert.domain === "private" ||
                    /hospital|apollo|triage|deck|ambulance|corridor|icu|ward|gate|turnstile/i.test(locLower);

                  if (isIndoor) {
                    const zoneTarget =
                      locLower.includes("triage")
                        ? "zone-triage-lobby"
                        : locLower.includes("icu")
                        ? "zone-icu-corridor"
                        : "zone-amb-bay";
                    setSelectedPremisesZoneId(zoneTarget);
                    setActiveNav("premises");
                    return;
                  }

                  const queryText = locLower;
                  const matched = regions.find(
                    (r) =>
                      r.id.toLowerCase().includes(queryText) ||
                      queryText.includes(r.id.toLowerCase().replace("zone-", "")) ||
                      r.name.toLowerCase().includes(queryText) ||
                      queryText.includes(r.name.toLowerCase()) ||
                      r.aliases?.some((a) => queryText.includes(a.toLowerCase()))
                  );
                  if (matched) {
                    selectRegion(matched);
                  }
                }
                setActiveNav("dashboard");
              }}
            />
          </ChunkErrorBoundary>
        </main>
      ) : activeNav === "history" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Operational Incident Replay and Learning"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <ChunkErrorBoundary fallbackTitle="Historical Replay Console Unavailable">
            <HistoricalReplayConsole
              onOpenReport={(reportId) => {
                setSelectedReportId(reportId);
                setActiveNav("reports");
              }}
            />
          </ChunkErrorBoundary>
        </main>
      ) : activeNav === "reports" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Audit and Compliance Reports"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <ChunkErrorBoundary fallbackTitle="Incident Report Viewer Unavailable">
            <IncidentReportViewer
              initialReportId={selectedReportId || undefined}
              onNavigateHistory={() => setActiveNav("history")}
            />
          </ChunkErrorBoundary>
        </main>
      ) : activeNav === "assets" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Asset and CCTV Registry"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <ChunkErrorBoundary fallbackTitle="Asset Management Console Unavailable">
            <AssetManagementConsole />
          </ChunkErrorBoundary>
        </main>
      ) : activeNav === "resources" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Workforce, Fleet and Resource Dispatch"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <ChunkErrorBoundary fallbackTitle="Resource Management Console Unavailable">
            <ResourceManagementConsole
              onLocateSector={(zoneId) => {
                const matched = regions.find((r) => r.id === zoneId);
                if (matched) selectRegion(matched);
                setActiveNav("dashboard");
              }}
            />
          </ChunkErrorBoundary>
        </main>
      ) : activeNav === "settings" ? (
        <main
          className="dispatch-workspace"
          data-testid="dispatch-workspace"
          aria-label="Organization Administration and Governance"
          style={{ gridColumn: 2, gridRow: 1, position: "relative", width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
        >
          <ChunkErrorBoundary fallbackTitle="Administration Console Unavailable">
            <OrganizationAdminConsole />
          </ChunkErrorBoundary>
        </main>
      ) : (
        <main className="dispatch-workspace" data-testid="dispatch-workspace" aria-label="City map surface" style={{ gridColumn: 2, gridRow: 1, position: 'relative', width: '100%', height: '100%', minWidth: 0, minHeight: 0 }}>
          <div className="dispatch-map-stage" data-testid="dispatch-map-stage">
            <AnalysisMap
              regions={regions}
              selectedRegionId={selectedRegionId || undefined}
              onSelectRegion={selectRegion}
              mapStyleUrl={clientEnv.NEXT_PUBLIC_MAP_STYLE_URL}
              visibility={visibility}
              geographicModel={geographicModel}
              activeOtpRoute={activeOtpRoute}
            />
          
          <div className="floating-kpis" style={{ position: 'absolute', top: '24px', right: '24px', zIndex: 50, display: 'flex', gap: '16px', alignItems: 'flex-start', pointerEvents: 'none' }}>
            <motion.div 
              drag 
              dragMomentum={false}
              className="floating-search" 
              style={{ pointerEvents: 'auto', cursor: 'grab', background: 'rgba(251, 250, 246, 0.65)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', border: '1px solid rgba(0,0,0,0.06)', borderRadius: '24px', padding: '10px 16px', boxShadow: '0 8px 32px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)', width: '300px', position: 'relative' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Search size={16} style={{ color: 'var(--ink-muted)' }} />
                <input suppressHydrationWarning 
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search regions..."
                  style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', color: 'var(--ink-charcoal)', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif', fontSize: '14px', fontWeight: 500 }}
                />
                {query && <button suppressHydrationWarning onClick={() => setQuery("")} style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}><X size={16}/></button>}
              </div>
              {query && searchResults.length > 0 && (
                <div className="floating-search-results" style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, right: 0, background: 'rgba(251, 250, 246, 0.85)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', borderRadius: '16px', boxShadow: '0 12px 40px rgba(0,0,0,0.15)', overflow: 'hidden', border: '1px solid rgba(0,0,0,0.06)' }}>
                  {searchResults.map(region => (
                    <button suppressHydrationWarning 
                      key={region.id} 
                      onClick={() => selectRegion(region)}
                      style={{ width: '100%', padding: '12px 16px', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid rgba(0,0,0,0.04)', background: 'transparent', borderLeft: 'none', borderRight: 'none', borderTop: 'none', cursor: 'pointer', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
                    >
                      <MapPin size={14} style={{ color: 'var(--ink-muted)' }} />
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--ink-charcoal)', fontSize: '14px' }}>{region.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--ink-muted)', marginTop: '2px' }}>{region.tier} • Pressure {region.pressureIndex}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </motion.div>

            <motion.div 
              drag 
              dragMomentum={false}
              className="floating-time" 
              style={{ pointerEvents: 'auto', cursor: 'grab', background: 'rgba(251, 250, 246, 0.65)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', border: '1px solid rgba(0,0,0,0.06)', borderRadius: '24px', padding: '8px 16px', boxShadow: '0 8px 32px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)', display: 'flex', alignItems: 'center', gap: '10px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif', fontWeight: 600, fontSize: '13px', color: 'var(--ink-charcoal)' }}
            >
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setIsAuthOpen(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'inherit',
                  font: 'inherit',
                  padding: 0,
                }}
                title="Identity & Access Gateway"
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '20px', height: '20px', borderRadius: '50%', background: 'var(--action-orange, #F45B13)', color: '#fff', fontSize: '10px', fontWeight: 800 }}>
                  V
                </span>
                <span style={{ fontSize: '12px', fontWeight: 700 }}>Portal</span>
              </button>
              <div style={{ width: 1, height: 14, background: 'rgba(0,0,0,0.1)' }}></div>
              <span style={{ color: '#FF9F0A', display: 'flex', alignItems: 'center' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#FF9F0A', marginRight: 6 }}></div>
                Live
              </span>
              <span style={{ opacity: 0.85, fontWeight: 500 }}>14:37 IST</span>
              <div style={{ width: 1, height: 14, background: 'rgba(0,0,0,0.1)' }}></div>
              <Bell size={15} style={{ color: 'var(--ink-muted)' }} />
            </motion.div>
          </div>

          <div className="mac-notifications" style={{ position: 'absolute', top: '80px', right: '24px', zIndex: 1000, display: 'flex', flexDirection: 'column', gap: '12px', pointerEvents: 'none' }}>
            {notifications.map(region => (
              <motion.div 
                drag
                dragMomentum={false}
                key={region.id}
                style={{
                  pointerEvents: 'auto',
                  animation: 'slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                  background: 'rgba(251, 250, 246, 0.65)',
                  backdropFilter: 'blur(24px)',
                  WebkitBackdropFilter: 'blur(24px)',
                  border: '1px solid rgba(0,0,0,0.06)',
                  borderRadius: '20px',
                  padding: '16px 20px',
                  width: '340px',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.12), 0 1px 3px rgba(0,0,0,0.04)',
                  cursor: 'grab',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif'
                }}
                onClick={() => {
                  selectRegion(region);
                  setNotifications(prev => prev.filter(n => n.id !== region.id));
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: 24, height: 24, borderRadius: '6px', background: 'var(--action-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(255, 159, 10, 0.3)' }}>
                      <AlertCircle size={15} color="white" />
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ink-charcoal)', opacity: 0.9, letterSpacing: '0.02em' }}>VANTAGE ALERT</span>
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--ink-muted)', fontWeight: 500 }}>now</span>
                </div>
                <div style={{ paddingLeft: '34px' }}>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: 650, color: 'var(--ink-charcoal)' }}>{region.name}</h4>
                  <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--ink-muted)', lineHeight: 1.45, fontWeight: 500 }}>
                    {region.tier === 'critical' ? 'Critical congestion detected.' : 'Elevated traffic density detected.'} Click to view corridor briefing.
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {isControlsOpen ? (
            <>
              <motion.div
                drag
                dragMomentum={false}
                style={{
                  position: 'absolute',
                  bottom: '24px',
                  left: '24px',
                  zIndex: 100,
                  background: 'rgba(251, 250, 246, 0.65)',
                  backdropFilter: 'blur(24px)',
                  WebkitBackdropFilter: 'blur(24px)',
                  border: '1px solid rgba(0,0,0,0.06)',
                  borderRadius: '24px',
                  padding: '24px',
                  width: '380px',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.12), 0 1px 3px rgba(0,0,0,0.04)',
                  cursor: 'grab',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: 'var(--ink-charcoal)' }}>Traffic Command</h3>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--ink-muted)', fontWeight: 500 }}>Live monitored arterial corridors</p>
                  </div>
                  <button suppressHydrationWarning onClick={() => setIsControlsOpen(false)} style={{ background: 'var(--surface-bone)', border: '1px solid rgba(0,0,0,0.05)', borderRadius: '50%', cursor: 'pointer', padding: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <X size={14} style={{ color: 'var(--ink-charcoal)' }}/>
                  </button>
                </div>

                <div role="region" aria-label="Monitored zones" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {snapshot.zones.map((zone) => (
                    <button suppressHydrationWarning
                      key={zone.id}
                      type="button"
                      className={cn("map-zone-button", zone.id === selectedRegionId && "map-zone-button--active")}
                      aria-pressed={zone.id === selectedRegionId}
                      onClick={() => {
                        const region = regions.find((item) => item.id === zone.id);
                        if (region) selectRegion(region);
                      }}
                      style={{ 
                        padding: '8px 14px', 
                        borderRadius: '20px', 
                        border: zone.id === selectedRegionId ? 'none' : '1px solid rgba(0,0,0,0.06)', 
                        background: zone.id === selectedRegionId ? 'var(--action-orange)' : 'rgba(255,255,255,0.4)', 
                        color: zone.id === selectedRegionId ? '#fff' : 'var(--ink-charcoal)', 
                        cursor: 'pointer', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '8px', 
                        fontSize: '13px', 
                        fontWeight: 600,
                        boxShadow: zone.id === selectedRegionId ? '0 4px 12px rgba(255, 159, 10, 0.3)' : 'none'
                      }}
                    >
                      <span className={`zone-status zone-status--${zone.tier}`} aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: zone.tier === 'critical' ? '#FF3B30' : zone.tier === 'warning' ? '#FF9F0A' : '#34C759' }} />
                      <span>{zone.name}</span>
                    </button>
                  ))}
                </div>
              </motion.div>

              <motion.div
                drag
                dragMomentum={false}
                initial={{ x: "-50%", y: "-50%" }}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  zIndex: 100,
                  background: 'rgba(251, 250, 246, 0.65)',
                  backdropFilter: 'blur(24px)',
                  WebkitBackdropFilter: 'blur(24px)',
                  border: '1px solid rgba(0,0,0,0.06)',
                  borderRadius: '24px',
                  padding: '6px 12px',
                  boxShadow: '0 12px 40px rgba(0,0,0,0.12), 0 1px 3px rgba(0,0,0,0.04)',
                  cursor: 'grab',
                  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif'
                }}
              >
                <MapLayerControl layers={layers} onToggle={toggleLayer} />
              </motion.div>
            </>
          ) : (
            <motion.button suppressHydrationWarning 
              drag
              dragMomentum={false}
              onClick={() => setIsControlsOpen(true)}
              style={{ position: 'absolute', top: '24px', left: '24px', zIndex: 100, background: 'rgba(251, 250, 246, 0.65)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)', border: '1px solid rgba(0,0,0,0.06)', padding: '10px 18px', borderRadius: '24px', boxShadow: '0 8px 32px rgba(0,0,0,0.08)', cursor: 'grab', fontWeight: 600, fontSize: '13.5px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif', color: 'var(--ink-charcoal)', display: 'flex', alignItems: 'center', gap: '8px' }}
            >
              <AlertCircle size={16} style={{ color: 'var(--action-orange)' }} />
              Show Controls
            </motion.button>
          )}

          {/* OTP2 Multimodal Evacuation & Routing Launcher */}
          <motion.button
            suppressHydrationWarning
            drag
            dragMomentum={false}
            onClick={() => setIsOtpRouteOpen((prev) => !prev)}
            style={{
              position: 'absolute',
              top: '24px',
              left: isControlsOpen ? '324px' : '176px',
              zIndex: 100,
              background: isOtpRouteOpen ? 'linear-gradient(135deg, #0090FF, #00C6FF)' : 'rgba(251, 250, 246, 0.75)',
              color: isOtpRouteOpen ? '#FFFFFF' : 'var(--ink-charcoal)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid rgba(0,0,0,0.08)',
              padding: '10px 18px',
              borderRadius: '24px',
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '13.5px',
              fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Navigation size={16} style={{ color: isOtpRouteOpen ? '#FFFFFF' : '#0090FF' }} />
            {isOtpRouteOpen ? "Close OTP2 Routing" : "OTP2 Route & Evacuation"}
          </motion.button>

          {!isBriefingOpen && selectedRegion && (
            <button
              type="button"
              className="open-briefing"
              onClick={() => setIsBriefingOpen(true)}
              aria-label="Open incident briefing"
            >
              <MapPin size={16} aria-hidden="true" />
              <span>{selectedRegion.name}</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </main>
      )}


      {/* Prediction Mode Top Banner */}
      {isPredictionMode && (
        <div
          style={{
            position: "fixed",
            top: "16px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 1000,
            background: "linear-gradient(135deg, #1E293B 0%, #0F172A 100%)",
            color: "#FFFFFF",
            padding: "10px 20px",
            borderRadius: "14px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.35), 0 0 0 1px rgba(244, 91, 19, 0.4)",
            display: "flex",
            alignItems: "center",
            gap: "16px",
            maxWidth: "90vw",
            backdropFilter: "blur(16px)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                background: "var(--action-orange, #F45B13)",
                color: "#FFFFFF",
                padding: "3px 9px",
                borderRadius: "6px",
                fontWeight: 800,
                fontSize: "11px",
                letterSpacing: "0.04em",
                textTransform: "uppercase",
              }}
            >
              Surge Forecast (Estimate)
            </span>
            <span style={{ fontSize: "13px", fontWeight: 500, color: "#E2E8F0" }}>
              Simulating traffic flow for <strong>+{selectedHorizon} minutes</strong>. Subject to operator approval.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsPredictionMode(false);
              setIsTimelineOpen(false);
              setSelectedHorizon(0);
            }}
            style={{
              background: "rgba(255, 255, 255, 0.12)",
              color: "#FFFFFF",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              borderRadius: "8px",
              padding: "5px 12px",
              fontWeight: 700,
              fontSize: "12px",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            Exit to Live Mode
          </button>
        </div>
      )}

      {/* Timeline docked ONLY during Prediction Mode */}
      {isPredictionMode && (
        <div style={{ position: "relative", gridColumn: "2 / -1", gridRow: 2, zIndex: 40 }}>
          <ForecastTimeline
            horizons={snapshot.timelineHorizons}
            selectedMinutes={selectedHorizon}
            onSelect={setSelectedHorizon}
          />
        </div>
      )}

      {responsePlanOpen && (
        <ConversationalAiPlanningModal
          zoneId={selectedZone?.id ?? "zone-ramkund"}
          zoneName={selectedZone?.name ?? "Dadar TT Circle (Arterial Core)"}
          initialTelemetrySummary={
            selectedZone
              ? `Congestion Index ${selectedZone.pressureIndex}/100 — Status: ${selectedZone.tier.toUpperCase()}`
              : "Dadar TT Southbound Arterial Bottleneck (V/C 0.99)"
          }
          onClose={() => setResponsePlanOpen(false)}
          onAuthorizePlan={() => {
            setResponsePlanOpen(false);
            setSelectedHorizon(60);
          }}
        />
      )}

      {isAuthOpen && (
        <AuthPortalDialog
          isOpen={isAuthOpen}
          onClose={() => setIsAuthOpen(false)}
        />
      )}

      {/* OTP2 Multimodal Route Planner Modal (Global Surface) */}
      {isOtpRouteOpen && (
        <OtpRoutePlanner
          onRouteCalculated={(route) => setActiveOtpRoute(route)}
          onClose={() => setIsOtpRouteOpen(false)}
          defaultOriginId={selectedRegionId === "zone-panchavati" ? "loc-panchavati" : "loc-ramkund"}
        />
      )}

      {(commandCenter.snapshot?.provenance === "synthetic" || clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) && (
        <aside
          role="status"
          aria-label="Synthetic scenario active"
          className="synthetic-scenario-badge"
          style={{
            position: "fixed",
            bottom: "12px",
            left: isNavOpen ? "86px" : "12px",
            zIndex: 50,
            background: "var(--surface-bone)",
            border: "1px solid var(--surface-putty)",
            borderRadius: "4px",
            padding: "4px 8px",
            fontSize: "11px",
            fontWeight: 600,
            color: "var(--ink-muted)",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: "var(--readout-amber)",
            }}
          />
          Synthetic scenario
        </aside>
      )}

      {/* S3: Alert Detail Modal */}
      {policeModalStep === "alert_detail" && activePoliceIncident && (
        <PoliceAlertDetailModal
          incident={activePoliceIncident}
          onClose={() => setPoliceModalStep("none")}
          onOpenProof={() => setPoliceModalStep("proof")}
          onOpenSuggestedPlan={() => setPoliceModalStep("suggested_plan")}
        />
      )}

      {/* S4: Proof / Evidence Modal */}
      {policeModalStep === "proof" && activePoliceIncident && (
        <PoliceProofModal
          incident={activePoliceIncident}
          onClose={() => setPoliceModalStep("none")}
          onBackToAlert={() => setPoliceModalStep("alert_detail")}
          onOpenSuggestedPlan={() => setPoliceModalStep("suggested_plan")}
        />
      )}

      {/* S5: Suggested Plan Drawer */}
      {policeModalStep === "suggested_plan" && activePoliceIncident && (
        <PoliceSuggestedPlanDrawer
          incident={activePoliceIncident}
          onClose={() => setPoliceModalStep("none")}
          onBackToAlert={() => setPoliceModalStep("alert_detail")}
          onOpenReviewSend={() => setPoliceModalStep("review_send")}
        />
      )}

      {/* S6: Review & Send Modal */}
      {policeModalStep === "review_send" && activePoliceIncident && (
        <PoliceReviewSendModal
          incident={activePoliceIncident}
          onClose={() => setPoliceModalStep("none")}
          onBackToPlan={() => setPoliceModalStep("suggested_plan")}
          onOrderSent={() => {
            setPoliceModalStep("timeline");
          }}
        />
      )}

      {/* S7: Response Timeline Drawer */}
      {policeModalStep === "timeline" && activePoliceIncident && (
        <PoliceResponseTimelineDrawer
          incident={activePoliceIncident}
          onClose={() => setPoliceModalStep("none")}
          onBackToAlert={() => setPoliceModalStep("alert_detail")}
          onChangePlan={() => setPoliceModalStep("suggested_plan")}
          onOpenCloseIncident={() => setPoliceModalStep("close_incident")}
        />
      )}

      {/* S8: Close Incident Modal */}
      {policeModalStep === "close_incident" && activePoliceIncident && (
        <PoliceCloseIncidentModal
          incident={activePoliceIncident}
          onClose={() => setPoliceModalStep("none")}
          onBackToResponse={() => setPoliceModalStep("timeline")}
          onIncidentClosed={() => {
            setPoliceModalStep("none");
          }}
        />
      )}

      {/* S14: Duty Overview Summary Modal */}
      {policeModalStep === "duty_overview" && (
        <PoliceDutyOverviewModal
          onClose={() => setPoliceModalStep("none")}
          onSelectAlert={(incident: PoliceIncident) => {
            setActivePoliceIncidentId(incident.id);
            setPoliceModalStep("alert_detail");
          }}
          onOpenPremises={() => {
            setActiveNav("premises");
            setPoliceModalStep("none");
          }}
          onOpenFullMap={() => {
            setActiveNav("dashboard");
            setPoliceModalStep("none");
          }}
        />
      )}

      {/* Ground Correction Dialog */}
      {isMistakeDialogOpen && activePoliceIncident && (
        <ReportMistakeDialog
          incidentId={activePoliceIncident.id}
          placeName={activePoliceIncident.placeName}
          onClose={() => setIsMistakeDialogOpen(false)}
        />
      )}

      <DraggableVoiceHudBoundary>
        <TacticalVoiceHud />
      </DraggableVoiceHudBoundary>
    </div>
  );
}
