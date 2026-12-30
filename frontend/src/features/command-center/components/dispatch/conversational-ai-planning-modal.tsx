"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Loader2,
  Send,
  Shield,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { aiPlanningEngine } from "@/services/ai-planning-engine";
import { vantageApiClient } from "@/services/api-client";
import type {
  ConversationalPlanningSession,
  SynthesizedResponsePlan,
} from "@/contracts/ai-planning-session.types";

interface ConversationalAiPlanningModalProps {
  zoneId: string;
  zoneName: string;
  initialTelemetrySummary?: string;
  onClose: () => void;
  onAuthorizePlan?: (plan: SynthesizedResponsePlan) => void;
}

export function ConversationalAiPlanningModal({
  zoneId,
  zoneName,
  initialTelemetrySummary = "Density 6.8 ppl/m² — Critical Threshold Exceeded",
  onClose,
  onAuthorizePlan,
}: ConversationalAiPlanningModalProps) {
  const [session, setSession] = useState<ConversationalPlanningSession>(() =>
    aiPlanningEngine.createSession({
      incidentId: `inc-${zoneId}`,
      incidentName: `${zoneName} Surge Management`,
      locationName: zoneName,
      initialTelemetrySummary,
    })
  );
  const [inputValue, setInputValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom on new turns
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [session?.turns.length, isSubmitting]);

  // Connect WebSocket to backend AI planning session
  useEffect(() => {
    if (!session?.sessionId) return;
    const ws = aiPlanningEngine.connectWebSocket(session.sessionId);
    return () => {
      if (ws) ws.close();
    };
  }, [session?.sessionId]);

  const handleSendResponse = async (text: string, questionId?: string) => {
    if (!session || !text.trim()) return;
    const targetQId = questionId || session.activeQuestions[0]?.questionId;
    if (!targetQId) return;

    setIsSubmitting(true);
    try {
      const updated = await aiPlanningEngine.submitOperatorResponse(session.sessionId, targetQId, text);
      setSession(updated);
      setInputValue("");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAuthorize = () => {
    if (!session?.synthesizedPlan) return;
    setAuthorized(true);
    vantageApiClient.planning.authorize(session.sessionId, {
      selectedOptionId: "OPT-ALPHA",
      operatorBadgeId: "MH-IPS-8841",
      digitalSignature: `sig-${Date.now()}`
    }).catch(() => {});
    if (onAuthorizePlan) {
      onAuthorizePlan(session.synthesizedPlan);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dynamic AI Response Planning Session"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(0, 0, 0, 0.65)",
        backdropFilter: "blur(16px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "960px",
          height: "85vh",
          maxHeight: "820px",
          background: "var(--surface-canvas, #FAF8F5)",
          borderRadius: "20px",
          boxShadow: "0 24px 64px rgba(0,0,0,0.28)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          border: "1px solid rgba(0,0,0,0.1)",
        }}
      >
        {/* Header */}
        <header
          style={{
            padding: "18px 24px",
            background: "rgba(255,255,255,0.85)",
            borderBottom: "1px solid rgba(0,0,0,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "var(--action-orange, #F45B13)",
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0 }}>
                  Human-in-the-Loop Tactical Response Engine
                </h3>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "12px",
                    background: "rgba(244, 91, 19, 0.12)",
                    color: "var(--action-orange, #F45B13)",
                  }}
                >
                  PRD § 11 HITL
                </span>
              </div>
              <p style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)", margin: "2px 0 0 0" }}>
                Target: <strong>{zoneName}</strong> • Telemetry: {initialTelemetrySummary}
              </p>
            </div>
          </div>
          <button
            suppressHydrationWarning
            type="button"
            onClick={onClose}
            aria-label="Close Planning Session"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "6px",
              color: "var(--ink-muted)",
              borderRadius: "50%",
            }}
          >
            <X size={20} />
          </button>
        </header>

        {/* Body: Split View (Conversation Stream on Left, Live Context & Plan on Right) */}
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", flex: 1, minHeight: 0 }}>
          {/* LEFT: Conversation Feed */}
          <section
            style={{
              borderRight: "1px solid rgba(0,0,0,0.08)",
              display: "flex",
              flexDirection: "column",
              background: "rgba(255,255,255,0.6)",
              minHeight: 0,
            }}
          >
            {/* Conversation Messages */}
            <div
              ref={scrollRef}
              style={{
                flex: 1,
                overflowY: "auto",
                padding: "20px 24px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              {session?.turns.map((turn) => {
                const isAi = turn.sender === "ai_planner";
                return (
                  <div
                    key={turn.turnId}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: isAi ? "flex-start" : "flex-end",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        marginBottom: "4px",
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "var(--ink-muted)",
                      }}
                    >
                      {isAi ? <Bot size={13} /> : <User size={13} />}
                      <span>{isAi ? "Tactical AI Planner" : "Duty Officer"}</span>
                      <span>•</span>
                      <span>{turn.timestamp}</span>
                    </div>

                    <div
                      style={{
                        maxWidth: "85%",
                        padding: "14px 16px",
                        borderRadius: isAi ? "4px 16px 16px 16px" : "16px 4px 16px 16px",
                        background: isAi ? "#FFFFFF" : "var(--frame-gunmetal, #1E2022)",
                        color: isAi ? "var(--ink-charcoal, #1C1B1A)" : "#FFFFFF",
                        border: isAi ? "1px solid rgba(0,0,0,0.08)" : "none",
                        boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                        fontSize: "13.5px",
                        lineHeight: 1.5,
                      }}
                    >
                      <div>{turn.content}</div>

                      {/* If AI posed interactive question */}
                      {turn.questions && turn.questions.length > 0 && (
                        <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "8px" }}>
                          {turn.questions.map((q) => (
                            <div
                              key={q.questionId}
                              style={{
                                padding: "10px 12px",
                                borderRadius: "8px",
                                background: "rgba(244, 91, 19, 0.06)",
                                border: "1px dashed rgba(244, 91, 19, 0.4)",
                              }}
                            >
                              <div style={{ fontWeight: 700, fontSize: "12.5px", color: "var(--action-orange)" }}>
                                {q.query}
                              </div>
                              <div style={{ fontSize: "11px", color: "rgba(0,0,0,0.55)", marginTop: "3px" }}>
                                💡 {q.explanationWhyNeeded}
                              </div>

                              {/* Quick Suggested Response Chips */}
                              {q.suggestedAnswers && session.status === "waiting_for_operator_input" && (
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "10px" }}>
                                  {q.suggestedAnswers.map((chip) => (
                                    <button
                                      suppressHydrationWarning
                                      key={chip}
                                      type="button"
                                      disabled={isSubmitting}
                                      onClick={() => handleSendResponse(chip, q.questionId)}
                                      style={{
                                        fontSize: "11.5px",
                                        fontWeight: 600,
                                        padding: "6px 10px",
                                        borderRadius: "14px",
                                        background: "#fff",
                                        border: "1px solid rgba(0,0,0,0.12)",
                                        color: "var(--ink-charcoal)",
                                        cursor: "pointer",
                                        transition: "all 0.1s ease",
                                      }}
                                    >
                                      {chip}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isSubmitting && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--ink-muted)", fontSize: "12px" }}>
                  <Loader2 size={16} className="animate-spin" />
                  <span>AI reasoning on tactical variables...</span>
                </div>
              )}
            </div>

            {/* Input Footer */}
            {session?.status === "waiting_for_operator_input" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendResponse(inputValue);
                }}
                style={{
                  padding: "16px 20px",
                  borderTop: "1px solid rgba(0,0,0,0.08)",
                  background: "rgba(255,255,255,0.9)",
                  display: "flex",
                  gap: "10px",
                }}
              >
                <input
                  suppressHydrationWarning
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Provide context or answer AI clarification..."
                  disabled={isSubmitting}
                  style={{
                    flex: 1,
                    padding: "10px 14px",
                    borderRadius: "8px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontSize: "13px",
                    outline: "none",
                  }}
                />
                <button
                  suppressHydrationWarning
                  type="submit"
                  disabled={isSubmitting || !inputValue.trim()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    background: "var(--action-orange, #F45B13)",
                    color: "#fff",
                    border: "none",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  <Send size={15} />
                  <span>Send</span>
                </button>
              </form>
            )}
          </section>

          {/* RIGHT: Live Extracted Facts & Synthesized Directives Preview */}
          <aside
            style={{
              padding: "20px 24px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
              background: "rgba(255,255,255,0.9)",
            }}
          >
            {/* Extracted Knowledge Graph */}
            <div>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
                Evidentiary Facts Extracted
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "8px" }}>
                {session?.extractedFacts.map((fact) => (
                  <div
                    key={fact.key}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "6px 10px",
                      borderRadius: "6px",
                      background: "rgba(0,0,0,0.03)",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ fontWeight: 600, textTransform: "capitalize" }}>
                      {fact.key.replace(/_/g, " ")}:
                    </span>
                    <span style={{ color: "var(--ink-charcoal)" }}>{fact.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Synthesized Response Plan */}
            {session?.synthesizedPlan ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  padding: "16px",
                  borderRadius: "12px",
                  background: "rgba(43, 138, 62, 0.06)",
                  border: "1px solid rgba(43, 138, 62, 0.3)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <CheckCircle2 size={18} style={{ color: "#2B8A3E" }} />
                  <h4 style={{ fontSize: "14px", fontWeight: 700, margin: 0, color: "#2B8A3E" }}>
                    {session.synthesizedPlan.title}
                  </h4>
                </div>

                <p style={{ fontSize: "12px", color: "var(--ink-charcoal)", margin: 0, lineHeight: 1.4 }}>
                  {session.synthesizedPlan.inferredCauseSummary}
                </p>

                {/* KPI Estimates */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div style={{ padding: "8px", borderRadius: "6px", background: "#fff", border: "1px solid rgba(0,0,0,0.06)" }}>
                    <div style={{ fontSize: "10px", color: "var(--ink-muted)", fontWeight: 600 }}>
                      CONTAINMENT
                    </div>
                    <div style={{ fontSize: "16px", fontWeight: 800 }}>
                      ~{session.synthesizedPlan.containmentTimeMinutes}m
                    </div>
                  </div>
                  <div style={{ padding: "8px", borderRadius: "6px", background: "#fff", border: "1px solid rgba(0,0,0,0.06)" }}>
                    <div style={{ fontSize: "10px", color: "var(--ink-muted)", fontWeight: 600 }}>
                      DENSITY REDUCTION
                    </div>
                    <div style={{ fontSize: "16px", fontWeight: 800, color: "#2B8A3E" }}>
                      -{session.synthesizedPlan.peakDensityMitigationPercent}%
                    </div>
                  </div>
                </div>

                {/* Multi-Agency Directives */}
                <div>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase", marginBottom: "6px" }}>
                    Synthesized Directives ({session.synthesizedPlan.recommendedDirectives.length})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {session.synthesizedPlan.recommendedDirectives.map((d, i) => (
                      <div
                        key={i}
                        style={{
                          padding: "10px",
                          borderRadius: "8px",
                          background: "#fff",
                          border: "1px solid rgba(0,0,0,0.08)",
                          fontSize: "12px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background: "rgba(0,0,0,0.05)",
                            }}
                          >
                            {d.agency}
                          </span>
                          <span style={{ fontSize: "10px", color: "#D9480F", fontWeight: 700, textTransform: "uppercase" }}>
                            {d.priority}
                          </span>
                        </div>
                        <div style={{ marginTop: "4px", fontWeight: 500 }}>{d.action}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Authorization Gate */}
                {!authorized ? (
                  <button
                    suppressHydrationWarning
                    type="button"
                    onClick={handleAuthorize}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      padding: "12px 18px",
                      borderRadius: "10px",
                      background: "#2B8A3E",
                      color: "#fff",
                      border: "none",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                      boxShadow: "0 4px 14px rgba(43, 138, 62, 0.3)",
                      marginTop: "10px",
                    }}
                  >
                    <Shield size={16} />
                    <span>Authorize Multi-Agency Dispatch</span>
                  </button>
                ) : (
                  <div
                    style={{
                      padding: "12px",
                      borderRadius: "8px",
                      background: "#E6FCF5",
                      color: "#099268",
                      fontWeight: 700,
                      fontSize: "12px",
                      textAlign: "center",
                    }}
                  >
                    ✓ Directives Authorized & Broadcast to Police/Traffic/Transit
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: "20px",
                  borderRadius: "12px",
                  background: "rgba(0,0,0,0.02)",
                  border: "1px dashed rgba(0,0,0,0.1)",
                  textAlign: "center",
                  color: "var(--ink-muted)",
                  fontSize: "13px",
                }}
              >
                AI awaiting operator context clarification to formulate strategy trade-offs.
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
