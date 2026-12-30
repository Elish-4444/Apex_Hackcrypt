"use client";

import { useState, useEffect } from "react";
import { vantageApiClient } from "@/services/api-client";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Clock,
  Eye,
  Info,
  MapPin,
  Sparkles,
} from "lucide-react";
import { AlertDiagnosticModal } from "./alert-diagnostic-modal";
import type { OperationalAlert } from "./alerts.types";

export type { OperationalAlert };

const initialAlerts: OperationalAlert[] = [
  {
    id: "ALT-2026-0924-01",
    severity: "critical",
    domain: "public",
    title: "Extreme Ingress Density Surge",
    location: "Ramkund Sacred Basin — Steps 3 & 4",
    sourceSensor: "CAM-04 (East Ghat City Camera)",
    telemetrySummary: "Dangerous crowd surge (~18,400 people). Movement has stalled near narrow bottleneck with severe crush risk.",
    suggestedAction: "Enforce counter-clockwise radial diversion and hold ingress signal at Main Arterial.",
    timestamp: "2 mins ago (21:12 IST)",
    status: "active",
  },
  {
    id: "ALT-2026-0924-02",
    severity: "critical",
    domain: "private",
    title: "Trauma Emergency Corridor Blockade",
    location: "Apollo Super Specialty Nashik — Ingress Bay",
    sourceSensor: "CAM-AP-01 (Ambulance Bay South)",
    telemetrySummary: "3 unauthorized vehicles stalled in Green Corridor route. Inbound critical cardiac ambulance 4 mins away.",
    suggestedAction: "Deploy internal security marshals to route vehicles to Visitor Deck B; clear lane 1.",
    timestamp: "5 mins ago (21:09 IST)",
    status: "investigating",
  },
  {
    id: "ALT-2026-0924-03",
    severity: "warning",
    domain: "public",
    title: "Turnstile Ingress Queue Overflow",
    location: "Nashik Road Railway Station — Concourse FOB",
    sourceSensor: "IR-TURNSTILE-GATE-2 (City Transit Counter)",
    telemetrySummary: "Heavy pedestrian queue. Entry throughput exceeding normal bridge clearance capacity.",
    suggestedAction: "Throttle ticketing gate barriers to 40% and activate secondary exit stairs.",
    timestamp: "12 mins ago (21:02 IST)",
    status: "active",
  },
  {
    id: "ALT-2026-0924-04",
    severity: "warning",
    domain: "public",
    title: "Acoustic Anomaly & Crowd Agitation",
    location: "Tapovan Transit Depot & Bus Staging Yard",
    sourceSensor: "ACOUSTIC-MIC-08 (Decibel Array)",
    telemetrySummary: "Sound pressure spike (98.4 dBA). Sudden dense crowd clustering detected in sector D.",
    suggestedAction: "Dispatch QRF patrol to verify source; broadcast calming public announcements.",
    timestamp: "18 mins ago (20:56 IST)",
    status: "acknowledged",
  },
  {
    id: "ALT-2026-0924-05",
    severity: "advisory",
    domain: "private",
    title: "Indoor Occupancy Reaching 85% Buffer",
    location: "Apollo Main Atrium & Outpatient Lounge",
    sourceSensor: "INDOOR-CAM-03 (Atrium People Counter)",
    telemetrySummary: "Indoor occupancy reaching 420 people (near comfortable capacity).",
    suggestedAction: "Guide accompanying relatives to 2nd-floor cafeteria waiting area.",
    timestamp: "25 mins ago (20:49 IST)",
    status: "acknowledged",
  },
];

type UnifiedAlertCenterProps = {
  onPlanAiResponse?: (alert: OperationalAlert) => void;
  onLocateMap?: (alert: OperationalAlert) => void;
};

export function UnifiedAlertCenter({
  onPlanAiResponse,
  onLocateMap,
}: UnifiedAlertCenterProps) {
  const [alerts, setAlerts] = useState<OperationalAlert[]>(initialAlerts);
  const [severityFilter, setSeverityFilter] = useState<"all" | "critical" | "warning" | "advisory">("all");
  const [domainFilter, setDomainFilter] = useState<"all" | "public" | "private">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "investigating" | "acknowledged">("all");
  const [selectedDiagnosticAlert, setSelectedDiagnosticAlert] = useState<OperationalAlert | null>(null);

  useEffect(() => {
    vantageApiClient.alerts.getAll()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const mapped: OperationalAlert[] = data.map((d: any, idx: number) => ({
            id: d.id || `ALT-${idx}`,
            severity: (d.severity === "critical" ? "critical" : d.severity === "warning" ? "warning" : "advisory"),
            domain: d.zoneId?.includes("apollo") ? "private" : "public",
            title: d.title || "Alert",
            location: d.locationName || "Operational Sector",
            sourceSensor: `${d.category?.toUpperCase()} Sensor Node`,
            telemetrySummary: `${d.metricCurrent} ${d.metricUnit || ""} (Threshold: ${d.metricThreshold})`,
            suggestedAction: "Evaluate tactical response with field units.",
            timestamp: d.timestamp || "Just now",
            status: (d.status === "active" || d.status === "acknowledged" || d.status === "investigating" || d.status === "resolved") ? d.status : "active"
          }));
          setAlerts(mapped);
        }
      })
      .catch(() => {
        // Fallback to local alerts
      });
  }, []);

  const updateAlertStatus = (id: string, status: OperationalAlert["status"]) => {
    setAlerts((prev) =>
      prev.map((alert) => (alert.id === id ? { ...alert, status } : alert))
    );
    vantageApiClient.alerts.updateStatus(id, status).catch(() => {});
  };

  const filteredAlerts = alerts.filter((alert) => {
    if (severityFilter !== "all" && alert.severity !== severityFilter) return false;
    if (domainFilter !== "all" && alert.domain !== domainFilter) return false;
    if (statusFilter !== "all" && alert.status !== statusFilter) return false;
    return true;
  });

  const criticalCount = alerts.filter((a) => a.severity === "critical" && a.status !== "resolved").length;
  const warningCount = alerts.filter((a) => a.severity === "warning" && a.status !== "resolved").length;
  const advisoryCount = alerts.filter((a) => a.severity === "advisory" && a.status !== "resolved").length;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        overflowY: "auto",
        backgroundColor: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Top Header Bar */}
      <header
        style={{
          padding: "24px 32px",
          borderBottom: "1px solid rgba(0, 0, 0, 0.08)",
          backgroundColor: "rgba(255, 255, 255, 0.85)",
          backdropFilter: "blur(12px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "rgba(239, 68, 68, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#C92A2A",
              }}
            >
              <AlertTriangle size={18} />
            </div>
            <h1 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal)" }}>
              Unified Alert & Early Warning Center
            </h1>
          </div>
          <div style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
            Real-Time Anomaly Detection & Incident Early Warnings
          </div>
        </div>

        {/* Severity Metrics */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: "#FFE3E3",
              border: "1px solid #FFA8A8",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#C92A2A" }} />
            <span style={{ fontSize: "12px", fontWeight: 750, color: "#C92A2A" }}>
              {criticalCount} Critical
            </span>
          </div>

          <div
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: "#FFF3BF",
              border: "1px solid #FFD43B",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#D9480F" }} />
            <span style={{ fontSize: "12px", fontWeight: 750, color: "#D9480F" }}>
              {warningCount} Warning
            </span>
          </div>

          <div
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: "#E7F5FF",
              border: "1px solid #A5D8FF",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#1971C2" }} />
            <span style={{ fontSize: "12px", fontWeight: 750, color: "#1971C2" }}>
              {advisoryCount} Advisory
            </span>
          </div>
        </div>
      </header>

      {/* Filter Ribbon */}
      <section
        style={{
          padding: "16px 32px",
          borderBottom: "1px solid rgba(0, 0, 0, 0.06)",
          backgroundColor: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          {/* Severity selector */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Severity:
            </span>
            {(["all", "critical", "warning", "advisory"] as const).map((sev) => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                style={{
                  padding: "4px 10px",
                  borderRadius: "6px",
                  border: "none",
                  fontSize: "11px",
                  fontWeight: 650,
                  textTransform: "capitalize",
                  cursor: "pointer",
                  backgroundColor: severityFilter === sev ? "var(--ink-charcoal)" : "rgba(0,0,0,0.04)",
                  color: severityFilter === sev ? "#fff" : "var(--ink-muted)",
                }}
              >
                {sev}
              </button>
            ))}
          </div>

          <div style={{ width: "1px", height: "18px", backgroundColor: "rgba(0,0,0,0.1)" }} />

          {/* Domain selector */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Jurisdiction:
            </span>
            {(
              [
                { id: "all", label: "All" },
                { id: "public", label: "Gov Public" },
                { id: "private", label: "Private Enterprise" },
              ] as const
            ).map((dom) => (
              <button
                key={dom.id}
                onClick={() => setDomainFilter(dom.id)}
                style={{
                  padding: "4px 10px",
                  borderRadius: "6px",
                  border: "none",
                  fontSize: "11px",
                  fontWeight: 650,
                  cursor: "pointer",
                  backgroundColor: domainFilter === dom.id ? "var(--ink-charcoal)" : "rgba(0,0,0,0.04)",
                  color: domainFilter === dom.id ? "#fff" : "var(--ink-muted)",
                }}
              >
                {dom.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
          Showing {filteredAlerts.length} of {alerts.length} registered warnings
        </div>
      </section>

      {/* Alert Feed List */}
      <section style={{ padding: "24px 32px", display: "flex", flexDirection: "column", gap: "14px" }}>
        {filteredAlerts.map((alert) => {
          const isCritical = alert.severity === "critical";
          const isWarning = alert.severity === "warning";

          const accentColor = isCritical ? "#C92A2A" : isWarning ? "#D9480F" : "#1971C2";
          const Icon = isCritical ? AlertCircle : isWarning ? AlertTriangle : Info;

          return (
            <div
              key={alert.id}
              style={{
                padding: "20px 24px",
                borderRadius: "12px",
                border: `1.5px solid ${isCritical ? "#FFA8A8" : isWarning ? "#FFD43B" : "rgba(0,0,0,0.08)"}`,
                backgroundColor: "#FFFFFF",
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: "20px",
                boxShadow: isCritical ? "0 4px 14px rgba(201, 42, 42, 0.08)" : "0 2px 8px rgba(0,0,0,0.03)",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {/* Header row */}
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "11px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      padding: "2px 8px",
                      borderRadius: "4px",
                      backgroundColor: isCritical ? "#FFE3E3" : isWarning ? "#FFF3BF" : "#E7F5FF",
                      color: accentColor,
                    }}
                  >
                    <Icon size={12} />
                    {alert.severity}
                  </span>

                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "4px",
                      backgroundColor: "rgba(0, 0, 0, 0.05)",
                      color: "var(--ink-muted)",
                    }}
                  >
                    {alert.domain === "public" ? "Government Public" : "Private Campus"}
                  </span>

                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)" }}>
                    {alert.id}
                  </span>

                  <span style={{ fontSize: "12px", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Clock size={12} /> {alert.timestamp}
                  </span>
                </div>

                {/* Title & Location */}
                <div>
                  <h3 style={{ fontSize: "16px", fontWeight: 750, margin: "0 0 4px 0", color: "var(--ink-charcoal)" }}>
                    {alert.title}
                  </h3>
                  <div style={{ fontSize: "12px", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <MapPin size={12} /> {alert.location} • City Feed: <strong style={{ color: "var(--ink-charcoal)" }}>{alert.sourceSensor}</strong>
                  </div>
                </div>

                {/* Telemetry Summary */}
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    backgroundColor: "rgba(0, 0, 0, 0.02)",
                    border: "1px solid rgba(0, 0, 0, 0.06)",
                    fontSize: "13px",
                    color: "var(--ink-charcoal)",
                    lineHeight: 1.4,
                  }}
                >
                  <strong style={{ color: "var(--ink-muted)" }}>Observed Situation: </strong>
                  {alert.telemetrySummary}
                </div>

                {/* Action Recommendation */}
                <div style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                  <strong style={{ color: "var(--action-orange, #f45b13)" }}>Recommended Intervention: </strong>
                  {alert.suggestedAction}
                </div>
              </div>

              {/* Action Buttons Column */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                  gap: "12px",
                }}
              >
                {/* Status Indicator */}
                <select
                  value={alert.status}
                  onChange={(e) =>
                    updateAlertStatus(alert.id, e.target.value as OperationalAlert["status"])
                  }
                  style={{
                    padding: "6px 10px",
                    borderRadius: "6px",
                    backgroundColor: "#fff",
                    color: "var(--ink-charcoal)",
                    border: "1px solid rgba(0, 0, 0, 0.15)",
                    fontSize: "11px",
                    fontWeight: 600,
                    outline: "none",
                    cursor: "pointer",
                  }}
                >
                  <option value="active">Active Anomaly</option>
                  <option value="investigating">Investigating</option>
                  <option value="acknowledged">Acknowledged</option>
                  <option value="resolved">Resolved & Closed</option>
                </select>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%" }}>
                  <button
                    onClick={() => setSelectedDiagnosticAlert(alert)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "8px 14px",
                      borderRadius: "8px",
                      backgroundColor: "#1C1B1A",
                      color: "#FFFFFF",
                      border: "none",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Activity size={14} style={{ color: "#00E676" }} />
                    <span>Deep-Dive Diagnostic & CCTV</span>
                  </button>

                  {onPlanAiResponse && (
                    <button
                      onClick={() => onPlanAiResponse(alert)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        padding: "8px 14px",
                        borderRadius: "8px",
                        backgroundColor: "var(--action-orange, #f45b13)",
                        color: "#fff",
                        border: "none",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                        boxShadow: "0 2px 8px rgba(244, 91, 19, 0.25)",
                      }}
                    >
                      <Sparkles size={14} />
                      <span>Engage AI Planner</span>
                    </button>
                  )}

                  {onLocateMap && (
                    <button
                      onClick={() => onLocateMap(alert)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        padding: "7px 12px",
                        borderRadius: "8px",
                        backgroundColor: "rgba(0, 0, 0, 0.04)",
                        border: "1px solid rgba(0, 0, 0, 0.08)",
                        color: "var(--ink-charcoal)",
                        fontSize: "11.5px",
                        fontWeight: 600,
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <Eye size={13} />
                      <span>Inspect Surface</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Deep-Dive Diagnostics Modal */}
      {selectedDiagnosticAlert && (
        <AlertDiagnosticModal
          alert={selectedDiagnosticAlert}
          onClose={() => setSelectedDiagnosticAlert(null)}
          onPlanResponse={onPlanAiResponse}
          onInspectSurface={onLocateMap}
        />
      )}
    </div>
  );
}
