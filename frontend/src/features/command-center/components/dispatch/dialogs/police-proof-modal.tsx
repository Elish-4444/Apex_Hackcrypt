"use client";

import { useState } from "react";
import {
  X,
  ChevronLeft,
  Video,
  Radio,
  FileText,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Clock,
} from "lucide-react";
import type { PoliceIncident } from "@/contracts/police-incident-flow.types";
import { ReportMistakeDialog } from "./report-mistake-dialog";

interface PoliceProofModalProps {
  incident: PoliceIncident;
  onBackToAlert: () => void;
  onOpenSuggestedPlan: () => void;
  onClose: () => void;
}

export function PoliceProofModal({
  incident,
  onBackToAlert,
  onOpenSuggestedPlan,
  onClose,
}: PoliceProofModalProps) {
  const [activeTab, setActiveTab] = useState<"camera" | "gate_count" | "officer_report">("camera");
  const [isReportMistakeOpen, setIsReportMistakeOpen] = useState(false);

  const cameraEvidence = incident.evidences.find((e) => e.sourceType === "camera");
  const gateEvidence = incident.evidences.find((e) => e.sourceType === "gate_count");
  const reportEvidence = incident.evidences.find((e) => e.sourceType === "officer_report");

  return (
    <>
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(12, 14, 16, 0.68)",
          backdropFilter: "blur(8px)",
          zIndex: 9910,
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
            maxWidth: "960px",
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
              padding: "16px 24px",
              background: "var(--surface-canvas, #F7F5F0)",
              borderBottom: "1px solid rgba(0,0,0,0.08)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button
                type="button"
                onClick={onBackToAlert}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  background: "transparent",
                  border: "none",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  color: "var(--action-orange, #F45B13)",
                  cursor: "pointer",
                }}
              >
                <ChevronLeft size={16} />
                <span>Back to alert</span>
              </button>

              <span style={{ color: "rgba(0,0,0,0.2)" }}>|</span>

              <h2 style={{ fontSize: "17px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal)" }}>
                Proof for {incident.placeName}
              </h2>

              <span style={{ fontSize: "12px", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                <Clock size={12} />
                Updated {incident.updatedTime}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close proof"
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                border: "1px solid rgba(0,0,0,0.1)",
                background: "#fff",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <X size={18} />
            </button>
          </header>

          {/* 2-Column Body */}
          <div style={{ flex: 1, overflowY: "auto", display: "grid", gridTemplateColumns: "1.2fr 1fr" }}>
            {/* LEFT: SENSOR SOURCE TABS & MEDIA VIEWER */}
            <div style={{ padding: "24px", borderRight: "1px solid rgba(0,0,0,0.08)", display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Tab Selector */}
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setActiveTab("camera")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: activeTab === "camera" ? "none" : "1px solid rgba(0,0,0,0.1)",
                    backgroundColor: activeTab === "camera" ? "var(--frame-gunmetal, #1E2022)" : "#FFFFFF",
                    color: activeTab === "camera" ? "#FFFFFF" : "var(--ink-charcoal)",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Video size={14} />
                  <span>Camera</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("gate_count")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: activeTab === "gate_count" ? "none" : "1px solid rgba(0,0,0,0.1)",
                    backgroundColor: activeTab === "gate_count" ? "var(--frame-gunmetal, #1E2022)" : "#FFFFFF",
                    color: activeTab === "gate_count" ? "#FFFFFF" : "var(--ink-charcoal)",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Radio size={14} />
                  <span>Gate count</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("officer_report")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    border: activeTab === "officer_report" ? "none" : "1px solid rgba(0,0,0,0.1)",
                    backgroundColor: activeTab === "officer_report" ? "var(--frame-gunmetal, #1E2022)" : "#FFFFFF",
                    color: activeTab === "officer_report" ? "#FFFFFF" : "var(--ink-charcoal)",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <FileText size={14} />
                  <span>Officer report</span>
                </button>
              </div>

              {/* ACTIVE SOURCE CARD */}
              {activeTab === "camera" && (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                  {cameraEvidence?.status === "working" ? (
                    <div
                      style={{
                        flex: 1,
                        minHeight: "260px",
                        backgroundColor: "#1C1D1F",
                        borderRadius: "12px",
                        overflow: "hidden",
                        position: "relative",
                        display: "flex",
                        flexDirection: "column",
                      }}
                    >
                      {/* Simulated live video viewport */}
                      <div style={{ padding: "10px 14px", background: "rgba(0,0,0,0.6)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#FF3B30", display: "inline-block" }} />
                          <span style={{ fontSize: "11px", fontWeight: 700, color: "#fff" }}>Camera: Working</span>
                        </div>
                        <span style={{ fontSize: "11px", color: "rgba(255,255,255,0.7)" }}>
                          {cameraEvidence.lastObservedTime}
                        </span>
                      </div>

                      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                        <div style={{ width: "90%", height: "80%", border: "1px dashed rgba(255,255,255,0.2)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "8px", color: "#fff" }}>
                          <Video size={32} style={{ opacity: 0.6 }} />
                          <div style={{ fontSize: "12px", fontWeight: 600 }}>Optical Camera Stream Active</div>
                          <div style={{ fontSize: "10.5px", opacity: 0.7 }}>Crowd density visible over Ghat Steps</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        flex: 1,
                        minHeight: "240px",
                        backgroundColor: "#F8F9FA",
                        border: "1.5px dashed #CED4DA",
                        borderRadius: "12px",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "24px",
                        textAlign: "center",
                        gap: "10px",
                      }}
                    >
                      <AlertTriangle size={32} style={{ color: "#F08C00" }} />
                      <div style={{ fontSize: "14px", fontWeight: 800, color: "var(--ink-charcoal)" }}>
                        Camera is not working. Last image: 20:41.
                      </div>
                      <p style={{ fontSize: "12px", color: "var(--ink-muted)", margin: 0, maxWidth: "280px" }}>
                        Hardware telemetry signal intermittent. Do not assume area is clear.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab("gate_count")}
                        style={{
                          marginTop: "6px",
                          padding: "6px 12px",
                          borderRadius: "6px",
                          border: "1px solid rgba(0,0,0,0.12)",
                          background: "#fff",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        See other proof
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "gate_count" && (
                <div
                  style={{
                    flex: 1,
                    backgroundColor: "#F8F9FA",
                    border: "1px solid rgba(0,0,0,0.1)",
                    borderRadius: "12px",
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <CheckCircle2 size={16} style={{ color: "#2B8A3E" }} />
                    <span style={{ fontSize: "13px", fontWeight: 800 }}>Gate counter: Working</span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div style={{ padding: "14px", background: "#fff", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.06)" }}>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 700 }}>PEOPLE ENTERING</div>
                      <div style={{ fontSize: "24px", fontWeight: 850, color: "#D9480F", marginTop: "4px" }}>
                        +{gateEvidence?.inflowCountPerMin || 124}
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>per minute</div>
                    </div>

                    <div style={{ padding: "14px", background: "#fff", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.06)" }}>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 700 }}>PEOPLE LEAVING</div>
                      <div style={{ fontSize: "24px", fontWeight: 850, color: "#2B8A3E", marginTop: "4px" }}>
                        -{gateEvidence?.outflowCountPerMin || 32}
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>per minute</div>
                    </div>
                  </div>

                  <div style={{ fontSize: "12px", color: "var(--ink-charcoal)", background: "#FFF3BF", padding: "10px", borderRadius: "8px" }}>
                    <strong>Net build-up: </strong>
                    +{(gateEvidence?.inflowCountPerMin || 124) - (gateEvidence?.outflowCountPerMin || 32)} more entering every minute.
                  </div>
                </div>
              )}

              {activeTab === "officer_report" && (
                <div
                  style={{
                    flex: 1,
                    backgroundColor: "#F8F9FA",
                    border: "1px solid rgba(0,0,0,0.1)",
                    borderRadius: "12px",
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <div style={{ fontSize: "13px", fontWeight: 800 }}>
                    {reportEvidence?.sourceName || "On-site Field Unit"}
                  </div>
                  <div style={{ fontSize: "12.5px", color: "var(--ink-charcoal)", lineHeight: 1.5 }}>
                    {reportEvidence?.finding || "Officer report: Awaiting field check."}
                  </div>
                  {reportEvidence?.reportNote && (
                    <div style={{ fontSize: "11.5px", color: "var(--ink-muted)", fontStyle: "italic", background: "#fff", padding: "10px", borderRadius: "6px" }}>
                      "{reportEvidence.reportNote}"
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* RIGHT: WHY THIS ALERT? SYNTHESIS */}
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
                  CROSS-SOURCE VERIFICATION
                </span>
                <h3 style={{ fontSize: "18px", fontWeight: 850, margin: "4px 0 0 0", color: "var(--ink-charcoal)" }}>
                  Why this alert?
                </h3>
              </div>

              {/* Source Checklist */}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div style={{ padding: "12px 14px", borderRadius: "8px", background: "#FAF9F5", border: "1px solid rgba(0,0,0,0.06)" }}>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)" }}>CAMERA PROOF</div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink-charcoal)", marginTop: "2px" }}>
                    {cameraEvidence?.finding || "Camera: Area looks very full."}
                  </div>
                </div>

                <div style={{ padding: "12px 14px", borderRadius: "8px", background: "#FAF9F5", border: "1px solid rgba(0,0,0,0.06)" }}>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)" }}>GATE COUNT PROOF</div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink-charcoal)", marginTop: "2px" }}>
                    {gateEvidence?.finding || "Gate count: More entering than leaving."}
                  </div>
                </div>

                <div style={{ padding: "12px 14px", borderRadius: "8px", background: "#FAF9F5", border: "1px solid rgba(0,0,0,0.06)" }}>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)" }}>OFFICER ON-SITE</div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink-charcoal)", marginTop: "2px" }}>
                    {reportEvidence?.finding || "Officer report: Not received."}
                  </div>
                </div>
              </div>

              {/* Discrepancy Alert */}
              <div
                style={{
                  padding: "12px",
                  borderRadius: "8px",
                  background: "#FFF5F5",
                  border: "1px solid #FF8787",
                  fontSize: "12px",
                  color: "#C92A2A",
                  lineHeight: 1.4,
                }}
              >
                <strong>Reports do not match? </strong>
                Say so clearly to avoid unverified police deployment.
              </div>

              {/* Report Wrong Information Button */}
              <button
                type="button"
                onClick={() => setIsReportMistakeOpen(true)}
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  background: "#fff",
                  color: "var(--ink-charcoal)",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <AlertTriangle size={14} style={{ color: "#D9480F" }} />
                <span>Report wrong information</span>
              </button>

              {/* Bottom Actions */}
              <div style={{ marginTop: "auto", display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  onClick={onBackToAlert}
                  style={{
                    flex: 1,
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    background: "#fff",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Back to alert
                </button>

                <button
                  type="button"
                  onClick={onOpenSuggestedPlan}
                  style={{
                    flex: 1.2,
                    padding: "12px",
                    borderRadius: "8px",
                    border: "none",
                    background: "var(--action-orange, #F45B13)",
                    color: "#fff",
                    fontSize: "13px",
                    fontWeight: 750,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    boxShadow: "0 2px 8px rgba(244, 91, 19, 0.25)",
                  }}
                >
                  <Sparkles size={15} />
                  <span>Suggested plan</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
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
