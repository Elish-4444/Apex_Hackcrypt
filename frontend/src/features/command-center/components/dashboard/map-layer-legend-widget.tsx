"use client";

import { useState } from "react";
import {
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Cross,
  Eye,
  Layers,
  MapPin,
  Route,
  Shield,
  Siren,
  UsersRound,
  X,
  Zap,
} from "lucide-react";
import type { DispatchLayerKey, DispatchLayerState } from "@/features/command-center/components/dispatch/dispatch.types";

interface MapLayerLegendWidgetProps {
  layers: DispatchLayerState;
  onToggleLayer: (layer: DispatchLayerKey) => void;
  onApplyPreset?: (preset: "clean" | "medical" | "crowd" | "all") => void;
  style?: React.CSSProperties;
}

export function MapLayerLegendWidget({
  layers,
  onToggleLayer,
  onApplyPreset,
  style,
}: MapLayerLegendWidgetProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"layers" | "legend">("layers");

  const activeCount = Object.values(layers).filter(Boolean).length;

  const toggleItems: Array<{
    id: DispatchLayerKey;
    label: string;
    icon: typeof Building2;
    color: string;
    description: string;
  }> = [
    {
      id: "hospitals",
      label: "Hospitals & Emergency Care",
      icon: Cross,
      color: "#DC2626",
      description: "14 Trauma centers, ICU beds, ambulance bays",
    },
    {
      id: "hotels",
      label: "Hotels & Accommodations",
      icon: Building2,
      color: "#D97706",
      description: "28 Guesthouses, ashrams, tent cities",
    },
    {
      id: "crowd",
      label: "Crowd Heatmap & Hotspots",
      icon: UsersRound,
      color: "#EA580C",
      description: "Thermal density contours & cluster zones",
    },
    {
      id: "traffic",
      label: "Road Traffic & Evacuation Routes",
      icon: Route,
      color: "#2563EB",
      description: "Arterial congestion & green corridors",
    },
    {
      id: "cameras",
      label: "Vision AI Public CCTV",
      icon: Camera,
      color: "#0891B2",
      description: "Real-time edge flow & turnstile feeds",
    },
    {
      id: "resources",
      label: "Emergency Dispatch Units",
      icon: Siren,
      color: "#7C3AED",
      description: "Field marshals, fire tenders, patrols",
    },
  ];

  return (
    <div
      suppressHydrationWarning
      className="map-layer-legend-widget"
      style={{
        position: "absolute",
        top: "76px",
        zIndex: 24,
        backgroundColor: "rgba(255, 255, 255, 0.94)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderRadius: "14px",
        border: "1px solid rgba(0, 0, 0, 0.10)",
        boxShadow: "0 8px 30px rgba(0, 0, 0, 0.12)",
        transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        overflow: "hidden",
        fontFamily: "inherit",
        ...style,
      }}
    >
      {/* Pill Header (Click to toggle expansion) */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        role="button"
        tabIndex={0}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "8px 12px",
          cursor: "pointer",
          backgroundColor: isExpanded ? "#F9FAFB" : "#FFFFFF",
          borderBottom: isExpanded ? "1px solid rgba(0, 0, 0, 0.08)" : "none",
          gap: "10px",
          userSelect: "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              width: "24px",
              height: "24px",
              borderRadius: "6px",
              backgroundColor: "rgba(244, 91, 19, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--action-orange, #f45b13)",
            }}
          >
            <Layers size={14} />
          </div>
          <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--ink-charcoal, #1C1B1A)" }}>
            Map Layers & Legend
          </span>
          <span
            style={{
              fontSize: "10px",
              fontWeight: 800,
              padding: "1px 6px",
              borderRadius: "10px",
              backgroundColor: activeCount > 0 ? "rgba(16, 185, 129, 0.15)" : "#F3F4F6",
              color: activeCount > 0 ? "#059669" : "#6B7280",
            }}
          >
            {activeCount} Active
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", color: "var(--ink-muted)" }}>
          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </div>

      {/* Expanded Content Panel */}
      {isExpanded && (
        <div style={{ width: "300px", padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px" }}>
          {/* Sub-tab navigation */}
          <div
            style={{
              display: "flex",
              backgroundColor: "rgba(0, 0, 0, 0.05)",
              borderRadius: "8px",
              padding: "2px",
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab("layers")}
              style={{
                flex: 1,
                padding: "4px 8px",
                borderRadius: "6px",
                border: "none",
                backgroundColor: activeTab === "layers" ? "#FFFFFF" : "transparent",
                color: activeTab === "layers" ? "var(--ink-charcoal)" : "var(--ink-muted)",
                fontSize: "11px",
                fontWeight: 750,
                cursor: "pointer",
                boxShadow: activeTab === "layers" ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              Filter Layers
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("legend")}
              style={{
                flex: 1,
                padding: "4px 8px",
                borderRadius: "6px",
                border: "none",
                backgroundColor: activeTab === "legend" ? "#FFFFFF" : "transparent",
                color: activeTab === "legend" ? "var(--ink-charcoal)" : "var(--ink-muted)",
                fontSize: "11px",
                fontWeight: 750,
                cursor: "pointer",
                boxShadow: activeTab === "legend" ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              Color Legend
            </button>
          </div>

          {activeTab === "layers" ? (
            <>
              {/* Quick Filter Presets */}
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                  Quick Filter Presets
                </span>
                <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => onApplyPreset?.("clean")}
                    style={{
                      padding: "3px 8px",
                      borderRadius: "6px",
                      backgroundColor: "rgba(0, 0, 0, 0.04)",
                      border: "1px solid rgba(0, 0, 0, 0.08)",
                      fontSize: "10px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Clean Map
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyPreset?.("medical")}
                    style={{
                      padding: "3px 8px",
                      borderRadius: "6px",
                      backgroundColor: "rgba(220, 38, 38, 0.08)",
                      border: "1px solid rgba(220, 38, 38, 0.20)",
                      color: "#DC2626",
                      fontSize: "10px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Medical Only
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyPreset?.("crowd")}
                    style={{
                      padding: "3px 8px",
                      borderRadius: "6px",
                      backgroundColor: "rgba(244, 91, 19, 0.08)",
                      border: "1px solid rgba(244, 91, 19, 0.20)",
                      color: "#EA580C",
                      fontSize: "10px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Crowd & Traffic
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyPreset?.("all")}
                    style={{
                      padding: "3px 8px",
                      borderRadius: "6px",
                      backgroundColor: "rgba(0, 0, 0, 0.04)",
                      border: "1px solid rgba(0, 0, 0, 0.08)",
                      fontSize: "10px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Show All
                  </button>
                </div>
              </div>

              {/* Layer Toggle Items */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "240px", overflowY: "auto" }}>
                {toggleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = !!layers[item.id];

                  return (
                    <div
                      key={item.id}
                      onClick={() => onToggleLayer(item.id)}
                      role="button"
                      tabIndex={0}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "7px 10px",
                        borderRadius: "8px",
                        backgroundColor: isActive ? "rgba(0, 0, 0, 0.02)" : "rgba(0, 0, 0, 0.04)",
                        border: `1px solid ${isActive ? "rgba(0, 0, 0, 0.10)" : "transparent"}`,
                        opacity: isActive ? 1 : 0.6,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div
                          style={{
                            width: "22px",
                            height: "22px",
                            borderRadius: "6px",
                            backgroundColor: isActive ? `${item.color}15` : "rgba(0,0,0,0.06)",
                            color: isActive ? item.color : "var(--ink-muted)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Icon size={13} />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column" }}>
                          <span style={{ fontSize: "11px", fontWeight: 750, color: "var(--ink-charcoal)" }}>
                            {item.label}
                          </span>
                          <span style={{ fontSize: "9.5px", color: "var(--ink-muted)" }}>
                            {item.description}
                          </span>
                        </div>
                      </div>

                      {/* Custom Checkbox Pill */}
                      <div
                        style={{
                          width: "18px",
                          height: "18px",
                          borderRadius: "4px",
                          backgroundColor: isActive ? item.color : "transparent",
                          border: `1.5px solid ${isActive ? item.color : "#9CA3AF"}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#FFFFFF",
                        }}
                      >
                        {isActive && <Check size={12} strokeWidth={3} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* Visual Color Legend Tab */
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "11px" }}>
              {/* Crowd Density Gradient */}
              <div>
                <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                  Crowd Density Scale (Fruin)
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginTop: "4px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#22c55e" }} />
                    <span style={{ color: "var(--ink-charcoal)" }}>&lt; 2 ppl/m² · Free Flow (LOS A/B)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#eab308" }} />
                    <span style={{ color: "var(--ink-charcoal)" }}>2–4 ppl/m² · Noticeable Delay (LOS C/D)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#f97316" }} />
                    <span style={{ color: "var(--ink-charcoal)" }}>4–6 ppl/m² · Unstable Shuffling (LOS E)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "12px", height: "12px", borderRadius: "3px", backgroundColor: "#ef4444" }} />
                    <span style={{ color: "var(--ink-charcoal)" }}>&gt; 6 ppl/m² · Standstill / Crush Hazard (LOS F)</span>
                  </div>
                </div>
              </div>

              {/* Road Congestion */}
              <div>
                <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                  Road Network Status
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginTop: "4px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "20px", height: "4px", borderRadius: "2px", backgroundColor: "#10b981" }} />
                    <span>Emergency Corridor Open</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "20px", height: "4px", borderRadius: "2px", backgroundColor: "#ef4444" }} />
                    <span>Severe Gridlock (Stationary Queue)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "20px", height: "4px", borderRadius: "2px", background: "linear-gradient(90deg, #F45B13, #10B981)" }} />
                    <span>Anti-Herding Transfer Arc (Ramkund → Tapovan)</span>
                  </div>
                </div>
              </div>

              {/* POI Legend */}
              <div>
                <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                  Facility Types
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginTop: "4px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Cross size={13} style={{ color: "#DC2626" }} />
                    <span>Hospital / ICU</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Building2 size={13} style={{ color: "#D97706" }} />
                    <span>Hotel / Ashrams</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Camera size={13} style={{ color: "#0891B2" }} />
                    <span>Vision AI CCTV</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <Siren size={13} style={{ color: "#7C3AED" }} />
                    <span>Patrol Marshals</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
