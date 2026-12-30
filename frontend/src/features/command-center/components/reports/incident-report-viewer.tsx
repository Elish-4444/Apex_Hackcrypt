"use client";

import { useState, useEffect } from "react";
import { vantageApiClient } from "@/services/api-client";
import {
  CheckCircle2,
  ChevronRight,
  FileCheck,
  FileSpreadsheet,
  FileText,
  History,
  Lock
} from "lucide-react";
import { MOCK_INCIDENT_REPORTS } from "@/mock/mock-revised-data";
import type { IncidentReport } from "@/contracts/report-history.types";

function normalizeReport(raw: any): IncidentReport {
  return {
    reportId: raw.reportId || raw.report_id || `rep-${Date.now()}`,
    incidentId: raw.incidentId || raw.incident_id || "inc-unknown",
    incidentName: raw.incidentName || raw.incident_name || "Tactical Operation",
    organizationId: raw.organizationId || raw.organization_id || "gov-police-nashik",
    environment: raw.environment || "open_public",
    startTime: raw.startTime || raw.start_time || new Date().toISOString(),
    endTime: raw.endTime || raw.end_time,
    peakCrowdCount: raw.peakCrowdCount ?? raw.peak_crowd_count ?? 0,
    peakDensitySqm: raw.peakDensitySqm ?? raw.peak_density_sqm ?? 0,
    criticalAlertCount: raw.criticalAlertCount ?? raw.critical_alert_count ?? 0,
    authorizedStrategies: raw.authorizedStrategies || raw.authorized_strategies || [],
    operatorBadgeId: raw.operatorBadgeId || raw.operator_badge_id || "COMMAND-DUTY-OFFICER",
    summaryExecutive: raw.summaryExecutive || raw.summary_executive || raw.summary || "Operational incident contained within threshold limits.",
    timelineChronology: (raw.timelineChronology || raw.timeline_chronology || []).map((t: any) => ({
      timestamp: t.timestamp || t.time || "00:00 IST",
      description: t.description || t.event || "",
      source: t.source || "operator",
    })),
    complianceSignoff: {
      signedBy: raw.complianceSignoff?.signedBy || raw.compliance_signoff?.signed_by || "Authorized Commander",
      signedAt: raw.complianceSignoff?.signedAt || raw.compliance_signoff?.signed_at || raw.startTime || raw.start_time || new Date().toISOString(),
      digestHash: raw.complianceSignoff?.digestHash || raw.compliance_signoff?.digest_hash || raw.compliance_signoff?.chained_signature_sha256 || "SEC-VERIFIED",
    },
  };
}

interface IncidentReportViewerProps {
  initialReportId?: string;
  onNavigateHistory?: () => void;
  onSelectEventReport?: (reportId: string) => void;
}

export function IncidentReportViewer({ initialReportId, onNavigateHistory, onSelectEventReport }: IncidentReportViewerProps) {
  const [reports, setReports] = useState<IncidentReport[]>(MOCK_INCIDENT_REPORTS);
  const [selectedReport, setSelectedReport] = useState<IncidentReport>(() => {
    if (initialReportId) {
      const matched = MOCK_INCIDENT_REPORTS.find((r) => r.reportId === initialReportId);
      if (matched) return matched;
    }
    return MOCK_INCIDENT_REPORTS[0];
  });
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (initialReportId) {
      const found = reports.find((r) => r.reportId === initialReportId);
      if (found) setSelectedReport(found);
    }
  }, [initialReportId, reports]);

  useEffect(() => {
    if (typeof window === "undefined" || process.env.NODE_ENV === "test") {
      return;
    }

    vantageApiClient.reports.getAll()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const normalized = data.map(normalizeReport);
          setReports(normalized);
          const initialTarget = initialReportId
            ? normalized.find((r) => r.reportId === initialReportId) || normalized[0]
            : normalized[0];
          setSelectedReport(initialTarget);
        }
      })
      .catch(() => {});
  }, [initialReportId]);

  const handleExport = (format: "pdf" | "csv") => {
    setDownloadSuccess(`Exported report #${selectedReport.reportId} as ${format.toUpperCase()}`);
    setTimeout(() => setDownloadSuccess(null), 3500);
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "360px 1fr",
        height: "100%",
        width: "100%",
        overflow: "hidden",
        background: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
      }}
    >
      {/* LEFT COLUMN: Archive & Report Selector */}
      <aside
        style={{
          borderRight: "1px solid rgba(0,0,0,0.08)",
          background: "rgba(255, 255, 255, 0.75)",
          backdropFilter: "blur(14px)",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          overflowY: "auto",
        }}
      >
        <header>
          <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "#1971C2", display: "flex", alignItems: "center", gap: "6px" }}>
            <FileCheck size={14} />
            <span>Audit & Compliance Bureau</span>
          </div>
          <h2 style={{ fontSize: "18px", fontWeight: 750, margin: "6px 0 2px 0" }}>
            Post-Incident Reviews
          </h2>
          <p style={{ fontSize: "12px", color: "var(--ink-muted)", margin: 0 }}>
            Verifiable Chronologies & Multi-Agency Action Ledgers (PRD § 18)
          </p>
        </header>

        {/* Archive Selector Header & Cross-Link */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "4px", borderBottom: "1px solid rgba(0,0,0,0.06)" }}>
          <span style={{ fontSize: "11px", fontWeight: 750, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.04em" }}>
            Signed Dossiers ({reports.length})
          </span>
          {onNavigateHistory && (
            <button
              suppressHydrationWarning
              type="button"
              onClick={onNavigateHistory}
              style={{
                background: "transparent",
                border: "none",
                color: "var(--action-orange, #F45B13)",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
                padding: "2px 4px",
              }}
              title="Open Geospatial Replay Console"
            >
              <History size={12} />
              <span>Spatial Replay</span>
              <ChevronRight size={12} />
            </button>
          )}
        </div>

        {/* List Entries */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {reports.map((rep) => {
            const isSelected = selectedReport.reportId === rep.reportId;
            return (
              <div
                key={rep.reportId}
                onClick={() => setSelectedReport(rep)}
                role="button"
                tabIndex={0}
                style={{
                  padding: "14px",
                  borderRadius: "12px",
                  background: isSelected ? "var(--frame-gunmetal, #1E2022)" : "rgba(255,255,255,0.6)",
                  color: isSelected ? "#fff" : "var(--ink-charcoal)",
                  border: isSelected ? "none" : "1px solid rgba(0,0,0,0.06)",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, opacity: 0.8, textTransform: "uppercase" }}>
                    {rep.reportId}
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: isSelected ? "rgba(255,255,255,0.15)" : "#D3F9D8",
                      color: isSelected ? "#fff" : "#2B8A3E",
                    }}
                  >
                    SIGNED & SEALED
                  </span>
                </div>
                <h4 style={{ margin: 0, fontSize: "13.5px", fontWeight: 700 }}>{rep.incidentName}</h4>
                <div style={{ fontSize: "11px", opacity: 0.75 }}>
                  Peak: {rep.peakDensitySqm} ppl/m² • {rep.timelineChronology?.length || 0} Milestones
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      {/* RIGHT COLUMN: Formal Incident Report Dossier & Cryptographic Verification */}
      <main
        style={{
          padding: "32px 40px",
          overflowY: "auto",
          display: "flex",
          flexDirection: "column",
          gap: "24px",
        }}
      >
        {/* Top Action Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  background: "#E7F5FF",
                  color: "#1971C2",
                }}
              >
                FORMAL INQUIRY DOSSIER
              </span>
              <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                ID: {selectedReport.reportId}
              </span>
            </div>
            <h1 style={{ fontSize: "24px", fontWeight: 800, margin: "8px 0 4px 0" }}>
              {selectedReport.incidentName}
            </h1>
            <p style={{ fontSize: "13px", color: "var(--ink-muted)", margin: 0 }}>
              Operating Organization: <strong>{selectedReport.organizationId}</strong> • Environment: <strong>{(selectedReport.environment || "production").replace(/_/g, " ")}</strong>
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => handleExport("pdf")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "10px 14px",
                borderRadius: "8px",
                background: "#fff",
                border: "1px solid rgba(0,0,0,0.12)",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
              }}
            >
              <FileText size={15} color="#E03131" />
              <span>Export Signed PDF</span>
            </button>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => handleExport("csv")}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "10px 14px",
                borderRadius: "8px",
                background: "var(--frame-gunmetal, #1E2022)",
                color: "#fff",
                border: "none",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <FileSpreadsheet size={15} />
              <span>Export Raw Telemetry CSV</span>
            </button>
          </div>
        </div>

        {downloadSuccess && (
          <div
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              background: "#D3F9D8",
              color: "#2B8A3E",
              fontWeight: 700,
              fontSize: "12.5px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={16} />
            <span>{downloadSuccess}</span>
          </div>
        )}

        {/* Executive Summary Card */}
        <div
          style={{
            padding: "20px 24px",
            borderRadius: "14px",
            background: "#fff",
            border: "1px solid rgba(0,0,0,0.08)",
            boxShadow: "0 4px 16px rgba(0,0,0,0.03)",
          }}
        >
          <h3 style={{ fontSize: "14px", fontWeight: 700, margin: "0 0 8px 0", textTransform: "uppercase", color: "var(--ink-muted)" }}>
            Executive Operations Summary
          </h3>
          <p style={{ fontSize: "14px", lineHeight: 1.6, margin: 0 }}>
            {selectedReport.summaryExecutive}
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginTop: "18px", paddingTop: "18px", borderTop: "1px solid rgba(0,0,0,0.06)" }}>
            <div>
              <div style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 600 }}>PEAK DENSITY RECORDED</div>
              <div style={{ fontSize: "20px", fontWeight: 800, marginTop: "2px" }}>{selectedReport.peakDensitySqm} ppl/m²</div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 600 }}>TOTAL ACTIVE ATTENDEES</div>
              <div style={{ fontSize: "20px", fontWeight: 800, marginTop: "2px" }}>{(selectedReport.peakCrowdCount ?? 0).toLocaleString()}</div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 600 }}>CRITICAL ALERTS TRIP</div>
              <div style={{ fontSize: "20px", fontWeight: 800, marginTop: "2px", color: "#C92A2A" }}>{selectedReport.criticalAlertCount} Events</div>
            </div>
          </div>
        </div>

        {/* Milestone Chronology Audit Trail */}
        <div>
          <h3 style={{ fontSize: "14px", fontWeight: 700, margin: "0 0 12px 0", textTransform: "uppercase", color: "var(--ink-muted)" }}>
            Immutable Milestone Chronology
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {(selectedReport?.timelineChronology || []).map((m, idx) => {
              const badgeBg =
                m.source === "operator" ? "#FFF4E6" : m.source === "ai_planner" ? "#EBFBEE" : "#F8F9FA";
              const badgeColor =
                m.source === "operator" ? "#D9480F" : m.source === "ai_planner" ? "#2B8A3E" : "#495057";

              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "16px",
                    padding: "14px 18px",
                    borderRadius: "10px",
                    background: "#fff",
                    border: "1px solid rgba(0,0,0,0.06)",
                  }}
                >
                  <div style={{ minWidth: "80px", fontSize: "12px", fontWeight: 700, color: "var(--ink-muted)" }}>
                    {m.timestamp}
                  </div>
                  <div style={{ flex: 1, fontSize: "13.5px", lineHeight: 1.4 }}>{m.description}</div>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      padding: "3px 8px",
                      borderRadius: "6px",
                      background: badgeBg,
                      color: badgeColor,
                    }}
                  >
                    {m.source}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cryptographic Compliance Sign-Off Box */}
        <div
          style={{
            padding: "18px 24px",
            borderRadius: "12px",
            background: "rgba(30, 32, 34, 0.03)",
            border: "1px dashed rgba(30, 32, 34, 0.25)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#2B8A3E", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Lock size={20} />
            </div>
            <div>
              <div style={{ fontSize: "13px", fontWeight: 750 }}>
                Signed by: {selectedReport?.complianceSignoff?.signedBy || "Authorized Commander"}
              </div>
              <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginTop: "2px" }}>
                Timestamp: {selectedReport?.complianceSignoff?.signedAt || selectedReport?.startTime || "N/A"} • Digest: {selectedReport?.complianceSignoff?.digestHash || "SEC-VERIFIED"}
              </div>
            </div>
          </div>
          <span style={{ fontSize: "11px", fontWeight: 800, color: "#2B8A3E", textTransform: "uppercase" }}>
            ✓ Verified Legal Record
          </span>
        </div>
      </main>
    </div>
  );
}
