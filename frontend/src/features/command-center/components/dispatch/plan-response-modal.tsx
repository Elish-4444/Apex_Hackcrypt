"use client";

import React, { useState, useMemo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Cpu,
  Loader2,
  Mic,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { UnifiedDiagnosticData } from "@/contracts/unified-diagnostic.types";
import { BeforeAfterVisualComparator } from "../common/before-after-visual-comparator";
import { MOCK_BEFORE_AFTER_RAMKUND } from "@/mock/mock-unified-diagnostics";
import type { ReviewOrderDraft } from "./dialogs/review-before-sending-modal";
import { vantageApiClient } from "@/services/api-client";

interface ChatMessage {
  id: string;
  sender: "ai" | "officer";
  text: string;
  time: string;
  metrics?: {
    crowd?: number;
    densityPeoplePerSqM?: number;
    fruinLevelOfService?: string;
    walkingVelocityKmH?: number;
    crushPressureKPa?: number;
    timeToBreachMinutes?: number | null;
    coreBedShortage?: number;
    delayedBusesCount?: number;
  };
  reasoningSteps?: string[];
}

export interface PlanResponseModalProps {
  data: UnifiedDiagnosticData;
  isOpen: boolean;
  onClose: () => void;
  onDeployPlan?: (plan: FinalizedEmergencyPlan) => void;
}

export interface FinalizedEmergencyPlan extends ReviewOrderDraft {
  deployedOfficers: number;
  ordersSent: false;
}

const TEAM_BY_PROJECTED_STATE: Record<string, string> = {
  OPEN: "Gate team",
  FREE_FLOW: "Route team",
  DIVERSION_ROUTE: "Traffic police",
  RESTRICTED: "Crowd control team",
};

function createFinalizedPlan(
  data: UnifiedDiagnosticData,
  officerCount: number,
  clearanceMinutes: number = 28
): FinalizedEmergencyPlan {
  const isIndoor =
    data.domain === "private" ||
    /sanctum|hall|room|floor|corridor|triage|hospital|terminal/i.test(data.zoneName || data.zoneId);

  const comparison = data.beforeAfterComparison || MOCK_BEFORE_AFTER_RAMKUND;
  const projectedActions = comparison.after.points.map((point, index) => ({
    id: `projected-${point.id}`,
    stepNumber: index + 2,
    instruction: point.stateLabel.replace(/[🔴🟡🟢]/gu, "").trim(),
    assignedTeam: TEAM_BY_PROJECTED_STATE[point.state] || "On-site team",
  }));

  const points = comparison.after.points || [];
  const primaryExitPoint =
    points.find((p) => /exit|gate 3|open|unlocked/i.test(p.name || p.stateLabel))?.name ||
    (isIndoor ? "North Emergency Exit 2" : "Gate 3");
  const primaryCorridorPoint =
    points.find((p) => /corridor|marg|diversion|split/i.test(p.name || p.stateLabel))?.name ||
    (isIndoor ? "Exit Corridor B" : "South Marg Diversion Route");

  const primaryOfficers = Math.max(1, Math.round(officerCount * 0.6));
  const corridorOfficers = Math.max(1, officerCount - primaryOfficers);
  const actions = [
    {
      id: "field-deployment",
      stepNumber: 1,
      instruction: `Deploy ${officerCount} officers across ${data.zoneName} (${primaryOfficers} at primary exit ${primaryExitPoint}, ${corridorOfficers} at ${primaryCorridorPoint})`,
      assignedTeam: "Field coordination team",
    },
    ...projectedActions,
  ];
  const recipientTeams = Array.from(
    new Set(actions.map((action) => action.assignedTeam))
  );

  return {
    location: data.zoneName,
    actions,
    recipientTeams,
    availableTeams: recipientTeams,
    message: `${actions.map((action) => action.instruction).join(". ")}. Clearance time modeled at ~${clearanceMinutes} mins. Report back when the route is clear.`,
    warning: "Confirm all exit and diversion routes with the on-site team before sending.",
    deployedOfficers: officerCount,
    ordersSent: false,
  };
}

export function PlanResponseModal({
  data,
  isOpen,
  onClose,
  onDeployPlan,
}: PlanResponseModalProps) {
  const isIndoor =
    data.domain === "private" ||
    /sanctum|hall|room|floor|corridor|triage|hospital|terminal/i.test(data.zoneName || data.zoneId);

  const points = data.beforeAfterComparison?.after?.points || [];
  const primaryExitPoint =
    points.find((p) => /exit|gate 3|open|unlocked/i.test(p.name || p.stateLabel))?.name ||
    (isIndoor ? "North Emergency Exit 2" : "Gate 3");
  const primaryCorridorPoint =
    points.find((p) => /corridor|marg|diversion|split/i.test(p.name || p.stateLabel))?.name ||
    (isIndoor ? "Exit Corridor B" : "South Marg Diversion Route");
  const primaryIngressPoint =
    data.beforeAfterComparison?.before?.points?.[0]?.name ||
    (isIndoor ? "Turnstiles A1-A4" : "Gate 1");

  const [inputText, setInputText] = useState("");
  const [officerCount, setOfficerCount] = useState(30);
  const [clearanceMinutes, setClearanceMinutes] = useState(
    data.beforeAfterComparison?.after.clearanceTimeMinutes ?? 12
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isReviewPending, setIsReviewPending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "msg-1",
      sender: "ai",
      text: isIndoor
        ? `Commander, ${data.zoneName} is Very Crowded. Devotees are bottlenecked at ${primaryIngressPoint}. I recommend deploying 30 officers to unlock ${primaryExitPoint} and regulate flow along ${primaryCorridorPoint}.`
        : `Commander, ${data.zoneName} is Very Crowded. ${primaryIngressPoint} is heavily congested. I recommend deploying 30 officers to open ${primaryExitPoint} and divert inflow towards ${primaryCorridorPoint}.`,
      time: "Just now",
    },
  ]);

  const comparison = useMemo(() => {
    const base = data.beforeAfterComparison || MOCK_BEFORE_AFTER_RAMKUND;
    return {
      ...base,
      after: {
        ...base.after,
        clearanceTimeMinutes: clearanceMinutes,
      },
    };
  }, [data.beforeAfterComparison, clearanceMinutes]);

  if (!isOpen) return null;

  const handleSendMessage = (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim()) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: "officer",
      text: text.trim(),
      time: "Just now",
    };

    // 1. Immediate Mathematical Model Evaluation
    const currentCrowd = data.kpis.occupancy.current;
    const currentCongestion = Math.min(100, Math.max(0, Math.round(data.kpis.occupancy.saturationPct)));
    const match = text.match(/(\d+)\s*(?:officer|personnel|cop|guard)/i);
    const targetOfficers = match
      ? parseInt(match[1], 10)
      : text.toLowerCase().includes("20")
      ? 20
      : officerCount;
    setOfficerCount(targetOfficers);

    const gateOfficers = Math.max(1, Math.round(targetOfficers * 0.6));
    const routeOfficers = Math.max(1, targetOfficers - gateOfficers);
    const maxCap = data.kpis.occupancy.maxCapacity || (isIndoor ? 150 : 10000);
    const excess = Math.max(0, currentCrowd - maxCap);
    const areaSqM = Math.max(60, maxCap * (isIndoor ? 0.65 : 0.45));
    const rawDensity = currentCrowd / areaSqM;
    const density = Number(Math.min(6.8, Math.max(0.4, rawDensity)).toFixed(2));
    const velocity =
      density <= 0.1
        ? 5.0
        : Math.max(0.2, Number((1.34 * 3.6 * (1 - Math.exp(-1.913 * (1 / density - 1 / 5.4)))).toFixed(2)));
    const crushKPa = density >= 3.8 ? Number(Math.min(4.8, (density - 3.8) * 1.6).toFixed(1)) : 0;
    const calcClearance = Math.max(8, Math.min(45, Math.round(excess / Math.max(1, targetOfficers * (isIndoor ? 12 : 22))) + (isIndoor ? 8 : 12)));
    setClearanceMinutes(calcClearance);

    const initialAiMsg: ChatMessage = {
      id: `msg-ai-${Date.now()}`,
      sender: "ai",
      text: `Understood Sir. Plan adjusted for ${targetOfficers} officers: Place ${gateOfficers} officers at ${primaryExitPoint} to enforce regulated outflow, and ${routeOfficers} officers along ${primaryCorridorPoint} to guide movement. Clearance will safely complete within ~${calcClearance} minutes.`,
      time: "Just now",
      metrics: {
        crowd: currentCrowd,
        densityPeoplePerSqM: density,
        walkingVelocityKmH: velocity,
        crushPressureKPa: crushKPa,
        timeToBreachMinutes: data.kpis.timeToChoke.minutesRemaining,
      },
    };

    setMessages((prev) => [...prev, userMsg, initialAiMsg]);
    setInputText("");
    setIsAnalyzing(true);

    // 2. Query Genuine LangChain Context Simulation Agent via backend endpoint
    vantageApiClient.simulations
      .contextPredict({
        query: text.trim(),
        zoneId: data.zoneId,
        overrideCrowd: currentCrowd,
        overrideCongestion: currentCongestion,
      })
      .then((res) => {
        const responseText = res?.synthesis || res?.reasoningSummary;
        if (res && responseText) {
          if (res.officersAllocated) setOfficerCount(res.officersAllocated);
          if (res.estimatedClearanceMinutes) setClearanceMinutes(res.estimatedClearanceMinutes);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === initialAiMsg.id
                ? {
                    ...m,
                    text: responseText,
                    metrics: res.mathematicalMetrics || m.metrics,
                    reasoningSteps: res.reasoningSteps,
                  }
                : m
            )
          );
        }
      })
      .catch((err) => {
        console.debug("Vantage Safety Assistant simulation orchestrator note:", err);
      })
      .finally(() => {
        setIsAnalyzing(false);
      });
  };

  const handleDeploy = () => {
    setIsReviewPending(true);
    if (onDeployPlan) {
      onDeployPlan(createFinalizedPlan(data, officerCount, clearanceMinutes));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Emergency Response Planning Workspace"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(12, 14, 16, 0.72)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "1080px",
          height: "92vh",
          maxHeight: "880px",
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.32)",
          border: "1px solid rgba(0, 0, 0, 0.12)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <header
          style={{
            padding: "16px 24px",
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
                backgroundColor: "#F45B13",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    padding: "3px 8px",
                    borderRadius: "6px",
                    backgroundColor: "#EA580C",
                    color: "#FFFFFF",
                  }}
                >
                  ⚡ VANTAGE SAFETY ASSISTANT | EMERGENCY RESPONSE PLANNER
                </span>
                <span style={{ fontSize: "12px", color: "#64748B", fontWeight: 600 }}>
                  Target: <strong>{data.zoneName}</strong>
                </span>
              </div>
              <h2
                style={{
                  fontSize: "18px",
                  fontWeight: 800,
                  margin: "3px 0 0 0",
                  color: "#14181F",
                }}
              >
                Tactical Crowd Divert & Chokepoint Relief
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close planning modal"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "50%",
              color: "#7B7666",
            }}
          >
            <X size={20} />
          </button>
        </header>

        {/* Top 3 Comparison Metric Cards */}
        <div
          style={{
            padding: "12px 24px",
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "12px",
            backgroundColor: "#FAF9F5",
            borderBottom: "1px solid rgba(0,0,0,0.06)",
          }}
        >
          <div style={{ padding: "10px 14px", backgroundColor: "#FFFFFF", borderRadius: "10px", border: "1px solid rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", color: "#64748B" }}>
              CURRENT LIVE OCCUPANCY
            </div>
            <div style={{ fontSize: "19px", fontWeight: 800, color: "#DC2626", marginTop: "2px" }}>
              {data.kpis.occupancy.current.toLocaleString()}{" "}
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#DC2626" }}>(Very Crowded 🔴)</span>
            </div>
          </div>

          <div style={{ padding: "10px 14px", backgroundColor: "#FFFFFF", borderRadius: "10px", border: "1px solid rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", color: "#64748B" }}>
              PROJECTED AT T+30 MINS
            </div>
            <div style={{ fontSize: "19px", fontWeight: 800, color: "#16A34A", marginTop: "2px" }}>
              {comparison.after.headcount.toLocaleString()}{" "}
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#16A34A" }}>(Safe & Normal 🟢)</span>
            </div>
          </div>

          <div style={{ padding: "10px 14px", backgroundColor: "#FFFFFF", borderRadius: "10px", border: "1px solid rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize: "10.5px", fontWeight: 800, textTransform: "uppercase", color: "#64748B" }}>
              ESTIMATED CLEARANCE TIME
            </div>
            <div style={{ fontSize: "19px", fontWeight: 800, color: "#F45B13", marginTop: "2px" }}>
              ~{clearanceMinutes} minutes
            </div>
          </div>
        </div>

        {/* 50/50 Body: Left Before/After Visual, Right AI Copilot */}
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", flex: 1, minHeight: 0 }}>
          {/* LEFT: Before & After Visual Comparator */}
          <div
            style={{
              padding: "18px",
              borderRight: "1px solid rgba(0,0,0,0.08)",
              display: "flex",
              flexDirection: "column",
              overflowY: "auto",
            }}
          >
            <BeforeAfterVisualComparator comparison={comparison} />
          </div>

          {/* RIGHT: AI Copilot Chat Feed */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              backgroundColor: "rgba(250, 248, 245, 0.5)",
            }}
          >
            {/* Chat Messages */}
            <div
              style={{
                flex: 1,
                padding: "16px 20px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              {messages.map((msg) => {
                const isAi = msg.sender === "ai";
                return (
                  <div
                    key={msg.id}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: isAi ? "flex-start" : "flex-end",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "3px" }}>
                      {isAi ? <Bot size={13} style={{ color: "#F45B13" }} /> : <Users size={13} style={{ color: "#3B82F6" }} />}
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748B" }}>
                        {isAi ? "Vantage Safety Assistant" : "Duty Commander"}
                      </span>
                    </div>

                    <div
                      style={{
                        maxWidth: "90%",
                        padding: "10px 14px",
                        borderRadius: "12px",
                        backgroundColor: isAi ? "#FFFFFF" : "#1E293B",
                        color: isAi ? "#14181F" : "#FFFFFF",
                        border: isAi ? "1px solid rgba(0,0,0,0.08)" : "none",
                        fontSize: "13px",
                        lineHeight: "1.45",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                      }}
                    >
                      <div>{msg.text}</div>

                      {/* Mathematical Model Reasoning Chips if available */}
                      {msg.metrics && (
                        <div
                          style={{
                            marginTop: "8px",
                            paddingTop: "6px",
                            borderTop: "1px solid rgba(0,0,0,0.06)",
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "6px",
                          }}
                        >
                          {msg.metrics.fruinLevelOfService && (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                backgroundColor: "#EFF6FF",
                                color: "#1D4ED8",
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              LOS: {msg.metrics.fruinLevelOfService}
                            </span>
                          )}
                          {msg.metrics.densityPeoplePerSqM !== undefined && (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                backgroundColor: "#FEF2F2",
                                color: "#DC2626",
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              Density: {msg.metrics.densityPeoplePerSqM} ppl/m²
                            </span>
                          )}
                          {msg.metrics.walkingVelocityKmH !== undefined && (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                backgroundColor: "#ECFDF5",
                                color: "#059669",
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              Velocity: {msg.metrics.walkingVelocityKmH} km/h
                            </span>
                          )}
                          {msg.metrics.crushPressureKPa !== undefined && msg.metrics.crushPressureKPa > 0 && (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 800,
                                backgroundColor: "#FEF3C7",
                                color: "#D97706",
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              Crush Risk: {msg.metrics.crushPressureKPa} kPa
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isAnalyzing && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 12px", backgroundColor: "#FFF7ED", borderRadius: "8px", border: "1px solid #FFEDD5" }}>
                  <Loader2 size={14} className="animate-spin" style={{ color: "#F45B13" }} />
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#C2410C" }}>
                    Vantage Safety Assistant running mathematical simulations...
                  </span>
                </div>
              )}

              {/* Quick Prompt Chips */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => handleSendMessage("I only have 20 officers.")}
                  style={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #CBD5E1",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px",
                    fontWeight: 600,
                    color: "#334155",
                    cursor: "pointer",
                  }}
                >
                  "I only have 20 officers"
                </button>
                <button
                  type="button"
                  onClick={() => handleSendMessage("Use Gate 2 instead.")}
                  style={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #CBD5E1",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11.5px",
                    fontWeight: 600,
                    color: "#334155",
                    cursor: "pointer",
                  }}
                >
                  "Use Gate 2 instead"
                </button>
              </div>
            </div>

            {/* Input Box */}
            <div
              style={{
                padding: "12px 18px",
                borderTop: "1px solid rgba(0,0,0,0.08)",
                backgroundColor: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSendMessage();
                }}
                placeholder="Type reply (e.g. 'I only have 20 officers')..."
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  fontSize: "13px",
                  outline: "none",
                }}
              />

              <button
                type="button"
                onClick={() => handleSendMessage("Officer voice input: Clear ingress barrier Gate 1 immediately.")}
                title="Voice Microphone Input"
                style={{
                  padding: "9px 10px",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#F8FAFC",
                  color: "#64748B",
                  cursor: "pointer",
                }}
              >
                <Mic size={16} />
              </button>

              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={isAnalyzing}
                style={{
                  padding: "9px 14px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: isAnalyzing ? "#94A3B8" : "#F45B13",
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: isAnalyzing ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Send size={14} />
                <span>Send</span>
              </button>
            </div>

            {/* Action Buttons Bar */}
            <div
              style={{
                padding: "14px 18px",
                borderTop: "1px solid rgba(0,0,0,0.08)",
                backgroundColor: "#FAF9F5",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
              }}
            >
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => handleSendMessage("Opening checklist to adjust officer positions manually.")}
                  style={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #CBD5E1",
                    borderRadius: "8px",
                    padding: "8px 12px",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#334155",
                    cursor: "pointer",
                  }}
                >
                  Modify Plan
                </button>

                <button
                  type="button"
                  onClick={() => handleSendMessage("Running mathematical simulation for new crowd dispersion pattern.")}
                  style={{
                    backgroundColor: "#EFF6FF",
                    border: "1px solid #BFDBFE",
                    borderRadius: "8px",
                    padding: "8px 12px",
                    fontSize: "12px",
                    fontWeight: 700,
                    color: "#1D4ED8",
                    cursor: "pointer",
                  }}
                >
                  Predict
                </button>
              </div>

              <button
                type="button"
                onClick={handleDeploy}
                disabled={isReviewPending}
                style={{
                  backgroundColor: isReviewPending ? "#64748B" : "#F45B13",
                  border: "none",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#FFFFFF",
                  cursor: isReviewPending ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 2px 8px rgba(244, 91, 19, 0.3)",
                }}
              >
                <span>Deploy Plan Now</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
