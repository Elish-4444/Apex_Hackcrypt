"use client";

import React, { useState } from "react";
import { CheckCircle2, ChevronRight, Sliders, AlertCircle, ArrowRight } from "lucide-react";
import type { BeforeAfterComparisonData } from "@/contracts/unified-diagnostic.types";

interface BeforeAfterVisualComparatorProps {
  comparison: BeforeAfterComparisonData;
}

export function BeforeAfterVisualComparator({ comparison }: BeforeAfterVisualComparatorProps) {
  const [activeTab, setActiveTab] = useState<"before" | "after" | "split">("split");
  const [timelineMinutes, setTimelineMinutes] = useState(30);

  const activeData = activeTab === "before" ? comparison.before : comparison.after;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        height: "100%",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* Top Toggle Controls */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <div
          style={{
            display: "flex",
            backgroundColor: "#FAF9F5",
            borderRadius: "8px",
            padding: "3px",
            border: "1px solid rgba(0,0,0,0.08)",
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab("split")}
            style={{
              padding: "5px 12px",
              borderRadius: "6px",
              border: "none",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              backgroundColor: activeTab === "split" ? "#FFFFFF" : "transparent",
              color: activeTab === "split" ? "#14181F" : "#7B7666",
              boxShadow: activeTab === "split" ? "0 1px 4px rgba(0,0,0,0.1)" : "none",
            }}
          >
            Split View (Before vs After)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("before")}
            style={{
              padding: "5px 12px",
              borderRadius: "6px",
              border: "none",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              backgroundColor: activeTab === "before" ? "#DC2626" : "transparent",
              color: activeTab === "before" ? "#FFFFFF" : "#7B7666",
              boxShadow: activeTab === "before" ? "0 1px 4px rgba(220,38,38,0.2)" : "none",
            }}
          >
            Before Plan (Now)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("after")}
            style={{
              padding: "5px 12px",
              borderRadius: "6px",
              border: "none",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              backgroundColor: activeTab === "after" ? "#16A34A" : "transparent",
              color: activeTab === "after" ? "#FFFFFF" : "#7B7666",
              boxShadow: activeTab === "after" ? "0 1px 4px rgba(22,163,74,0.2)" : "none",
            }}
          >
            After Plan (T+30m)
          </button>
        </div>

        <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748B" }}>
          Target: <strong>{comparison.locationName}</strong>
        </div>
      </div>

      {/* Visual Canvas Area */}
      <div
        style={{
          flex: 1,
          minHeight: "260px",
          borderRadius: "12px",
          border: "1px solid rgba(0,0,0,0.12)",
          backgroundColor: "#0F172A",
          position: "relative",
          overflow: "hidden",
          display: "flex",
        }}
      >
        {activeTab === "split" ? (
          /* Split View Layout */
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", width: "100%", height: "100%" }}>
            {/* Left Side: BEFORE */}
            <div
              style={{
                position: "relative",
                borderRight: "2px dashed rgba(255,255,255,0.2)",
                padding: "12px",
                background: "radial-gradient(ellipse at 40% 50%, rgba(220,38,38,0.7) 0%, rgba(15,23,42,0.85) 75%)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    padding: "3px 8px",
                    borderRadius: "4px",
                    backgroundColor: "#DC2626",
                    color: "#FFFFFF",
                  }}
                >
                  BEFORE PLAN (NOW)
                </span>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#FCA5A5" }}>
                  {comparison.before.statusBadgeText}
                </span>
              </div>

              {/* Pin markers */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", margin: "14px 0" }}>
                {comparison.before.points.map((pt) => (
                  <div
                    key={pt.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      backgroundColor: "rgba(0,0,0,0.6)",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: pt.isSafe ? "#86EFAC" : "#FCA5A5",
                      border: pt.isSafe ? "1px solid rgba(34,197,94,0.3)" : "1px solid rgba(220,38,38,0.4)",
                    }}
                  >
                    <span>{pt.stateLabel}</span>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: "10.5px", color: "#F87171", fontWeight: 600 }}>
                ⚠️ High Crush Hazard at Ingress Point
              </div>
            </div>

            {/* Right Side: AFTER */}
            <div
              style={{
                position: "relative",
                padding: "12px",
                background: "radial-gradient(ellipse at 60% 50%, rgba(22,163,74,0.55) 0%, rgba(15,23,42,0.85) 75%)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    padding: "3px 8px",
                    borderRadius: "4px",
                    backgroundColor: "#16A34A",
                    color: "#FFFFFF",
                  }}
                >
                  AFTER PROPOSED PLAN (T+{comparison.after.clearanceTimeMinutes}M)
                </span>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#86EFAC" }}>
                  {comparison.after.statusBadgeText}
                </span>
              </div>

              {/* Pin markers */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", margin: "14px 0" }}>
                {comparison.after.points.map((pt) => (
                  <div
                    key={pt.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      backgroundColor: "rgba(0,0,0,0.6)",
                      padding: "4px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: pt.isSafe ? "#86EFAC" : "#FDE047",
                      border: "1px solid rgba(34,197,94,0.4)",
                    }}
                  >
                    <span>{pt.stateLabel}</span>
                  </div>
                ))}
              </div>

              <div style={{ fontSize: "10.5px", color: "#4ADE80", fontWeight: 600 }}>
                ✓ Safe Crowd Outflow & Diversion Route Active
              </div>
            </div>
          </div>
        ) : (
          /* Single Tab View (Full Canvas) */
          <div
            style={{
              width: "100%",
              height: "100%",
              padding: "16px",
              background:
                activeTab === "before"
                  ? "radial-gradient(ellipse at 50% 50%, rgba(220,38,38,0.7) 0%, rgba(15,23,42,0.9) 75%)"
                  : "radial-gradient(ellipse at 50% 50%, rgba(22,163,74,0.65) 0%, rgba(15,23,42,0.9) 75%)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  backgroundColor: activeTab === "before" ? "#DC2626" : "#16A34A",
                  color: "#FFFFFF",
                }}
              >
                {activeData.title}
              </span>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: activeTab === "before" ? "#FCA5A5" : "#86EFAC",
                }}
              >
                {activeData.statusBadgeText}
              </span>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", margin: "20px 0" }}>
              {activeData.points.map((pt) => (
                <div
                  key={pt.id}
                  style={{
                    backgroundColor: "rgba(0,0,0,0.65)",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: pt.isSafe ? "#86EFAC" : "#FCA5A5",
                    border: pt.isSafe ? "1px solid rgba(34,197,94,0.4)" : "1px solid rgba(220,38,38,0.5)",
                  }}
                >
                  {pt.stateLabel}
                </div>
              ))}
            </div>

            <div style={{ fontSize: "11.5px", color: "#E2E8F0", fontWeight: 500 }}>
              {activeTab === "before"
                ? "Immediate intervention required to relieve queue backpressure."
                : `Plan delivers safe crowd clearance in approximately ${comparison.after.clearanceTimeMinutes} minutes.`}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Timeline Scrubber */}
      <div
        style={{
          backgroundColor: "#FAF9F5",
          borderRadius: "10px",
          padding: "10px 14px",
          border: "1px solid rgba(0,0,0,0.08)",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11.5px", fontWeight: 700 }}>
          <span style={{ color: "#DC2626" }}>● Now (Very Crowded)</span>
          <span style={{ color: "#D97706" }}>● 15 Mins (Crowded)</span>
          <span style={{ color: "#16A34A" }}>● 30 Mins (Safe & Normal)</span>
        </div>

        <input
          type="range"
          min="0"
          max="30"
          step="5"
          value={timelineMinutes}
          onChange={(e) => setTimelineMinutes(Number(e.target.value))}
          style={{ width: "100%", accentColor: "#F45B13", cursor: "pointer" }}
        />

        <div style={{ fontSize: "11px", color: "#7B7666", textAlign: "center" }}>
          *Simulated timeline: Drag slider to see expected crowd reduction at T+{timelineMinutes} minutes.*
        </div>
      </div>
    </div>
  );
}
