"use client";

import { useState, useEffect, useTransition } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Gauge,
  Hotel,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import {
  calculateSimulationState,
  type SimulationStateMetrics,
} from "@/features/command-center/lib/simulation-math";
import { vantageApiClient } from "@/services/api-client";

interface ScenarioSimulationBarProps {
  onMetricsChange?: (metrics: SimulationStateMetrics) => void;
  onAntiHerdingTransfer?: (transferDetails: any) => void;
  onSimulationChange?: (crowd: number, antiHerding: boolean) => void;
  onOpenBlueprint?: () => void;
  style?: React.CSSProperties;
}

const PRESETS = [
  { label: "Morning Normal", crowd: 1000, description: "Free flow, zero deficit" },
  { label: "Pre-Ritual Gathering", crowd: 10000, description: "Approaching capacity, watch tier" },
  { label: "Auspicious Snan Peak", crowd: 22000, description: "Critical crush & bed shortage" },
];

export function ScenarioSimulationBar({
  onMetricsChange,
  onAntiHerdingTransfer,
  onSimulationChange,
  onOpenBlueprint,
  style,
}: ScenarioSimulationBarProps) {
  const [crowdCount, setCrowdCount] = useState<number>(8000); // Live baseline
  const [antiHerdingActive, setAntiHerdingActive] = useState<boolean>(false);
  const [isSimulatingApi, setIsSimulatingApi] = useState<boolean>(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [isPending, startTransition] = useTransition();

  // Instant local mathematical evaluation (60 FPS)
  const metrics = calculateSimulationState(crowdCount, antiHerdingActive);

  // Notify parent component of updated metrics
  useEffect(() => {
    onMetricsChange?.(metrics);
    onSimulationChange?.(crowdCount, antiHerdingActive);
  }, [crowdCount, antiHerdingActive]);

  // Debounced sync with FastAPI backend
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setIsSimulatingApi(true);
        await vantageApiClient.simulations.run({
          scenarioName: `Interactive Slider (${crowdCount} people)`,
          zoneId: "zone-ramkund",
          targetZoneCrowd: crowdCount,
          antiHerdingActive,
          trafficCongestionPercent: metrics.trafficCongestionPercent,
          horizonMinutes: 0,
        });
      } catch (err) {
        // Backend logging without blocking UI
        console.debug("Backend simulation sync notice:", err);
      } finally {
        setIsSimulatingApi(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [crowdCount, antiHerdingActive]);

  const handleSliderChange = (newVal: number) => {
    startTransition(() => {
      setCrowdCount(newVal);
    });
  };

  const handleToggleAntiHerding = async () => {
    const nextState = !antiHerdingActive;
    setAntiHerdingActive(nextState);
    onSimulationChange?.(crowdCount, nextState);
    onOpenBlueprint?.();

    if (nextState) {
      try {
        const result = await vantageApiClient.simulations.optimizeAntiHerding({
          sourceZoneId: "zone-ramkund",
          targetSectorId: "zone-tapovan",
          simulatedCrowd: crowdCount,
        });
        onAntiHerdingTransfer?.(result);
      } catch (err) {
        console.debug("Anti-herding optimization API notice:", err);
      }
    }
  };

  const handleResetToLive = () => {
    setCrowdCount(8000);
    setAntiHerdingActive(false);
  };

  const tierColors = {
    normal: { bg: "#ECFDF5", border: "#10B981", text: "#065F46" },
    watch: { bg: "#EFF6FF", border: "#3B82F6", text: "#1E40AF" },
    warning: { bg: "#FFFBEB", border: "#F59E0B", text: "#92400E" },
    critical: { bg: "#FEF2F2", border: "#EF4444", text: "#991B1B" },
  };

  const activeColor = tierColors[metrics.overallRiskTier];

  if (isCollapsed) {
    return (
      <div
        suppressHydrationWarning
        className="digital-twin-simulator-pill"
        onClick={() => setIsCollapsed(false)}
        role="button"
        tabIndex={0}
        aria-label="Expand Digital Twin Simulator"
        style={{
          ...style,
          position: "absolute",
          bottom: "16px",
          left: "50%",
          right: "auto",
          transform: "translateX(-50%)",
          zIndex: 22,
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          borderRadius: "999px",
          border: `1.5px solid ${activeColor.border}`,
          boxShadow: "0 8px 30px rgba(0, 0, 0, 0.15), 0 2px 6px rgba(0, 0, 0, 0.08)",
          padding: "8px 18px",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          cursor: "pointer",
          transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
        title="Click to expand Digital Twin Simulator"
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            fontWeight: 800,
            color: activeColor.text,
          }}
        >
          <Activity size={14} style={{ color: activeColor.border }} />
          <span>Digital Twin Simulator</span>
        </div>
        <span style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 700 }}>·</span>
        <span
          style={{
            padding: "2px 8px",
            borderRadius: "6px",
            backgroundColor: activeColor.bg,
            border: `1px solid ${activeColor.border}`,
            color: activeColor.text,
            fontSize: "10px",
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          {metrics.overallRiskTier}
        </span>
        <span style={{ fontSize: "11px", color: "var(--ink-charcoal, #1C1B1A)", fontWeight: 700 }}>
          {metrics.crowd.toLocaleString()} visitors
        </span>
        <ChevronUp size={15} style={{ color: "var(--ink-muted)" }} />
      </div>
    );
  }

  return (
    <div
      suppressHydrationWarning
      className="scenario-simulation-bar"
      style={{
        position: "absolute",
        bottom: "16px",
        left: "356px",
        right: "16px",
        zIndex: 22,
        backgroundColor: "rgba(255, 255, 255, 0.95)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderRadius: "16px",
        border: `1.5px solid ${antiHerdingActive ? "#10B981" : "rgba(0, 0, 0, 0.10)"}`,
        boxShadow: antiHerdingActive
          ? "0 12px 40px rgba(16, 185, 129, 0.20), 0 4px 12px rgba(0, 0, 0, 0.08)"
          : "0 12px 36px rgba(0, 0, 0, 0.12), 0 4px 12px rgba(0, 0, 0, 0.06)",
        padding: "14px 20px",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        transition: "all 0.25s ease",
        ...style,
      }}
    >
      {/* Top Header Row: Title, Presets, Reset */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              borderRadius: "8px",
              backgroundColor: activeColor.bg,
              border: `1px solid ${activeColor.border}`,
              color: activeColor.text,
              fontSize: "11px",
              fontWeight: 800,
              letterSpacing: "0.04em",
              textTransform: "uppercase",
            }}
          >
            <Activity size={13} />
            <span>Digital Twin Simulator</span>
            <span>·</span>
            <span>{metrics.overallRiskTier.toUpperCase()}</span>
          </div>

          <span style={{ fontSize: "11px", color: "var(--ink-muted)", fontWeight: 600 }}>
            Dadar TT Circle · Deterministic Traffic Models Active
          </span>
        </div>

        {/* Preset Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setCrowdCount(p.crowd);
                setAntiHerdingActive(false);
              }}
              style={{
                padding: "4px 10px",
                borderRadius: "6px",
                backgroundColor: crowdCount === p.crowd ? "var(--ink-charcoal, #1C1B1A)" : "rgba(0, 0, 0, 0.04)",
                color: crowdCount === p.crowd ? "#FFFFFF" : "var(--ink-charcoal, #1C1B1A)",
                border: "1px solid rgba(0, 0, 0, 0.08)",
                fontSize: "11px",
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
              title={p.description}
            >
              {p.label} ({p.crowd.toLocaleString()})
            </button>
          ))}

          <button
            type="button"
            onClick={handleResetToLive}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              backgroundColor: "transparent",
              color: "var(--ink-muted)",
              border: "1px solid rgba(0, 0, 0, 0.08)",
              fontSize: "11px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
            title="Reset to Live Observed Baseline"
          >
            <RotateCcw size={12} />
            <span>Live</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed(true)}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              backgroundColor: "rgba(0, 0, 0, 0.03)",
              color: "var(--ink-muted)",
              border: "1px solid rgba(0, 0, 0, 0.08)",
              fontSize: "11px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              transition: "all 0.15s ease",
            }}
            title="Collapse Digital Twin Simulator floating panel"
          >
            <ChevronDown size={12} />
            <span>Collapse</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Row: Slider + Key Metrics + Anti-Herding Action */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1.8fr 1fr", gap: "16px", alignItems: "center" }}>
        {/* Column 1: Crowd Slider Control */}
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)" }}>
              Simulated Inflow Crowd
            </span>
            <span style={{ fontSize: "16px", fontWeight: 900, color: "var(--ink-charcoal, #1C1B1A)" }}>
              {metrics.crowd.toLocaleString()} <span style={{ fontSize: "11px", fontWeight: 600, color: "var(--ink-muted)" }}>visitors</span>
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--ink-muted)" }}>1K</span>
            <input
              type="range"
              min={1000}
              max={30000}
              step={250}
              value={crowdCount}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              style={{
                flex: 1,
                accentColor: metrics.overallRiskTier === "critical" ? "#EF4444" : "var(--action-orange, #f45b13)",
                cursor: "pointer",
                height: "6px",
              }}
            />
            <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--ink-muted)" }}>30K</span>
          </div>

          <div style={{ fontSize: "10.5px", color: "var(--ink-muted)", display: "flex", justifyContent: "space-between" }}>
            <span>Cap: {metrics.safeCapacity.toLocaleString()}</span>
            <span>Surge Cap: {metrics.surgeCapacity.toLocaleString()}</span>
          </div>
        </div>

        {/* Column 2: Live Evaluated Mathematical KPI Chips */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
          {/* Fruin Density */}
          <div
            style={{
              padding: "6px 8px",
              borderRadius: "8px",
              backgroundColor: "rgba(0, 0, 0, 0.03)",
              border: "1px solid rgba(0, 0, 0, 0.06)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span style={{ fontSize: "9.5px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Fruin Density
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: "4px", marginTop: "2px" }}>
              <span style={{ fontSize: "13.5px", fontWeight: 800, color: metrics.densityPeoplePerSqM >= 4.0 ? "#DC2626" : "inherit" }}>
                {metrics.densityPeoplePerSqM}
              </span>
              <span style={{ fontSize: "9px", color: "var(--ink-muted)" }}>ppl/m²</span>
            </div>
            <span style={{ fontSize: "9px", fontWeight: 700, color: metrics.densityPeoplePerSqM >= 4.0 ? "#DC2626" : "#2563EB" }}>
              LOS {metrics.fruinLevelOfService}
            </span>
          </div>

          {/* Weidmann Speed */}
          <div
            style={{
              padding: "6px 8px",
              borderRadius: "8px",
              backgroundColor: "rgba(0, 0, 0, 0.03)",
              border: "1px solid rgba(0, 0, 0, 0.06)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span style={{ fontSize: "9.5px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Walk Velocity
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: "4px", marginTop: "2px" }}>
              <span style={{ fontSize: "13.5px", fontWeight: 800, color: metrics.walkingVelocityKmH <= 1.0 ? "#DC2626" : "inherit" }}>
                {metrics.walkingVelocityKmH}
              </span>
              <span style={{ fontSize: "9px", color: "var(--ink-muted)" }}>km/h</span>
            </div>
            <span style={{ fontSize: "9px", color: "var(--ink-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {metrics.walkingVelocityKmH <= 1.0 ? "Crush Standstill" : metrics.walkingVelocityKmH <= 2.5 ? "Slow Shuffle" : "Free Walk"}
            </span>
          </div>

          {/* Time to Breach */}
          <div
            style={{
              padding: "6px 8px",
              borderRadius: "8px",
              backgroundColor: metrics.timeToBreachMinutes === 0 ? "#FEE2E2" : "rgba(0, 0, 0, 0.03)",
              border: `1px solid ${metrics.timeToBreachMinutes === 0 ? "#EF4444" : "rgba(0, 0, 0, 0.06)"}`,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span style={{ fontSize: "9.5px", fontWeight: 700, color: metrics.timeToBreachMinutes === 0 ? "#991B1B" : "var(--ink-muted)", textTransform: "uppercase" }}>
              Time to Breach
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: "3px", marginTop: "2px" }}>
              <span style={{ fontSize: "13.5px", fontWeight: 800, color: metrics.timeToBreachMinutes === 0 ? "#DC2626" : "inherit" }}>
                {metrics.timeToBreachMinutes === null ? "Safe" : metrics.timeToBreachMinutes === 0 ? "0 min" : `${metrics.timeToBreachMinutes}m`}
              </span>
            </div>
            <span style={{ fontSize: "9px", fontWeight: 700, color: metrics.timeToBreachMinutes === 0 ? "#DC2626" : "var(--ink-muted)" }}>
              {metrics.timeToBreachMinutes === 0 ? "BREACHED" : metrics.timeToBreachMinutes === null ? "No Breach" : "Impending"}
            </span>
          </div>

          {/* Transit & Bed Shortage */}
          <div
            style={{
              padding: "6px 8px",
              borderRadius: "8px",
              backgroundColor: metrics.coreBedShortage > 0 ? "#FEF3C7" : "rgba(0, 0, 0, 0.03)",
              border: `1px solid ${metrics.coreBedShortage > 0 ? "#F59E0B" : "rgba(0, 0, 0, 0.06)"}`,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span style={{ fontSize: "9.5px", fontWeight: 700, color: metrics.coreBedShortage > 0 ? "#92400E" : "var(--ink-muted)", textTransform: "uppercase" }}>
              Bed Deficit
            </span>
            <div style={{ display: "flex", alignItems: "baseline", gap: "3px", marginTop: "2px" }}>
              <span style={{ fontSize: "13.5px", fontWeight: 800, color: metrics.coreBedShortage > 0 ? "#D97706" : "#059669" }}>
                {metrics.coreBedShortage > 0 ? `-${metrics.coreBedShortage.toLocaleString()}` : "0"}
              </span>
            </div>
            <span style={{ fontSize: "9px", fontWeight: 700, color: metrics.coreBedShortage > 0 ? "#D97706" : "#059669" }}>
              {metrics.coreBedShortage > 0 ? `${metrics.delayedBusesCount} Buses Halted` : "100% Absorbed"}
            </span>
          </div>
        </div>

        {/* Column 3: Anti-Herding Rebalancer Action Trigger */}
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <button
            type="button"
            onClick={handleToggleAntiHerding}
            style={{
              padding: "10px 14px",
              borderRadius: "10px",
              background: antiHerdingActive
                ? "linear-gradient(135deg, #10B981, #059669)"
                : "linear-gradient(135deg, #F45B13, #E04E0B)",
              color: "#FFFFFF",
              border: "none",
              boxShadow: antiHerdingActive
                ? "0 4px 16px rgba(16, 185, 129, 0.35)"
                : "0 4px 16px rgba(244, 91, 19, 0.35)",
              fontSize: "11.5px",
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              transition: "all 0.2s ease",
            }}
          >
            <Zap size={15} />
            <span>{antiHerdingActive ? "Anti-Herding ACTIVE" : "Execute Anti-Herding"}</span>
          </button>

          <span
            style={{
              fontSize: "9.5px",
              color: antiHerdingActive ? "#059669" : "var(--ink-muted)",
              fontWeight: antiHerdingActive ? 800 : 500,
              textAlign: "center",
            }}
          >
            {antiHerdingActive
              ? "⚡ Diverting 35% to BKC–Sion & Dharavi Bypass"
              : "Distributes surge across parallel relief corridors"}
          </span>

          {antiHerdingActive && (
            <button
              type="button"
              onClick={onOpenBlueprint}
              style={{
                background: "none",
                border: "none",
                color: "#059669",
                fontSize: "10px",
                fontWeight: 800,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "3px",
                textDecoration: "underline",
              }}
            >
              <span>View Blueprint Details</span>
              <ArrowRight size={10} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
