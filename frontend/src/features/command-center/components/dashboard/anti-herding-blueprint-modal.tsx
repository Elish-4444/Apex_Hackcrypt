"use client";

import { ArrowRight, Bus, CheckCircle2, ShieldCheck, Sparkles, X, Zap } from "lucide-react";

interface AntiHerdingBlueprintModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFocusArc?: () => void;
  simulatedCrowd?: number;
}

export function AntiHerdingBlueprintModal({
  isOpen,
  onClose,
  onFocusArc,
  simulatedCrowd = 22000,
}: AntiHerdingBlueprintModalProps) {
  if (!isOpen) return null;

  const divertedCount = Math.round(simulatedCrowd * 0.35);
  const remainingCount = simulatedCrowd - divertedCount;

  return (
    <div
      suppressHydrationWarning
      className="anti-herding-blueprint-modal"
      style={{
        position: "absolute",
        top: "76px",
        left: "356px",
        zIndex: 35,
        width: "520px",
        backgroundColor: "rgba(255, 255, 255, 0.97)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderRadius: "16px",
        border: "1.5px solid #10B981",
        boxShadow: "0 16px 48px rgba(16, 185, 129, 0.22), 0 4px 16px rgba(0, 0, 0, 0.08)",
        padding: "18px 22px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        animation: "fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "30px",
              height: "30px",
              borderRadius: "8px",
              background: "linear-gradient(135deg, #10B981, #059669)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#FFFFFF",
              boxShadow: "0 2px 8px rgba(16, 185, 129, 0.4)",
            }}
          >
            <Zap size={16} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 900,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  color: "#059669",
                  backgroundColor: "rgba(16, 185, 129, 0.12)",
                  padding: "2px 7px",
                  borderRadius: "6px",
                }}
              >
                ACTIVE PROTOCOL
              </span>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)" }}>
                Autonomous Rebalancing
              </span>
            </div>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: 900,
                margin: "3px 0 0 0",
                color: "var(--ink-charcoal, #1C1B1A)",
              }}
            >
              Anti-Herding Capacity Transfer
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            background: "none",
            border: "none",
            color: "var(--ink-muted)",
            cursor: "pointer",
            padding: "4px",
            borderRadius: "6px",
          }}
          title="Close Blueprint"
        >
          <X size={16} />
        </button>
      </div>

      {/* Explanatory text for mentors and judges */}
      <p style={{ fontSize: "12px", lineHeight: 1.5, color: "var(--ink-charcoal)", margin: 0 }}>
        Traffic saturation at <strong>Dadar TT Circle &amp; Mahim Causeway</strong> threatens cascading arterial gridlock.
        Vantage balances <strong>35% of diverted volume ({divertedCount.toLocaleString()} veh/hr)</strong> across the <strong>BKC–Sion Elevated Link</strong> and <strong>Dharavi Bypass</strong> to avoid herding onto a single alternate road.
      </p>

      {/* 3-Stage Visual Transfer Pipeline */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          gap: "8px",
          alignItems: "center",
          backgroundColor: "#F9FAFB",
          padding: "12px",
          borderRadius: "12px",
          border: "1px solid rgba(0, 0, 0, 0.06)",
        }}
      >
        {/* Source: Arterial Bottleneck */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          <span style={{ fontSize: "10px", fontWeight: 800, color: "#DC2626", textTransform: "uppercase" }}>
            Origin: Dadar TT / Mahim
          </span>
          <span style={{ fontSize: "13px", fontWeight: 900, color: "var(--ink-charcoal)" }}>
            {remainingCount.toLocaleString()} <span style={{ fontSize: "10px", color: "var(--ink-muted)" }}>retained</span>
          </span>
          <span style={{ fontSize: "10.5px", color: "#059669", fontWeight: 700 }}>
            -35% Flow Balanced
          </span>
          <span style={{ fontSize: "9.5px", color: "var(--ink-muted)" }}>
            V/C Ratio: 0.99 → 0.74
          </span>
        </div>

        {/* Transfer Arrow & Signal Sync */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
          <div
            style={{
              padding: "4px 8px",
              borderRadius: "20px",
              backgroundColor: "rgba(16, 185, 129, 0.15)",
              color: "#059669",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "10px",
              fontWeight: 800,
            }}
          >
            <Bus size={12} />
            <span>4 Green-Wave Nodes</span>
          </div>
          <ArrowRight size={18} style={{ color: "#10B981" }} />
          <span style={{ fontSize: "9px", color: "var(--ink-muted)" }}>BKC–Sion / Dharavi Split</span>
        </div>

        {/* Destination: Relief Corridor */}
        <div style={{ display: "flex", flexDirection: "column", gap: "2px", textAlign: "right" }}>
          <span style={{ fontSize: "10px", fontWeight: 800, color: "#059669", textTransform: "uppercase" }}>
            Target: BKC–Sion Relief
          </span>
          <span style={{ fontSize: "13px", fontWeight: 900, color: "var(--ink-charcoal)" }}>
            +{divertedCount.toLocaleString()} <span style={{ fontSize: "10px", color: "var(--ink-muted)" }}>balanced</span>
          </span>
          <span style={{ fontSize: "10.5px", color: "#059669", fontWeight: 700 }}>
            Emergency Lane Preserved
          </span>
          <span style={{ fontSize: "9.5px", color: "var(--ink-muted)" }}>
            Spillover Risk: Low
          </span>
        </div>
      </div>

      {/* 4 Quantifiable Impact Metric Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
        <div style={{ padding: "8px", borderRadius: "8px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0" }}>
          <span style={{ fontSize: "9px", fontWeight: 800, color: "#065F46", textTransform: "uppercase" }}>
            Crush Risk
          </span>
          <div style={{ fontSize: "12px", fontWeight: 900, color: "#059669", marginTop: "2px" }}>
            PREVENTED
          </div>
          <span style={{ fontSize: "9px", color: "#047857" }}>LOS F → Safe LOS C</span>
        </div>

        <div style={{ padding: "8px", borderRadius: "8px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0" }}>
          <span style={{ fontSize: "9px", fontWeight: 800, color: "#065F46", textTransform: "uppercase" }}>
            Bed Deficit
          </span>
          <div style={{ fontSize: "12px", fontWeight: 900, color: "#059669", marginTop: "2px" }}>
            0 DEFICIT
          </div>
          <span style={{ fontSize: "9px", color: "#047857" }}>100% Absorbed</span>
        </div>

        <div style={{ padding: "8px", borderRadius: "8px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0" }}>
          <span style={{ fontSize: "9px", fontWeight: 800, color: "#065F46", textTransform: "uppercase" }}>
            Feeder Fleet
          </span>
          <div style={{ fontSize: "12px", fontWeight: 900, color: "#059669", marginTop: "2px" }}>
            18 SHUTTLES
          </div>
          <span style={{ fontSize: "9px", color: "#047857" }}>Dedicated Loop</span>
        </div>

        <div style={{ padding: "8px", borderRadius: "8px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0" }}>
          <span style={{ fontSize: "9px", fontWeight: 800, color: "#065F46", textTransform: "uppercase" }}>
            Time Buffer
          </span>
          <div style={{ fontSize: "12px", fontWeight: 900, color: "#059669", marginTop: "2px" }}>
            +60 MIN
          </div>
          <span style={{ fontSize: "9px", color: "#047857" }}>Extended Horizon</span>
        </div>
      </div>

      {/* Action Footer */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "4px" }}>
        <button
          type="button"
          onClick={onFocusArc}
          style={{
            padding: "6px 12px",
            borderRadius: "8px",
            backgroundColor: "#059669",
            color: "#FFFFFF",
            border: "none",
            fontSize: "11px",
            fontWeight: 800,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "5px",
            boxShadow: "0 2px 8px rgba(5, 150, 105, 0.3)",
          }}
        >
          <Sparkles size={13} />
          <span>Focus Transfer Arc on Map</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          style={{
            padding: "6px 12px",
            borderRadius: "8px",
            backgroundColor: "transparent",
            color: "var(--ink-muted)",
            border: "1px solid rgba(0, 0, 0, 0.10)",
            fontSize: "11px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Dismiss Callout
        </button>
      </div>
    </div>
  );
}
