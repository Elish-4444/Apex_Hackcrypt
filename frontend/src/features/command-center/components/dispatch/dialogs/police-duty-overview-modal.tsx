"use client";

import { useState } from "react";
import {
  X,
  ChevronLeft,
  AlertCircle,
  Eye,
  Building2,
  MapPin,
  Clock,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { policeIncidentService } from "@/features/command-center/services/police-incident-service";
import type { PoliceIncident } from "@/contracts/police-incident-flow.types";

interface PoliceDutyOverviewModalProps {
  onSelectAlert: (incident: PoliceIncident) => void;
  onOpenPremises: () => void;
  onOpenFullMap: () => void;
  onClose: () => void;
}

export function PoliceDutyOverviewModal({
  onSelectAlert,
  onOpenPremises,
  onOpenFullMap,
  onClose,
}: PoliceDutyOverviewModalProps) {
  const incidents = policeIncidentService.getIncidents();
  const actNowCount = policeIncidentService.getActNowCount();
  const watchCount = policeIncidentService.getWatchCount();
  const uncheckedRoutes = policeIncidentService.getUncheckedRouteCount();

  const [filterMode, setFilterMode] = useState<"all" | "act_now" | "watch">("all");

  const displayedIncidents = incidents.filter((inc) => {
    if (inc.status === "closed") return false;
    if (filterMode === "act_now") return inc.urgency === "act_now";
    if (filterMode === "watch") return inc.urgency === "watch";
    return true;
  });

  return (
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
          maxWidth: "1020px",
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
              onClick={onClose}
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
              <span>Live map</span>
            </button>

            <span style={{ color: "rgba(0,0,0,0.2)" }}>|</span>

            <h2 style={{ fontSize: "17px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal)" }}>
              Duty overview — Nashik City
            </h2>

            <span style={{ fontSize: "12px", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
              <Clock size={12} />
              Updated 20:45 IST
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close overview"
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

        {/* Scrollable Content */}
        <div style={{ padding: "24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* 3 Large Metric Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px" }}>
            {/* Card 1: ACT NOW */}
            <div
              style={{
                padding: "16px",
                borderRadius: "12px",
                backgroundColor: "#FFF5F5",
                border: "1.5px solid #FF8787",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "#C92A2A" }}>
                ACT NOW: {actNowCount}
              </div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#C92A2A" }}>
                Immediate human review required
              </div>
              <button
                type="button"
                onClick={() => setFilterMode("act_now")}
                style={{
                  marginTop: "auto",
                  padding: "8px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: "#C92A2A",
                  color: "#fff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Open urgent alerts
              </button>
            </div>

            {/* Card 2: WATCH */}
            <div
              style={{
                padding: "16px",
                borderRadius: "12px",
                backgroundColor: "#FFF9DB",
                border: "1.5px solid #FFE066",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "#D9480F" }}>
                WATCH: {watchCount}
              </div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "#D9480F" }}>
                Elevated density; observe & prepare
              </div>
              <button
                type="button"
                onClick={() => setFilterMode("watch")}
                style={{
                  marginTop: "auto",
                  padding: "8px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: "#D9480F",
                  color: "#fff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Open watch alerts
              </button>
            </div>

            {/* Card 3: ROUTES TO CHECK */}
            <div
              style={{
                padding: "16px",
                borderRadius: "12px",
                backgroundColor: "#F8F9FA",
                border: "1.5px solid #CED4DA",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-charcoal)" }}>
                ROUTES TO CHECK: {uncheckedRoutes}
              </div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--ink-muted)" }}>
                Unverified exit status
              </div>
              <button
                type="button"
                onClick={onOpenFullMap}
                style={{
                  marginTop: "auto",
                  padding: "8px",
                  borderRadius: "6px",
                  border: "1px solid rgba(0,0,0,0.12)",
                  backgroundColor: "#fff",
                  color: "var(--ink-charcoal)",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                See routes on map
              </button>
            </div>
          </div>

          {/* Middle 2-Column: TOP ALERTS vs SMALL MAP */}
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "16px" }}>
            {/* Left: Top Alerts List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "11.5px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
                  TOP ALERTS ({displayedIncidents.length})
                </span>
                {filterMode !== "all" && (
                  <button
                    type="button"
                    onClick={() => setFilterMode("all")}
                    style={{ fontSize: "11px", color: "var(--action-orange)", background: "transparent", border: "none", cursor: "pointer", fontWeight: 700 }}
                  >
                    Clear filter
                  </button>
                )}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {displayedIncidents.map((inc) => {
                  const isAct = inc.urgency === "act_now";
                  return (
                    <div
                      key={inc.id}
                      style={{
                        padding: "14px",
                        borderRadius: "10px",
                        backgroundColor: "#FAF9F5",
                        border: "1px solid rgba(0,0,0,0.06)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              textTransform: "uppercase",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              backgroundColor: isAct ? "#FFE3E3" : "#FFF3BF",
                              color: isAct ? "#C92A2A" : "#D9480F",
                            }}
                          >
                            [{isAct ? "ACT NOW" : "WATCH"}]
                          </span>
                          <span style={{ fontSize: "14px", fontWeight: 800, color: "var(--ink-charcoal)" }}>
                            {inc.placeName}
                          </span>
                        </div>
                        <div style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "4px" }}>
                          {inc.shortReason}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectAlert(inc)}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "6px",
                          border: "none",
                          backgroundColor: "var(--action-orange, #F45B13)",
                          color: "#fff",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <span>Open alert</span>
                        <ArrowRight size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Small Map Preview */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <span style={{ fontSize: "11.5px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
                QUICK MAP
              </span>

              <div
                style={{
                  height: "220px",
                  borderRadius: "10px",
                  border: "1px solid rgba(0,0,0,0.1)",
                  backgroundColor: "#EBE7DF",
                  overflow: "hidden",
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg viewBox="0 0 320 200" style={{ width: "100%", height: "100%", background: "#FAF9F5" }}>
                  <rect x="10" y="10" width="300" height="180" rx="6" fill="#FFF" stroke="#DDD" />
                  <circle cx="90" cy="70" r="10" fill="#FF3B30" />
                  <text x="105" y="74" fontSize="10" fontWeight="800" fill="#C92A2A">Ramkund [ACT NOW]</text>

                  <circle cx="210" cy="110" r="10" fill="#FF922B" />
                  <text x="125" y="114" fontSize="10" fontWeight="800" fill="#D9480F">Panchavati [WATCH]</text>
                </svg>

                <button
                  type="button"
                  onClick={onOpenFullMap}
                  style={{
                    position: "absolute",
                    bottom: "12px",
                    right: "12px",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid rgba(0,0,0,0.12)",
                    background: "rgba(255,255,255,0.92)",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.06)",
                  }}
                >
                  Open live map
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Bar: Sites & Shortcuts */}
          <div
            style={{
              padding: "16px",
              borderRadius: "10px",
              backgroundColor: "rgba(0,0,0,0.02)",
              border: "1px solid rgba(0,0,0,0.06)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <Building2 size={18} style={{ color: "var(--action-orange)" }} />
              <div>
                <strong style={{ fontSize: "13px" }}>City Hospital</strong>
                <span style={{ fontSize: "12px", color: "var(--ink-muted)", marginLeft: "8px" }}>
                  Ground floor + 1 floor plan active
                </span>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => {
                  onOpenPremises();
                  onClose();
                }}
                style={{
                  padding: "8px 14px",
                  borderRadius: "6px",
                  border: "1px solid rgba(0,0,0,0.12)",
                  background: "#fff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Open floor plan
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
