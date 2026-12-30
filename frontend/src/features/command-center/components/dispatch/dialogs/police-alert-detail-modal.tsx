"use client";

import { useState } from "react";
import {
  X,
  AlertCircle,
  Clock,
  ArrowRight,
  Eye,
  Sparkles,
  AlertTriangle,
  MapPin,
  TrendingUp,
} from "lucide-react";
import type { PoliceIncident } from "@/contracts/police-incident-flow.types";
import { ReportMistakeDialog } from "./report-mistake-dialog";

interface PoliceAlertDetailModalProps {
  incident: PoliceIncident;
  onClose: () => void;
  onOpenProof: () => void;
  onOpenSuggestedPlan: () => void;
}

export function PoliceAlertDetailModal({
  incident,
  onClose,
  onOpenProof,
  onOpenSuggestedPlan,
}: PoliceAlertDetailModalProps) {
  const [isReportMistakeOpen, setIsReportMistakeOpen] = useState(false);

  const isActNow = incident.urgency === "act_now";
  const badgeBg = isActNow ? "#FFE3E3" : "#FFF3BF";
  const badgeColor = isActNow ? "#C92A2A" : "#D9480F";
  const badgeText = isActNow ? "ACT NOW" : incident.urgency === "watch" ? "WATCH" : "INFO";

  return (
    <>
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(12, 14, 16, 0.68)",
          backdropFilter: "blur(8px)",
          zIndex: 9900,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          fontFamily: "Inter, -apple-system, sans-serif",
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "920px",
            maxHeight: "92vh",
            backgroundColor: "#FFFFFF",
            borderRadius: "16px",
            boxShadow: "0 24px 64px rgba(0,0,0,0.28)",
            border: "1px solid rgba(0,0,0,0.12)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <header
            style={{
              padding: "18px 24px",
              background: "var(--surface-canvas, #F7F5F0)",
              borderBottom: "1px solid rgba(0,0,0,0.08)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  backgroundColor: badgeBg,
                  color: badgeColor,
                  letterSpacing: "0.04em",
                }}
              >
                [{badgeText}]
              </span>

              <h2 style={{ fontSize: "19px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal)" }}>
                {incident.placeName}
              </h2>

              <span style={{ fontSize: "12px", color: "var(--ink-muted)", fontWeight: 600 }}>
                • ID {incident.id}
              </span>

              <span style={{ fontSize: "12px", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                <Clock size={12} />
                {incident.updatedTime}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close alert"
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                border: "1px solid rgba(0,0,0,0.1)",
                background: "#fff",
                color: "var(--ink-charcoal)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={18} />
            </button>
          </header>

          {/* Main 2-Column Work Area */}
          <div style={{ flex: 1, overflowY: "auto", display: "grid", gridTemplateColumns: "1.15fr 1fr" }}>
            {/* LEFT: Sector Focus Map Preview */}
            <div
              style={{
                backgroundColor: "#EBE7DF",
                borderRight: "1px solid rgba(0,0,0,0.08)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                position: "relative",
              }}
            >
              <div
                style={{
                  flex: 1,
                  minHeight: "260px",
                  borderRadius: "12px",
                  backgroundColor: "#FFFFFF",
                  border: "1px solid rgba(0,0,0,0.1)",
                  overflow: "hidden",
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {/* Visual CAD Blueprint / Sector Layout */}
                <svg viewBox="0 0 400 240" style={{ width: "100%", height: "100%", background: "#FAF8F5" }}>
                  <rect x="20" y="20" width="360" height="200" rx="8" fill="#FFF" stroke="#DDD" strokeWidth="1.5" />
                  
                  {/* Highlighted Surge Core */}
                  <rect x="50" y="50" width="160" height="130" rx="6" fill="rgba(244, 91, 19, 0.12)" stroke="var(--action-orange, #F45B13)" strokeWidth="2" strokeDasharray="4 2" />
                  <text x="60" y="75" fontSize="11" fontWeight="800" fill="#D9480F">
                    {incident.placeName} (SURGE ZONE)
                  </text>
                  
                  {/* Movement Flow Arrows */}
                  <path d="M 30 110 L 90 110" stroke="#D9480F" strokeWidth="2.5" markerEnd="url(#arrow)" />
                  <path d="M 30 130 L 90 130" stroke="#D9480F" strokeWidth="2.5" />

                  {/* Gates & Exits */}
                  <rect x="250" y="50" width="110" height="60" rx="4" fill="#F1F3F5" stroke="#CED4DA" />
                  <text x="260" y="75" fontSize="10" fontWeight="700" fill="#495057">
                    Gate 2: Open
                  </text>

                  <rect x="250" y="130" width="110" height="60" rx="4" fill="#FFF5F5" stroke="#FF8787" />
                  <text x="260" y="155" fontSize="10" fontWeight="700" fill="#C92A2A">
                    East exit: Needs checking
                  </text>
                </svg>

                <div
                  style={{
                    position: "absolute",
                    bottom: "12px",
                    left: "12px",
                    background: "rgba(255,255,255,0.9)",
                    padding: "4px 8px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "var(--ink-charcoal)",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  }}
                >
                  <MapPin size={12} style={{ color: "var(--action-orange)" }} />
                  <span>Sector Map Focus</span>
                </div>
              </div>

              {/* Route status summary chips */}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, padding: "4px 8px", borderRadius: "6px", background: "#D3F9D8", color: "#2B8A3E" }}>
                  Gate 2: Open
                </span>
                <span style={{ fontSize: "11px", fontWeight: 700, padding: "4px 8px", borderRadius: "6px", background: "#FFF3BF", color: "#D9480F" }}>
                  East exit: Needs checking
                </span>
                <span style={{ fontSize: "11px", fontWeight: 700, padding: "4px 8px", borderRadius: "6px", background: "#E9ECEF", color: "#495057" }}>
                  CCTV: Active
                </span>
              </div>
            </div>

            {/* RIGHT: WHAT IS HAPPENING Context Panel */}
            <div style={{ padding: "28px 24px", display: "flex", flexDirection: "column", gap: "20px" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
                  WHAT IS HAPPENING
                </span>
                <h3 style={{ fontSize: "20px", fontWeight: 850, margin: "6px 0 4px 0", color: isActNow ? "#C92A2A" : "#D9480F" }}>
                  {incident.shortReason}
                </h3>
                <p style={{ fontSize: "13.5px", color: "var(--ink-charcoal)", margin: 0, fontWeight: 500, lineHeight: 1.4 }}>
                  {incident.movementTrend}
                </p>
              </div>

              {/* Time Estimate Box */}
              {incident.timeEstimateMinutes && (
                <div
                  style={{
                    padding: "14px 16px",
                    borderRadius: "10px",
                    backgroundColor: "#FFF5F5",
                    border: "1.5px solid #FF8787",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <TrendingUp size={22} style={{ color: "#C92A2A", flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: "15px", fontWeight: 850, color: "#C92A2A" }}>
                      About {incident.timeEstimateMinutes} min left (estimate)
                    </div>
                    <div style={{ fontSize: "11.5px", color: "#C92A2A", opacity: 0.9 }}>
                      People may be pushed or trapped. Act now.
                    </div>
                  </div>
                </div>
              )}

              {/* Why this alert summary */}
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: "10px",
                  backgroundColor: "rgba(0,0,0,0.03)",
                  border: "1px solid rgba(0,0,0,0.08)",
                }}
              >
                <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", marginBottom: "4px" }}>
                  Why this alert?
                </div>
                <div style={{ fontSize: "13.5px", fontWeight: 700, color: "var(--ink-charcoal)" }}>
                  {incident.whyThisAlert}
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "auto" }}>
                <button
                  type="button"
                  onClick={onOpenSuggestedPlan}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    padding: "12px 18px",
                    borderRadius: "9px",
                    backgroundColor: "var(--action-orange, #F45B13)",
                    color: "#FFFFFF",
                    border: "none",
                    fontSize: "13.5px",
                    fontWeight: 750,
                    cursor: "pointer",
                    boxShadow: "0 3px 12px rgba(244, 91, 19, 0.28)",
                  }}
                >
                  <Sparkles size={16} />
                  <span>Suggested plan</span>
                  <ArrowRight size={15} />
                </button>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={onOpenProof}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "10px",
                      borderRadius: "8px",
                      backgroundColor: "#FFFFFF",
                      color: "var(--ink-charcoal)",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "12.5px",
                      fontWeight: 650,
                      cursor: "pointer",
                    }}
                  >
                    <Eye size={14} />
                    <span>See proof</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsReportMistakeOpen(true)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "10px",
                      borderRadius: "8px",
                      backgroundColor: "#FFFFFF",
                      color: "var(--ink-muted)",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "12.5px",
                      fontWeight: 650,
                      cursor: "pointer",
                    }}
                  >
                    <AlertTriangle size={14} />
                    <span>Report a mistake</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Warning */}
          <footer
            style={{
              padding: "10px 24px",
              background: "#FFF9DB",
              borderTop: "1px solid #FFE066",
              fontSize: "11.5px",
              fontWeight: 600,
              color: "#D9480F",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <AlertCircle size={14} />
            <span>Estimate only. Check conditions at the place before giving an order.</span>
          </footer>
        </div>
      </div>

      {isReportMistakeOpen && (
        <ReportMistakeDialog
          incidentId={incident.id}
          placeName={incident.placeName}
          onClose={() => setIsReportMistakeOpen(false)}
        />
      )}
    </>
  );
}
