"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  Radio,
  ShieldAlert,
  Users,
  Video,
  VideoOff,
  X,
} from "lucide-react";
import type { UnifiedDiagnosticData } from "@/contracts/unified-diagnostic.types";

export interface UnifiedDiagnosticModalProps {
  data: UnifiedDiagnosticData;
  isOpen: boolean;
  onClose: () => void;
  onInspectPhysicalSector?: (data: UnifiedDiagnosticData) => void;
  onRunEmergencyActionPlan?: (data: UnifiedDiagnosticData) => void;
}

export function UnifiedDiagnosticModal({
  data,
  isOpen,
  onClose,
  onInspectPhysicalSector,
  onRunEmergencyActionPlan,
}: UnifiedDiagnosticModalProps) {
  const [showHeatmapFallback, setShowHeatmapFallback] = useState(!data.camera.isOnline);

  if (!isOpen) return null;

  const isCritical =
    data.kpis.occupancy.status === "VERY_CROWDED" ||
    data.kpis.timeToChoke.status === "CRITICAL";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Inspect Situation Diagnostic Modal"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(12, 14, 16, 0.68)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "960px",
          maxHeight: "92vh",
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.28)",
          border: "1px solid rgba(0, 0, 0, 0.12)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <header
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid rgba(0,0,0,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "var(--surface-canvas, #F7F5F0)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: isCritical ? "#FFE3E3" : "#FFF3BF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: isCritical ? "#C92A2A" : "#D9480F",
                flexShrink: 0,
              }}
            >
              <ShieldAlert size={20} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    padding: "3px 8px",
                    borderRadius: "6px",
                    backgroundColor: isCritical ? "#C92A2A" : "#D9480F",
                    color: "#FFFFFF",
                  }}
                >
                  {data.badgeLevel}
                </span>
              </div>
              <h2
                style={{
                  fontSize: "18px",
                  fontWeight: 800,
                  margin: "4px 0 0 0",
                  color: "#14181F",
                  letterSpacing: "-0.01em",
                }}
              >
                {data.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Diagnostics"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "50%",
              color: "#7B7666",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={20} />
          </button>
        </header>

        {/* Scrollable Content Body */}
        <div style={{ padding: "20px 24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "18px" }}>
          
          {/* Top 3 KPI Metric Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
              gap: "14px",
            }}
          >
            {/* Card 1: Headcount / Capacity */}
            <div
              style={{
                backgroundColor: "#FAF9F5",
                borderRadius: "12px",
                padding: "16px",
                border: "1px solid rgba(0,0,0,0.08)",
                borderLeft: `4px solid ${isCritical ? "#DC2626" : "#F59E0B"}`,
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  color: "#7B7666",
                  letterSpacing: "0.04em",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span>Current Density / Headcount</span>
                <Users size={14} />
              </div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: 800,
                  color: isCritical ? "#DC2626" : "#D97706",
                  margin: "8px 0 4px 0",
                }}
              >
                {data.kpis.occupancy.current.toLocaleString()}{" "}
                <span style={{ fontSize: "14px", fontWeight: 600, color: "#7B7666" }}>
                  / Max {data.kpis.occupancy.maxCapacity.toLocaleString()}
                </span>
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: isCritical ? "#DC2626" : "#D97706",
                }}
              >
                {data.kpis.occupancy.plainBadgeText}
              </div>
            </div>

            {/* Card 2: Flow Velocity / Delta */}
            <div
              style={{
                backgroundColor: "#FAF9F5",
                borderRadius: "12px",
                padding: "16px",
                border: "1px solid rgba(0,0,0,0.08)",
                borderLeft: "4px solid #F59E0B",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  color: "#7B7666",
                  letterSpacing: "0.04em",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span>Net Flow Velocity / Delta</span>
                <Activity size={14} />
              </div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: 800,
                  color: "#D97706",
                  margin: "8px 0 4px 0",
                }}
              >
                {data.kpis.flowVelocity.ratePerMinute > 0 ? "+" : ""}
                {data.kpis.flowVelocity.ratePerMinute} people / min
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#D97706",
                }}
              >
                {data.kpis.flowVelocity.plainBadgeText}
              </div>
            </div>

            {/* Card 3: Time to Critical Choke */}
            <div
              style={{
                backgroundColor: "#FAF9F5",
                borderRadius: "12px",
                padding: "16px",
                border: "1px solid rgba(0,0,0,0.08)",
                borderLeft: "4px solid #DC2626",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  color: "#7B7666",
                  letterSpacing: "0.04em",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span>Time to Critical Choke / Stampede</span>
                <Clock size={14} />
              </div>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: 800,
                  color: "#DC2626",
                  margin: "8px 0 4px 0",
                }}
              >
                ~{data.kpis.timeToChoke.minutesRemaining} minutes
              </div>
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#DC2626",
                }}
              >
                {data.kpis.timeToChoke.plainBadgeText}
              </div>
            </div>
          </div>

          {/* Two-Column Evidence & Visual Body */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1.15fr",
              gap: "20px",
              minHeight: "280px",
            }}
          >
            {/* Left Column: Sensor Verification Evidence */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    color: "#C92A2A",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginBottom: "12px",
                  }}
                >
                  <Radio size={14} />
                  <span>Sensor Verification Evidence</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {data.supportingSensors.map((sensor) => {
                    const isSensCrit = sensor.statusBadge === "CRITICAL";
                    const isSensWarn = sensor.statusBadge === "WARNING";
                    const pillBg = isSensCrit
                      ? "#FFE3E3"
                      : isSensWarn
                      ? "#FFF3BF"
                      : "#EBFBEE";
                    const pillColor = isSensCrit
                      ? "#C92A2A"
                      : isSensWarn
                      ? "#D9480F"
                      : "#2B8A3E";

                    return (
                      <div
                        key={sensor.id}
                        style={{
                          padding: "10px 14px",
                          borderRadius: "10px",
                          backgroundColor: "#FAF9F5",
                          border: "1px solid rgba(0,0,0,0.06)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: 700, color: "#14181F" }}>
                            {sensor.name}
                          </div>
                          <div style={{ fontSize: "11px", color: "#7B7666" }}>
                            ID: {sensor.id} • {sensor.reading}
                          </div>
                        </div>

                        <span
                          style={{
                            fontSize: "10.5px",
                            fontWeight: 800,
                            letterSpacing: "0.03em",
                            padding: "3px 8px",
                            borderRadius: "6px",
                            backgroundColor: pillBg,
                            color: pillColor,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {sensor.statusLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sub-Officer Ground Report Note */}
              <div
                style={{
                  backgroundColor: "#FEF3C7",
                  border: "1px solid #FDE68A",
                  borderRadius: "10px",
                  padding: "12px 14px",
                  marginTop: "8px",
                }}
              >
                <div style={{ fontSize: "11px", fontWeight: 800, color: "#92400E", textTransform: "uppercase", marginBottom: "4px" }}>
                  Ground Sub-Officer Report:
                </div>
                <div style={{ fontSize: "12.5px", color: "#78350F", lineHeight: "1.4", fontWeight: 500 }}>
                  "{data.groundReportNote}"
                </div>
              </div>
            </div>

            {/* Right Column: Live Camera Video Feed (or Heatmap fallback) */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                borderRadius: "12px",
                overflow: "hidden",
                border: "1px solid rgba(0,0,0,0.12)",
                backgroundColor: "#0F172A",
              }}
            >
              {/* Camera Header Banner */}
              <div
                style={{
                  padding: "8px 14px",
                  backgroundColor: "rgba(0,0,0,0.75)",
                  borderBottom: "1px solid rgba(255,255,255,0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  color: "#E2E8F0",
                  fontSize: "11px",
                  fontWeight: 700,
                  letterSpacing: "0.03em",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor: data.camera.isOnline ? "#22C55E" : "#F59E0B",
                      display: "inline-block",
                    }}
                  />
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 800,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      color: "#F45B13",
                      backgroundColor: "rgba(244, 91, 19, 0.15)",
                      padding: "2px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    LIVE STREAM EVIDENCE
                  </span>
                  <span>{data.camera.label}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowHeatmapFallback(!showHeatmapFallback)}
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    border: "none",
                    borderRadius: "4px",
                    color: "#FFFFFF",
                    fontSize: "10px",
                    fontWeight: 700,
                    padding: "2px 6px",
                    cursor: "pointer",
                  }}
                >
                  {showHeatmapFallback ? "View Video" : "View Heatmap"}
                </button>
              </div>

              {/* Video Screen Area */}
              <div
                style={{
                  flex: 1,
                  minHeight: "190px",
                  backgroundColor: "#020617",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "16px",
                  color: "#94A3B8",
                  position: "relative",
                }}
              >
                {showHeatmapFallback ? (
                  /* Heatmap View */
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      minHeight: "180px",
                      borderRadius: "8px",
                      background: "radial-gradient(ellipse at 50% 50%, rgba(220,38,38,0.75) 0%, rgba(245,158,11,0.5) 45%, rgba(34,197,94,0.3) 80%)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px dashed rgba(255,255,255,0.2)",
                    }}
                  >
                    <div style={{ fontSize: "14px", fontWeight: 800, color: "#FFFFFF", textShadow: "0 2px 4px rgba(0,0,0,0.8)" }}>
                      COLOR DENSITY HEATMAP
                    </div>
                    <div style={{ fontSize: "11px", color: "#F1F5F9", marginTop: "4px", textShadow: "0 1px 2px rgba(0,0,0,0.8)" }}>
                      🔴 Critical Overrun at Center • 🟡 Slow Inflow • 🟢 Safe Outflow
                    </div>
                  </div>
                ) : (
                  /* Video Stream View */
                  <>
                    <div
                      style={{
                        width: "56px",
                        height: "56px",
                        borderRadius: "50%",
                        backgroundColor: "rgba(255,255,255,0.08)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: "10px",
                        color: "#E2E8F0",
                      }}
                    >
                      <Video size={28} />
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#F8FAFC" }}>
                      Live Stream Main Stream PTZ
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>
                      CONNECTED TO CONTROL ROOM DISPATCH
                    </div>
                  </>
                )}
              </div>

              {/* Video Footer Status */}
              <div
                style={{
                  padding: "8px 14px",
                  backgroundColor: "rgba(0,0,0,0.85)",
                  borderTop: "1px solid rgba(255,255,255,0.08)",
                  fontSize: "11px",
                  color: "#34D399",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span>AI STATUS: OBJECT DETECT ACTIVE</span>
                <span>{data.camera.detectedHeadcount.toLocaleString()} HEADS COUNT</span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <footer
          style={{
            padding: "16px 24px",
            borderTop: "1px solid rgba(0,0,0,0.08)",
            backgroundColor: "var(--surface-canvas, #F7F5F0)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", color: "#475569", fontWeight: 600 }}>
            <MapPin size={15} style={{ color: "#F45B13" }} />
            <span>Location: {data.locationBreadcrumb}</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              onClick={() => {
                if (onInspectPhysicalSector) onInspectPhysicalSector(data);
              }}
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #CBD5E1",
                borderRadius: "8px",
                padding: "9px 16px",
                fontSize: "13px",
                fontWeight: 700,
                color: "#1E293B",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                transition: "all 0.15s ease",
              }}
            >
              <Eye size={15} />
              <span>Inspect Physical Sector</span>
            </button>

            <button
              type="button"
              aria-label="Run Emergency Plan · Plan Emergency Action Plan"
              onClick={() => {
                if (onRunEmergencyActionPlan) onRunEmergencyActionPlan(data);
              }}
              style={{
                backgroundColor: "#F45B13",
                border: "none",
                borderRadius: "8px",
                padding: "9px 18px",
                fontSize: "13px",
                fontWeight: 700,
                color: "#FFFFFF",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                boxShadow: "0 2px 8px rgba(244, 91, 19, 0.35)",
                transition: "all 0.15s ease",
              }}
            >
              <ShieldAlert size={16} />
              <span>Run Emergency Plan →</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
