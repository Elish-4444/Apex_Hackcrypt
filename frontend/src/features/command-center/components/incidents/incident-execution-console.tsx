"use client";

import { useState, useEffect, useCallback } from "react";
import { clientEnv } from "@/lib/env";
import { vantageApiClient } from "@/services/api-client";
import { AlertDiagnosticModal } from "../alerts/alert-diagnostic-modal";
import type { OperationalAlert } from "../alerts/unified-alert-center";
import {
  ShieldAlert,
  Flame,
  Radio,
  Clock,
  CheckCircle2,
  Circle,
  Car,
  Bus,
  Activity,
  Layers,
  Sparkles,
  TrendingDown,
  ChevronRight,
  FileCheck2,
  AlertTriangle,
} from "lucide-react";
export type AgencyDirective = {
  id: string;
  agency: "police" | "traffic" | "transit" | "medical";
  callsign: string;
  frequency: string;
  leadUnit: string;
  unitCount: number;
  location: string;
  action: string;
  status: "pending" | "dispatched" | "en-route" | "staged" | "executing" | "secured";
  milestoneChecked: boolean;
  timestamp: string;
};

export type ActiveIncident = {
  id: string;
  title: string;
  zone: string;
  severity: "critical" | "warning" | "moderate";
  crowdCount: number;
  peakDensity: number;
  startTime: string;
  status: "Active Deployment" | "Containment Ongoing" | "Dispersal Underway";
  selectedStrategy: string;
  directives: AgencyDirective[];
};

const initialIncidents: ActiveIncident[] = [
  {
    id: "INC-2026-0924-A1",
    title: "Ramkund Sacred Basin Surge & Chokepoint",
    zone: "Ramkund Sacred Basin (Sector 1-4)",
    severity: "critical",
    crowdCount: 18400,
    peakDensity: 6.8,
    startTime: "20:45 IST",
    status: "Active Deployment",
    selectedStrategy: "Radial Surge Dispersal & Laxman Jhula Bypass",
    directives: [
      {
        id: "DIR-P101",
        agency: "police",
        callsign: "EAGLE-1",
        frequency: "156.800 MHz (Tactical VHF)",
        leadUnit: "RAF Batt. 4",
        unitCount: 45,
        location: "Laxman Jhula & Tapovan Footbridge",
        action: "Establish 4-tier barricade cordon; enforce one-way counter-clockwise flow into Tapovan egress",
        status: "executing",
        milestoneChecked: true,
        timestamp: "20:52 IST",
      },
      {
        id: "DIR-P102",
        agency: "police",
        callsign: "PANTHER-3",
        frequency: "156.825 MHz",
        leadUnit: "City Traffic Police Reserve",
        unitCount: 28,
        location: "Panchavati Temple Archway Choke",
        action: "Deploy 12 static megaphone marshals to direct ingress crowd away from river steps",
        status: "staged",
        milestoneChecked: true,
        timestamp: "20:58 IST",
      },
      {
        id: "DIR-T201",
        agency: "traffic",
        callsign: "TRAFFIC-CONTROL",
        frequency: "412.150 MHz",
        leadUnit: "TPD Division North",
        unitCount: 18,
        location: "Panchavati Main Arterial & Old Agra Rd",
        action: "Force signal hold (90s Red on inward lanes); divert non-emergency traffic to Outer Ring Bypass",
        status: "executing",
        milestoneChecked: true,
        timestamp: "20:55 IST",
      },
      {
        id: "DIR-TR301",
        agency: "transit",
        callsign: "MSRTC-STAGE",
        frequency: "Fleet Channel 4",
        leadUnit: "MSRTC City Bus Command",
        unitCount: 24,
        location: "Tapovan Open Depot",
        action: "Stage 24 electric shuttle buses to provide immediate free return loops to Nashik Road Railway",
        status: "en-route",
        milestoneChecked: false,
        timestamp: "21:05 IST",
      },
      {
        id: "DIR-M401",
        agency: "medical",
        callsign: "MEDIC-CORRIDOR-1",
        frequency: "EMS Priority 108",
        leadUnit: "Civil Hospital & Apollo Trauma",
        unitCount: 8,
        location: "Subhash Bridge - District Hospital Link",
        action: "Lock dedicated Green Corridor; reserve 25 priority buffer trauma beds at Apollo Specialty",
        status: "secured",
        milestoneChecked: true,
        timestamp: "20:50 IST",
      },
    ],
  },
  {
    id: "INC-2026-0924-B4",
    title: "Nashik Road Railway Station Ingress Congestion",
    zone: "Nashik Road Concourse & FOB 2",
    severity: "warning",
    crowdCount: 11200,
    peakDensity: 4.6,
    startTime: "21:10 IST",
    status: "Containment Ongoing",
    selectedStrategy: "Staggered Platform Turnstile Metering",
    directives: [
      {
        id: "DIR-P201",
        agency: "police",
        callsign: "RPF-CENTRAL",
        frequency: "Rail Tactical 1",
        leadUnit: "Railway Protection Force",
        unitCount: 30,
        location: "Platform 1 & Main Concourse",
        action: "Station personnel at foot overbridges to prevent cross-flow collisions",
        status: "executing",
        milestoneChecked: true,
        timestamp: "21:14 IST",
      },
      {
        id: "DIR-TR302",
        agency: "transit",
        callsign: "METRO-INGRESS",
        frequency: "Station Master Dispatch",
        leadUnit: "Turnstile Automation Desk",
        unitCount: 6,
        location: "Main Entry Turnstile Gates A-H",
        action: "Throttle ticket gate throughput to 45 passengers/min to avoid concourse crush",
        status: "dispatched",
        milestoneChecked: false,
        timestamp: "21:18 IST",
      },
    ],
  },
  {
    id: "INC-2026-0924-C2",
    title: "Apollo Hospital Emergency Ambulance Bay Choke",
    zone: "Apollo Health Campus — Ingress Bay",
    severity: "warning",
    crowdCount: 1400,
    peakDensity: 3.8,
    startTime: "21:22 IST",
    status: "Active Deployment",
    selectedStrategy: "Ambulance Bay Security Cordon & Visitor Diversion",
    directives: [
      {
        id: "DIR-M402",
        agency: "medical",
        callsign: "APOLLO-MARSHAL-1",
        frequency: "Internal Security 458.0",
        leadUnit: "Campus Security & Triage",
        unitCount: 14,
        location: "Ambulance Entry Gate 2",
        action: "Clear unauthorized visitor vehicles; maintain 100% barrier-free route for incoming trauma ambulances",
        status: "executing",
        milestoneChecked: true,
        timestamp: "21:25 IST",
      },
    ],
  },
];

const strategyScorecard = [
  {
    id: "strat-1",
    name: "Strategy Alpha: Radial Surge Dispersal",
    badge: "Selected & Active",
    highlight: true,
    densityDrop: "-44% in 35 min",
    evacuationTime: "38 minutes",
    forceCost: "95 personnel",
    frictionIndex: "Low (Passive diversions)",
    arterialHold: "90s pulse hold on Outer Ring",
  },
  {
    id: "strat-2",
    name: "Strategy Beta: Concentric Static Containment",
    badge: "Alternative Option",
    highlight: false,
    densityDrop: "-18% in 60 min",
    evacuationTime: "75 minutes",
    forceCost: "160 personnel",
    frictionIndex: "High (Full perimeter lock)",
    arterialHold: "Indefinite closure of Bridge",
  },
  {
    id: "strat-3",
    name: "Strategy Gamma: Transit Flush & Staging",
    badge: "Rapid Evacuation",
    highlight: false,
    densityDrop: "-32% in 45 min",
    evacuationTime: "50 minutes",
    forceCost: "70 personnel + 30 buses",
    frictionIndex: "Moderate (Queueing at bus depot)",
    arterialHold: "Dedicated express bus corridor",
  },
];

function normalizeDirective(dir: Partial<AgencyDirective> & Record<string, unknown>, index: number): AgencyDirective {
  const agencyVal = dir?.agency;
  const agency: AgencyDirective["agency"] =
    agencyVal === "police" || agencyVal === "traffic" || agencyVal === "transit" || agencyVal === "medical"
      ? agencyVal
      : "police";

  const statusVal = dir?.status;
  const status: AgencyDirective["status"] =
    statusVal && ["pending", "dispatched", "en-route", "staged", "executing", "secured"].includes(statusVal as string)
      ? (statusVal as AgencyDirective["status"])
      : "dispatched";

  return {
    id: String(dir?.id || `DIR-${index + 1}`),
    agency,
    callsign: String(dir?.callsign || `${agency.toUpperCase()}-UNIT-${index + 1}`),
    frequency: String(dir?.frequency || "Tactical VHF Channel"),
    leadUnit: String(dir?.leadUnit || dir?.lead_unit || "Field Command Unit"),
    unitCount: typeof dir?.unitCount === "number" && !isNaN(dir.unitCount)
      ? dir.unitCount
      : typeof dir?.unit_count === "number" && !isNaN(dir.unit_count)
      ? dir.unit_count
      : 12,
    location: String(dir?.location || "Designated Sector Area"),
    action: String(dir?.action || "Execute assigned protocol"),
    status,
    milestoneChecked: Boolean(dir?.milestoneChecked ?? dir?.milestone_checked ?? false),
    timestamp: String(dir?.timestamp || "Active"),
  };
}

function normalizeIncident(inc: Partial<ActiveIncident> & Record<string, unknown>, index: number): ActiveIncident {
  const rawDirectives = Array.isArray(inc?.directives) ? inc.directives : [];
  const severityVal = inc?.severity;
  const severity: ActiveIncident["severity"] =
    severityVal === "critical" || severityVal === "warning" || severityVal === "moderate"
      ? severityVal
      : "warning";

  const statusVal = inc?.status;
  const status: ActiveIncident["status"] =
    statusVal === "Containment Ongoing" || statusVal === "Dispersal Underway"
      ? statusVal
      : "Active Deployment";

  return {
    id: String(inc?.id || `INC-${index + 1}`),
    title: String(inc?.title || "Active Incident"),
    zone: String(inc?.zone || (typeof inc?.zoneId === "string" ? inc.zoneId : "Sacred Basin Sector")),
    severity,
    crowdCount: typeof inc?.crowdCount === "number"
      ? inc.crowdCount
      : typeof inc?.crowd_count === "number"
      ? inc.crowd_count
      : 14500,
    peakDensity: typeof inc?.peakDensity === "number"
      ? inc.peakDensity
      : typeof inc?.peak_density === "number"
      ? inc.peak_density
      : 5.2,
    startTime: String(inc?.startTime || inc?.start_time || inc?.timestamp || "20:45 IST"),
    status,
    selectedStrategy: String(inc?.selectedStrategy || inc?.selected_strategy || "Radial Surge Dispersal & Tactical Hold"),
    directives: rawDirectives.map((d: any, i: number) => normalizeDirective(d, i)),
  };
}

type IncidentExecutionConsoleProps = {
  onOpenAiPlanner?: (zoneName: string) => void;
  onOpenMap?: () => void;
  onOpenReport?: () => void;
};

export function IncidentExecutionConsole({
  onOpenAiPlanner,
  onOpenMap,
  onOpenReport,
}: IncidentExecutionConsoleProps) {
  const [incidents, setIncidents] = useState<ActiveIncident[]>(() =>
    clientEnv.NEXT_PUBLIC_USE_MOCK_DATA ? initialIncidents.map(normalizeIncident) : []
  );
  const [isLoading, setIsLoading] = useState<boolean>(!clientEnv.NEXT_PUBLIC_USE_MOCK_DATA);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>("INC-2026-0924-A1");
  const [showScorecard, setShowScorecard] = useState(false);
  const [agencyFilter, setAgencyFilter] = useState<"all" | "police" | "traffic" | "transit" | "medical">("all");
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false);

  const fetchIncidents = useCallback(() => {
    if (clientEnv.NEXT_PUBLIC_USE_MOCK_DATA) return;
    setIsLoading(true);
    setErrorMessage(null);
    vantageApiClient.incidents.getAll()
      .then((data) => {
        if (Array.isArray(data)) {
          const normalized = data.map((item, idx) => normalizeIncident(item as any, idx));
          setIncidents(normalized);
          setSelectedIncidentId((prevId) => {
            if (normalized.length > 0 && !normalized.some((inc) => inc.id === prevId)) {
              return normalized[0].id;
            }
            return prevId;
          });
        }
      })
      .catch((err: unknown) => {
        setErrorMessage(
          err instanceof Error
            ? `Live incident data unavailable: ${err.message}`
            : "Live incident data unavailable"
        );
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const currentIncident: ActiveIncident | undefined =
    incidents.find((inc) => inc.id === selectedIncidentId) ?? incidents[0];

  const safeDirectives = Array.isArray(currentIncident?.directives) ? currentIncident.directives : [];

  const toggleDirectiveMilestone = (directiveId: string) => {
    if (!currentIncident) return;
    const targetDir = safeDirectives.find((d) => d.id === directiveId);
    const nextChecked = targetDir ? !targetDir.milestoneChecked : true;
    const nextStatus: AgencyDirective["status"] = nextChecked
      ? targetDir?.status === "pending" || targetDir?.status === "dispatched"
        ? "executing"
        : targetDir?.status || "executing"
      : "dispatched";

    setIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id !== currentIncident.id) return inc;
        return {
          ...inc,
          directives: (inc.directives || []).map((dir) => {
            if (dir.id !== directiveId) return dir;
            return {
              ...dir,
              milestoneChecked: nextChecked,
              status: nextStatus,
            };
          }),
        };
      })
    );

    vantageApiClient.incidents.toggleDirective(currentIncident.id, directiveId, {
      milestoneChecked: nextChecked,
      status: nextStatus,
    }).catch(() => {
      // offline fallback
    });
  };

  const updateDirectiveStatus = (directiveId: string, status: AgencyDirective["status"]) => {
    if (!currentIncident) return;
    setIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id !== currentIncident.id) return inc;
        return {
          ...inc,
          directives: (inc.directives || []).map((dir) =>
            dir.id === directiveId ? { ...dir, status } : dir
          ),
        };
      })
    );
  };

  const filteredDirectives =
    agencyFilter === "all"
      ? safeDirectives
      : safeDirectives.filter((dir) => dir.agency === agencyFilter);

  const totalDirectives = safeDirectives.length;
  const completedDirectives = safeDirectives.filter((d) => d.milestoneChecked).length;
  const progressPercent = Math.round((completedDirectives / Math.max(1, totalDirectives)) * 100);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "340px 1fr",
        height: "100%",
        width: "100%",
        overflow: "hidden",
        backgroundColor: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Left Sidebar: Active Incidents List */}
      <aside
        style={{
          borderRight: "1px solid var(--line-soft, #E5E1D8)",
          backgroundColor: "#FFFFFF",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
        }}
      >
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid var(--line-soft, #E5E1D8)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "#FFF4ED",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--action-orange, #f45b13)",
              }}
            >
              <Flame size={18} />
            </div>
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)" }}>
                Active Operations
              </div>
              <div style={{ fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
                {incidents.length} Live Incident Directives
              </div>
            </div>
          </div>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              padding: "3px 8px",
              borderRadius: "12px",
              backgroundColor: "#FEE2E2",
              color: "#DC2626",
              border: "1px solid #FCA5A5",
            }}
          >
            LIVE
          </span>
        </div>

        <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
          {isLoading && incidents.length === 0 && (
            <div style={{ padding: "20px 16px", textAlign: "center", color: "var(--ink-muted, #706E6B)", fontSize: "12px" }}>
              Loading incidents...
            </div>
          )}
          {!isLoading && incidents.length === 0 && (
            <div style={{ padding: "20px 16px", textAlign: "center", color: "var(--ink-muted, #706E6B)", fontSize: "12px" }}>
              No active incidents
            </div>
          )}
          {incidents.map((incident) => {
            const isSelected = incident.id === (currentIncident?.id ?? selectedIncidentId);
            const isCritical = incident.severity === "critical";
            return (
              <button
                key={incident.id}
                onClick={() => setSelectedIncidentId(incident.id)}
                style={{
                  textAlign: "left",
                  padding: "14px 16px",
                  borderRadius: "10px",
                  border: isSelected
                    ? "1.5px solid var(--action-orange, #f45b13)"
                    : "1px solid var(--line-soft, #E5E1D8)",
                  backgroundColor: isSelected ? "#FFF9F5" : "#FFFFFF",
                  boxShadow: isSelected ? "0 2px 8px rgba(244, 91, 19, 0.08)" : "none",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted, #706E6B)", letterSpacing: "0.04em" }}>
                    {incident.id}
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      padding: "2px 6px",
                      borderRadius: "6px",
                      backgroundColor: isCritical ? "#FEE2E2" : "#FEF3C7",
                      color: isCritical ? "#DC2626" : "#D97706",
                      border: isCritical ? "1px solid #FCA5A5" : "1px solid #FDE68A",
                    }}
                  >
                    {incident.severity}
                  </span>
                </div>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)", lineHeight: 1.3 }}>
                  {incident.title}
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
                  <span>{(incident.crowdCount ?? 0).toLocaleString()} people</span>
                  <span style={{ fontWeight: 600, color: isCritical ? "#DC2626" : "#D97706" }}>
                    {(incident.peakDensity ?? 0) >= 6 ? "Very Crowded" : (incident.peakDensity ?? 0) >= 4 ? "Heavy Crowd" : "Normal Crowd"}
                  </span>
                  <span>{incident.startTime}</span>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Content Area */}
      {!currentIncident ? (
        <main
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
            overflowY: "auto",
            alignItems: "center",
            justifyContent: "center",
            padding: "40px",
          }}
        >
          {errorMessage ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "16px", textAlign: "center", maxWidth: "480px" }}>
              <AlertTriangle size={36} color="#DC2626" />
              <div style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)" }}>
                Live Incident Data Unavailable
              </div>
              <div style={{ fontSize: "13px", color: "var(--ink-muted, #706E6B)", lineHeight: 1.5 }}>
                {errorMessage}
              </div>
              <button
                type="button"
                onClick={fetchIncidents}
                style={{
                  marginTop: "8px",
                  padding: "8px 18px",
                  borderRadius: "6px",
                  backgroundColor: "var(--action-orange, #f45b13)",
                  color: "#FFFFFF",
                  border: "none",
                  fontWeight: 600,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Retry Connection
              </button>
            </div>
          ) : isLoading ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", color: "var(--ink-muted, #706E6B)" }}>
              <Activity className="animate-spin" size={28} />
              <div style={{ fontSize: "14px", fontWeight: 600 }}>Loading active operational incidents...</div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px", color: "var(--ink-muted, #706E6B)", textAlign: "center" }}>
              <CheckCircle2 size={36} color="#16A34A" />
              <div style={{ fontSize: "16px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)" }}>
                No Active Incidents
              </div>
              <div style={{ fontSize: "13px" }}>All operational sectors report normal crowd density and safe parameters.</div>
              <button
                type="button"
                onClick={fetchIncidents}
                style={{
                  marginTop: "8px",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  border: "1px solid var(--line-soft, #E5E1D8)",
                  backgroundColor: "#FFFFFF",
                  color: "var(--ink-charcoal, #1C1B1A)",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Refresh Status
              </button>
            </div>
          )}
        </main>
      ) : (
        <main
          style={{
            display: "flex",
            flexDirection: "column",
            height: "100%",
            overflowY: "auto",
          }}
        >
          {/* Incident Header & Execution Controls */}
          <header
            style={{
              padding: "20px 28px",
              borderBottom: "1px solid var(--line-soft, #E5E1D8)",
              backgroundColor: "#FFFFFF",
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  letterSpacing: "0.05em",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  backgroundColor: "#FFF4ED",
                  color: "var(--action-orange, #f45b13)",
                  border: "1px solid #FFD8A8",
                }}
              >
                {currentIncident.id}
              </span>
              <span style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)" }}>•</span>
              <span style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)" }}>{currentIncident.zone}</span>
              <span style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)" }}>•</span>
              <span style={{ fontSize: "12px", color: "#16A34A", display: "flex", alignItems: "center", gap: "4px", fontWeight: 700 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "#16A34A" }} />
                {currentIncident.status}
              </span>
            </div>
            <h1 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal, #1C1B1A)" }}>
              {currentIncident.title}
            </h1>
            <div style={{ fontSize: "13px", color: "var(--ink-muted, #706E6B)", marginTop: "4px" }}>
              Active Authorized Protocol:{" "}
              <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>{currentIncident.selectedStrategy}</strong>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              onClick={() => setIsDiagnosticOpen(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 14px",
                borderRadius: "8px",
                border: "1.5px solid #2B8A3E",
                backgroundColor: "#EBFBEE",
                color: "#2B8A3E",
                fontSize: "12px",
                fontWeight: 750,
                cursor: "pointer",
              }}
            >
              <Activity size={15} />
              <span>Inspect Diagnostics & CCTV</span>
            </button>
            <button
              onClick={() => {
                setShowScorecard(!showScorecard);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "9px 14px",
                borderRadius: "8px",
                border: "1px solid var(--line-soft, #E5E1D8)",
                backgroundColor: showScorecard ? "var(--surface-bone, #EFECE6)" : "#FFFFFF",
                color: "var(--ink-charcoal, #1C1B1A)",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Layers size={15} />
              <span>Strategy Scorecard</span>
            </button>

            {onOpenAiPlanner && (
              <button
                onClick={() => onOpenAiPlanner(currentIncident.zone)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "9px 16px",
                  borderRadius: "8px",
                  backgroundColor: "var(--action-orange, #f45b13)",
                  color: "#fff",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(244, 91, 19, 0.25)",
                }}
              >
                <Sparkles size={15} />
                <span>Plan Emergency Response</span>
              </button>
            )}

            {onOpenReport && (
              <button
                onClick={onOpenReport}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "9px 14px",
                  borderRadius: "8px",
                  border: "1px solid var(--line-soft, #E5E1D8)",
                  backgroundColor: "#FFFFFF",
                  color: "var(--ink-charcoal, #1C1B1A)",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <FileCheck2 size={15} />
                <span>Incident Dossier</span>
              </button>
            )}
          </div>
        </header>

        {/* Strategy Comparison Scorecard Modal / Panel */}
        {showScorecard && (
          <div
            style={{
              padding: "20px 28px",
              backgroundColor: "var(--surface-bone, #FAF8F5)",
              borderBottom: "1px solid var(--line-soft, #E5E1D8)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)" }}>
                AI Strategy Trade-Off Comparison Scorecard
              </div>
              <span style={{ fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
                Evaluated against Real-Time Sensor Telemetries
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "14px",
              }}
            >
              {strategyScorecard.map((strat) => (
                <div
                  key={strat.id}
                  style={{
                    padding: "16px",
                    borderRadius: "10px",
                    border: strat.highlight
                      ? "1.5px solid var(--action-orange, #f45b13)"
                      : "1px solid var(--line-soft, #E5E1D8)",
                    backgroundColor: "#FFFFFF",
                    boxShadow: strat.highlight ? "0 2px 10px rgba(244, 91, 19, 0.08)" : "0 1px 3px rgba(0,0,0,0.04)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)" }}>
                      {strat.name}
                    </span>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: "4px",
                        backgroundColor: strat.highlight ? "#FFF4ED" : "#F3F4F6",
                        color: strat.highlight ? "var(--action-orange, #f45b13)" : "#4B5563",
                        border: strat.highlight ? "1px solid #FFD8A8" : "1px solid #E5E7EB",
                      }}
                    >
                      {strat.badge}
                    </span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink-muted, #706E6B)" }}>
                      <span>Peak Density Delta:</span>
                      <strong style={{ color: "#16A34A" }}>{strat.densityDrop}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink-muted, #706E6B)" }}>
                      <span>Estimated Clearing Time:</span>
                      <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>{strat.evacuationTime}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink-muted, #706E6B)" }}>
                      <span>Officers Needed:</span>
                      <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>{strat.forceCost}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink-muted, #706E6B)" }}>
                      <span>Public Impact:</span>
                      <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>{strat.frictionIndex}</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink-muted, #706E6B)" }}>
                      <span>Road Diversions:</span>
                      <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>{strat.arterialHold}</strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tactical Metrics & Execution Progress */}
        <section
          style={{
            padding: "16px 28px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            backgroundColor: "#FFFFFF",
            borderBottom: "1px solid var(--line-soft, #E5E1D8)",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted, #706E6B)", textTransform: "uppercase" }}>
              Tactical Execution Progress
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "22px", fontWeight: 800, color: "var(--ink-charcoal, #1C1B1A)" }}>
                {progressPercent}%
              </span>
              <span style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)" }}>
                ({completedDirectives}/{totalDirectives} Milestones Confirmed)
              </span>
            </div>
            <div
              style={{
                height: "6px",
                borderRadius: "3px",
                backgroundColor: "#E5E1D8",
                overflow: "hidden",
                marginTop: "4px",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${progressPercent}%`,
                  backgroundColor: progressPercent === 100 ? "#16A34A" : "var(--action-orange, #f45b13)",
                  transition: "width 0.3s ease",
                }}
              />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted, #706E6B)", textTransform: "uppercase" }}>
              Total Deployed Force
            </span>
            <div style={{ fontSize: "22px", fontWeight: 800, color: "var(--ink-charcoal, #1C1B1A)" }}>
              {safeDirectives.reduce((acc, d) => acc + (d.unitCount || 0), 0)} Units
            </div>
            <div style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)" }}>
              RAF, Traffic Marshals, Shuttles & Medical Teams
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted, #706E6B)", textTransform: "uppercase" }}>
              Current Crowd Level
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "20px", fontWeight: 800, color: "#DC2626" }}>
                Very Crowded
              </span>
              <span style={{ fontSize: "12px", color: "#16A34A", display: "flex", alignItems: "center" }}>
                <TrendingDown size={14} style={{ marginRight: 2 }} /> Easing (-1.2 vs 15m ago)
              </span>
            </div>
            <div style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)" }}>
              Target: Normal Safe Density
            </div>
          </div>
        </section>

        {/* Agency Filter Tabs */}
        <section
          style={{
            padding: "16px 28px 0 28px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "8px" }}>
            {(
              [
                { id: "all", label: "All Agencies", count: safeDirectives.length },
                {
                  id: "police",
                  label: "Police & Security",
                  count: safeDirectives.filter((d) => d.agency === "police").length,
                },
                {
                  id: "traffic",
                  label: "Traffic Police",
                  count: safeDirectives.filter((d) => d.agency === "traffic").length,
                },
                {
                  id: "transit",
                  label: "Public Transit",
                  count: safeDirectives.filter((d) => d.agency === "transit").length,
                },
                {
                  id: "medical",
                  label: "Medical / EMS",
                  count: safeDirectives.filter((d) => d.agency === "medical").length,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setAgencyFilter(tab.id)}
                style={{
                  padding: "7px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  border: agencyFilter === tab.id ? "1px solid var(--ink-charcoal, #1C1B1A)" : "1px solid var(--line-soft, #E5E1D8)",
                  backgroundColor: agencyFilter === tab.id ? "var(--ink-charcoal, #1C1B1A)" : "#FFFFFF",
                  color: agencyFilter === tab.id ? "#FFFFFF" : "var(--ink-muted, #706E6B)",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "all 0.15s ease",
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    fontSize: "10px",
                    padding: "1px 5px",
                    borderRadius: "10px",
                    backgroundColor: agencyFilter === tab.id ? "rgba(255, 255, 255, 0.2)" : "#F3F4F6",
                    color: agencyFilter === tab.id ? "#FFFFFF" : "var(--ink-charcoal, #1C1B1A)",
                  }}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div style={{ fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
            Click milestone checkbox to mark field action complete
          </div>
        </section>

        {/* Directives Execution Table / Cards */}
        <section style={{ padding: "16px 28px", display: "flex", flexDirection: "column", gap: "12px" }}>
          {filteredDirectives.map((directive) => {
            const agencyBadgeColor =
              directive.agency === "police"
                ? "#2563eb"
                : directive.agency === "traffic"
                ? "#d97706"
                : directive.agency === "transit"
                ? "#7c3aed"
                : "#dc2626";

            const AgencyIcon =
              directive.agency === "police"
                ? ShieldAlert
                : directive.agency === "traffic"
                ? Car
                : directive.agency === "transit"
                ? Bus
                : Activity;

            return (
              <div
                key={directive.id}
                style={{
                  padding: "18px 20px",
                  borderRadius: "10px",
                  border: directive.milestoneChecked
                    ? "1px solid #86EFAC"
                    : "1px solid var(--line-soft, #E5E1D8)",
                  backgroundColor: directive.milestoneChecked
                    ? "#F0FDF4"
                    : "#FFFFFF",
                  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.04)",
                  display: "grid",
                  gridTemplateColumns: "36px 1fr 180px 140px",
                  alignItems: "center",
                  gap: "16px",
                  transition: "all 0.15s ease",
                }}
              >
                {/* Milestone Checkbox */}
                <button
                  onClick={() => toggleDirectiveMilestone(directive.id)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: 0,
                    color: directive.milestoneChecked ? "#16A34A" : "var(--ink-muted, #706E6B)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  title={directive.milestoneChecked ? "Mark Pending" : "Mark Completed"}
                >
                  {directive.milestoneChecked ? (
                    <CheckCircle2 size={24} />
                  ) : (
                    <Circle size={24} />
                  )}
                </button>

                {/* Directive Details */}
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        backgroundColor: `${agencyBadgeColor}18`,
                        color: agencyBadgeColor,
                      }}
                    >
                      <AgencyIcon size={12} />
                      {directive.agency}
                    </span>

                    <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted, #706E6B)" }}>
                      {directive.id}
                    </span>

                    <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)" }}>
                      {directive.location}
                    </span>
                  </div>

                  <div style={{ fontSize: "13px", color: "var(--ink-charcoal, #1C1B1A)", lineHeight: 1.4, fontWeight: 500 }}>
                    {directive.action}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "14px", fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
                    <span>
                      Callsign: <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>{directive.callsign}</strong>
                    </span>
                    <span>•</span>
                    <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <Radio size={11} /> {directive.frequency}
                    </span>
                    <span>•</span>
                    <span>
                      Force: <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>{directive.unitCount} units</strong> ({directive.leadUnit})
                    </span>
                  </div>
                </div>

                {/* Status Dropdown */}
                <div>
                  <div style={{ fontSize: "10px", color: "var(--ink-muted, #706E6B)", textTransform: "uppercase", marginBottom: "4px", fontWeight: 600 }}>
                    Readiness State
                  </div>
                  <select
                    value={directive.status}
                    onChange={(e) =>
                      updateDirectiveStatus(
                        directive.id,
                        e.target.value as AgencyDirective["status"]
                      )
                    }
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      backgroundColor: "#FFFFFF",
                      color: "var(--ink-charcoal, #1C1B1A)",
                      border: "1px solid var(--line-soft, #E5E1D8)",
                      fontSize: "12px",
                      fontWeight: 600,
                      outline: "none",
                      cursor: "pointer",
                    }}
                  >
                    <option value="pending">Pending Orders</option>
                    <option value="dispatched">Dispatched</option>
                    <option value="en-route">En-Route</option>
                    <option value="staged">Staged on Site</option>
                    <option value="executing">Active Executing</option>
                    <option value="secured">Secured / Cleared</option>
                  </select>
                </div>

                {/* Timestamp & Actions */}
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "11px", color: "var(--ink-muted, #706E6B)", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "4px" }}>
                    <Clock size={12} /> {directive.timestamp}
                  </div>
                  {onOpenMap && (
                    <button
                      onClick={onOpenMap}
                      style={{
                        marginTop: "8px",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "var(--action-orange, #f45b13)",
                        backgroundColor: "transparent",
                        border: "none",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "2px",
                        padding: 0,
                      }}
                    >
                      Locate on Map <ChevronRight size={12} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      </main>
    )}

    {isDiagnosticOpen && currentIncident && (
      <AlertDiagnosticModal
        alert={{
          id: currentIncident.id,
          severity: currentIncident.severity === "moderate" ? "warning" : currentIncident.severity,
          domain: currentIncident.zone.toLowerCase().includes("apollo") ? "private" : "public",
          title: currentIncident.title,
          location: currentIncident.zone,
          sourceSensor: "Directives & Tactical Camera Feed",
          telemetrySummary: `Density ${currentIncident.peakDensity} ppl/m² • Crowd count ${currentIncident.crowdCount.toLocaleString()}`,
          suggestedAction: currentIncident.selectedStrategy,
          timestamp: currentIncident.startTime,
          status: "active",
        }}
        onClose={() => setIsDiagnosticOpen(false)}
        onPlanResponse={() => {
          setIsDiagnosticOpen(false);
          if (onOpenAiPlanner) onOpenAiPlanner(currentIncident.zone);
        }}
        onInspectSurface={() => {
          setIsDiagnosticOpen(false);
          if (onOpenMap) onOpenMap();
        }}
      />
    )}
  </div>
);
}
