"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  Building2,
  Bus,
  CheckCircle2,
  Cross,
  Send,
  Shield,
  Users,
  X,
} from "lucide-react";
import type {
  AgencyDirective,
  CrowdCauseIntelligence,
  CrowdCauseType,
  ResponseContextForm,
  ResponseStrategyOption,
} from "@/contracts/vantage-entities.types";
import { vantageDataService } from "@/mock/vantage-data-service";

type ResponsePlanningWizardProps = {
  zoneId: string;
  zoneName: string;
  onClose: () => void;
  onAuthorizeStrategy: (strategy: ResponseStrategyOption, directives: AgencyDirective[]) => void;
};

type WizardStep = "context_interview" | "strategy_comparison" | "agency_dispatch";

const CAUSE_OPTIONS: { id: CrowdCauseType; label: string; icon: string }[] = [
  { id: "religious_pilgrimage", label: "Religious Pilgrimage / Shahi Snan", icon: "🙏" },
  { id: "festival_procession", label: "Festival Procession (Ganpati / Rath)", icon: "🎪" },
  { id: "temple_darshan", label: "Temple Sacred Darshan Queue", icon: "🛕" },
  { id: "commuter_transit", label: "Railway / Bus Terminal Surge", icon: "🚆" },
  { id: "cultural_concert", label: "Public Concert / Assembly", icon: "🎤" },
  { id: "political_gathering", label: "Political Rally / Authorized Gathering", icon: "📢" },
  { id: "unregistered_protest", label: "Unregistered Protest / Flash Agitation", icon: "⚠️" },
  { id: "emergency_evacuation", label: "Disaster / Structural Evacuation", icon: "🚨" },
  { id: "unknown", label: "Unknown / Unclassified Gathering", icon: "❓" },
];

export function ResponsePlanningWizard({
  zoneId,
  zoneName,
  onClose,
  onAuthorizeStrategy,
}: ResponsePlanningWizardProps) {
  const [currentStep, setCurrentStep] = useState<WizardStep>("context_interview");
  const [loading, setLoading] = useState(true);
  const [synthesizing, setSynthesizing] = useState(false);

  // Cause Intelligence from evidentiary sensors
  const [causeInfo, setCauseInfo] = useState<CrowdCauseIntelligence | null>(null);

  // Operator Context Form State (PRD § 20)
  const [selectedCause, setSelectedCause] = useState<CrowdCauseType>("religious_pilgrimage");
  const [isOverridden, setIsOverridden] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [policeForce, setPoliceForce] = useState(42);
  const [trafficForce, setTrafficForce] = useState(16);
  const [medicalForce, setMedicalForce] = useState(8);
  const [volunteerForce, setVolunteerForce] = useState(24);
  const [allowVehicularRestriction, setAllowVehicularRestriction] = useState(true);
  const [requireGreenCorridor, setRequireGreenCorridor] = useState(true);
  const [allowFootbridgeClosure, setAllowFootbridgeClosure] = useState(false);
  const [activateEmergencyBufferBeds, setActivateEmergencyBufferBeds] = useState(true);
  const [commanderNotes, setCommanderNotes] = useState("");

  // Synthesized Strategies (PRD § 21)
  const [strategies, setStrategies] = useState<ResponseStrategyOption[]>([]);
  const [selectedStrategyId, setSelectedStrategyId] = useState<string>("");

  // Generated Agency Directives (PRD §§ 23, 26)
  const [directives, setDirectives] = useState<AgencyDirective[]>([]);
  const [dispatchedSuccess, setDispatchedSuccess] = useState(false);

  // Load initial Cause Intelligence
  useEffect(() => {
    let isMounted = true;
    async function loadInitialData() {
      try {
        setLoading(true);
        const info = await vantageDataService.getCauseIntelligence(zoneId);
        if (isMounted) {
          setCauseInfo(info);
          setSelectedCause(info.inferredCause);
          setLoading(false);
        }
      } catch (e) {
        if (isMounted) setLoading(false);
      }
    }
    loadInitialData();
    return () => {
      isMounted = false;
    };
  }, [zoneId]);

  // Handle Context Submission -> Synthesize Strategies
  const handleProceedToStrategies = async () => {
    setSynthesizing(true);
    const context: ResponseContextForm = {
      zoneId,
      zoneName,
      cause: selectedCause,
      expectedDurationMinutes: durationMinutes,
      availablePersonnel: {
        policeOfficers: policeForce,
        trafficMarshals: trafficForce,
        paramedicsAmbulances: medicalForce,
        volunteers: volunteerForce,
      },
      operationalConstraints: {
        allowVehicularRestriction,
        requireHospitalGreenCorridor: requireGreenCorridor,
        allowFootbridgeClosure,
        activateEmergencyBufferBeds,
      },
      commanderIntentNotes: commanderNotes,
    };

    const synth = await vantageDataService.synthesizeStrategies(context);
    setStrategies(synth);
    if (synth.length > 0) {
      setSelectedStrategyId(synth[0].id);
    }
    setSynthesizing(false);
    setCurrentStep("strategy_comparison");
  };

  // Handle Strategy Selection -> Generate Directives
  const handleProceedToDirectives = async () => {
    const selectedStrat = strategies.find((s) => s.id === selectedStrategyId) || strategies[0];
    if (!selectedStrat) return;

    const context: ResponseContextForm = {
      zoneId,
      zoneName,
      cause: selectedCause,
      expectedDurationMinutes: durationMinutes,
      availablePersonnel: {
        policeOfficers: policeForce,
        trafficMarshals: trafficForce,
        paramedicsAmbulances: medicalForce,
        volunteers: volunteerForce,
      },
      operationalConstraints: {
        allowVehicularRestriction,
        requireHospitalGreenCorridor: requireGreenCorridor,
        allowFootbridgeClosure,
        activateEmergencyBufferBeds,
      },
    };

    const dirs = await vantageDataService.generateAgencyDirectives(selectedStrat, context);
    setDirectives(dirs);
    setCurrentStep("agency_dispatch");
  };

  // Authorize and Broadcast Directives
  const handleAuthorizeAndExecute = () => {
    const selectedStrat = strategies.find((s) => s.id === selectedStrategyId) || strategies[0];
    const authorizedDirectives: AgencyDirective[] = directives.map((d) => ({
      ...d,
      status: "dispatched",
      dispatchedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    }));

    setDispatchedSuccess(true);
    setTimeout(() => {
      onAuthorizeStrategy(selectedStrat, authorizedDirectives);
    }, 900);
  };

  return (
    <div className="dialog-backdrop" role="presentation" style={{ zIndex: 120 }}>
      <section
        className="response-wizard"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wizard-title"
        style={{
          width: "900px",
          maxWidth: "96vw",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          background: "var(--surface-bone, #FCFAF6)",
          borderRadius: "16px",
          boxShadow: "0 24px 60px rgba(0,0,0,0.3), 0 0 0 1px rgba(0,0,0,0.08)",
          overflow: "hidden",
          color: "var(--ink-charcoal, #171A1E)",
          fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif",
        }}
      >
        {/* Wizard Header */}
        <header
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid rgba(0,0,0,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "rgba(255,255,255,0.7)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "var(--action-orange, #F45B13)",
                  background: "rgba(244, 91, 19, 0.1)",
                  padding: "2px 8px",
                  borderRadius: "6px",
                }}
              >
                Human-in-the-Loop Response
              </span>
              <span style={{ fontSize: "12px", color: "var(--ink-muted, #71767D)" }}>• {zoneName}</span>
            </div>
            <h2 id="wizard-title" style={{ fontSize: "18px", fontWeight: 700, marginTop: "4px" }}>
              {currentStep === "context_interview" && "Step 1: Situational Context & Operational Boundaries"}
              {currentStep === "strategy_comparison" && "Step 2: AI Synthesized Strategies & Trade-off Analytics"}
              {currentStep === "agency_dispatch" && "Step 3: Multi-Agency Dispatch Orders & Authorization"}
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {/* Step Indicators */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px", marginRight: "12px" }}>
              {(["context_interview", "strategy_comparison", "agency_dispatch"] as WizardStep[]).map((step, idx) => (
                <div
                  key={step}
                  style={{
                    width: "28px",
                    height: "4px",
                    borderRadius: "2px",
                    background:
                      currentStep === step
                        ? "var(--action-orange, #F45B13)"
                        : idx <
                          ["context_interview", "strategy_comparison", "agency_dispatch"].indexOf(currentStep)
                        ? "#10B981"
                        : "rgba(0,0,0,0.1)",
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              style={{
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "4px",
                color: "var(--ink-muted, #71767D)",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </header>

        {/* Wizard Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          {/* STEP 1: CONTEXT INTERVIEW (PRD § 20) */}
          {currentStep === "context_interview" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              {/* AI Inferred Cause Card with Signals */}
              {causeInfo && (
                <div
                  style={{
                    background: "rgba(255,255,255,0.85)",
                    border: "1px solid rgba(0,0,0,0.08)",
                    borderRadius: "12px",
                    padding: "16px 20px",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <BrainCircuit size={18} style={{ color: "var(--action-orange, #F45B13)" }} />
                      <span style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--ink-muted)" }}>
                        AI Inferred Context (Vision + Telemetry)
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#059669",
                        background: "rgba(16, 185, 129, 0.1)",
                        padding: "3px 10px",
                        borderRadius: "12px",
                      }}
                    >
                      {causeInfo.confidencePercent}% Confidence
                    </div>
                  </div>

                  <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "6px", color: "var(--ink-charcoal)" }}>
                    {causeInfo.inferredCauseLabel}
                  </div>

                  {/* Telemetry Proof List */}
                  <div style={{ marginTop: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    {causeInfo.supportingSignals.map((sig) => (
                      <div
                        key={sig.id}
                        style={{
                          fontSize: "12px",
                          background: "rgba(0,0,0,0.02)",
                          padding: "8px 12px",
                          borderRadius: "8px",
                          border: "1px solid rgba(0,0,0,0.04)",
                        }}
                      >
                        <div style={{ fontWeight: 600, color: "var(--ink-charcoal)" }}>{sig.label}</div>
                        <div style={{ color: "var(--ink-muted)", marginTop: "2px", fontSize: "11.5px" }}>{sig.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Form Input: Operational Context Interrogation */}
              <div
                style={{
                  background: "rgba(255,255,255,0.9)",
                  border: "1px solid rgba(0,0,0,0.08)",
                  borderRadius: "12px",
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "20px",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <label style={{ fontSize: "13px", fontWeight: 700, color: "var(--ink-charcoal)" }}>
                      1. Ground Nature & Event Cause {isOverridden && <span style={{ color: "#D97706" }}>(Officer Overridden)</span>}
                    </label>
                    <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Select to override AI inference</span>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gap: "8px",
                      marginTop: "10px",
                    }}
                  >
                    {CAUSE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedCause(opt.id);
                          setIsOverridden(opt.id !== causeInfo?.inferredCause);
                        }}
                        style={{
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: selectedCause === opt.id ? "2px solid var(--action-orange, #F45B13)" : "1px solid rgba(0,0,0,0.08)",
                          background: selectedCause === opt.id ? "rgba(244, 91, 19, 0.08)" : "#fff",
                          textAlign: "left",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontSize: "12.5px",
                          fontWeight: selectedCause === opt.id ? 700 : 500,
                          color: "var(--ink-charcoal)",
                        }}
                      >
                        <span>{opt.icon}</span>
                        <span>{opt.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration & Turnover Target */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <label style={{ fontSize: "13px", fontWeight: 700 }}>
                        2. Expected Clearing / Turnover Window
                      </label>
                      <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--action-orange)" }}>
                        {durationMinutes} minutes
                      </span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={240}
                      step={15}
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Number(e.target.value))}
                      style={{ width: "100%", marginTop: "10px", accentColor: "var(--action-orange, #F45B13)" }}
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--ink-muted)", marginTop: "4px" }}>
                      <span>15 min (Flash)</span>
                      <span>90 min (Standard Dip)</span>
                      <span>4 hours (Extended)</span>
                    </div>
                  </div>

                  {/* Immediate Force Available */}
                  <div>
                    <label style={{ fontSize: "13px", fontWeight: 700 }}>3. Ready Tactical Force On-Site</label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: "8px", padding: "6px 10px" }}>
                        <Shield size={16} style={{ color: "#3B82F6" }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: "10px", color: "var(--ink-muted)" }}>Police Personnel</div>
                          <input
                            type="number"
                            value={policeForce}
                            onChange={(e) => setPoliceForce(Number(e.target.value))}
                            style={{ width: "100%", border: "none", outline: "none", fontWeight: 700, fontSize: "13px" }}
                          />
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: "8px", padding: "6px 10px" }}>
                        <Bus size={16} style={{ color: "#F59E0B" }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: "10px", color: "var(--ink-muted)" }}>Traffic Marshals</div>
                          <input
                            type="number"
                            value={trafficForce}
                            onChange={(e) => setTrafficForce(Number(e.target.value))}
                            style={{ width: "100%", border: "none", outline: "none", fontWeight: 700, fontSize: "13px" }}
                          />
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: "8px", padding: "6px 10px" }}>
                        <Cross size={16} style={{ color: "#EF4444" }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: "10px", color: "var(--ink-muted)" }}>ALS Ambulances</div>
                          <input
                            type="number"
                            value={medicalForce}
                            onChange={(e) => setMedicalForce(Number(e.target.value))}
                            style={{ width: "100%", border: "none", outline: "none", fontWeight: 700, fontSize: "13px" }}
                          />
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px", background: "#fff", border: "1px solid rgba(0,0,0,0.08)", borderRadius: "8px", padding: "6px 10px" }}>
                        <Users size={16} style={{ color: "#10B981" }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: "10px", color: "var(--ink-muted)" }}>Volunteers / NGO</div>
                          <input
                            type="number"
                            value={volunteerForce}
                            onChange={(e) => setVolunteerForce(Number(e.target.value))}
                            style={{ width: "100%", border: "none", outline: "none", fontWeight: 700, fontSize: "13px" }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Constraints Checkbox Toggles */}
                <div>
                  <label style={{ fontSize: "13px", fontWeight: 700 }}>4. Strategic Constraints & Executive Permissions</label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "10px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12.5px", cursor: "pointer", background: "#fff", padding: "10px 14px", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.08)" }}>
                      <input
                        type="checkbox"
                        checked={allowVehicularRestriction}
                        onChange={(e) => setAllowVehicularRestriction(e.target.checked)}
                        style={{ accentColor: "var(--action-orange)" }}
                      />
                      <span>Permit arterial vehicle closures on Route 12</span>
                    </label>

                    <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12.5px", cursor: "pointer", background: "#fff", padding: "10px 14px", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.08)" }}>
                      <input
                        type="checkbox"
                        checked={requireGreenCorridor}
                        onChange={(e) => setRequireGreenCorridor(e.target.checked)}
                        style={{ accentColor: "var(--action-orange)" }}
                      />
                      <span>Mandate green corridor for District Civil Hospital</span>
                    </label>

                    <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12.5px", cursor: "pointer", background: "#fff", padding: "10px 14px", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.08)" }}>
                      <input
                        type="checkbox"
                        checked={allowFootbridgeClosure}
                        onChange={(e) => setAllowFootbridgeClosure(e.target.checked)}
                        style={{ accentColor: "var(--action-orange)" }}
                      />
                      <span>Authorize footbridge gating if flow halts</span>
                    </label>

                    <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12.5px", cursor: "pointer", background: "#fff", padding: "10px 14px", borderRadius: "8px", border: "1px solid rgba(0,0,0,0.08)" }}>
                      <input
                        type="checkbox"
                        checked={activateEmergencyBufferBeds}
                        onChange={(e) => setActivateEmergencyBufferBeds(e.target.checked)}
                        style={{ accentColor: "var(--action-orange)" }}
                      />
                      <span>Activate hotel & dharamshala emergency beds</span>
                    </label>
                  </div>
                </div>

                {/* Optional Commander Notes */}
                <div>
                  <label style={{ fontSize: "13px", fontWeight: 700 }}>5. Officer Situational Notes (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g., AkhaDa procession approaching from north gate; VIP convoy passing via Gangapur at 10:30..."
                    value={commanderNotes}
                    onChange={(e) => setCommanderNotes(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      border: "1px solid rgba(0,0,0,0.1)",
                      outline: "none",
                      fontSize: "12.5px",
                      marginTop: "8px",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: STRATEGY COMPARISON (PRD § 21) */}
          {currentStep === "strategy_comparison" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: 700 }}>AI Synthesized Interventions</h3>
                  <p style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "2px" }}>
                    Ranked against your operational constraints ({selectedCause.replace("_", " ")}, {durationMinutes}m window, {policeForce} police ready)
                  </p>
                </div>
                <div style={{ display: "flex", gap: "8px", fontSize: "12px" }}>
                  <span style={{ padding: "4px 8px", borderRadius: "6px", background: "rgba(16, 185, 129, 0.1)", color: "#059669", fontWeight: 600 }}>
                    Digital Twin Validated
                  </span>
                </div>
              </div>

              {/* 3 Strategy Cards Side-by-Side */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
                {strategies.map((strat) => {
                  const isSelected = selectedStrategyId === strat.id;
                  return (
                    <div
                      key={strat.id}
                      onClick={() => setSelectedStrategyId(strat.id)}
                      style={{
                        border: isSelected ? "2px solid var(--action-orange, #F45B13)" : "1px solid rgba(0,0,0,0.08)",
                        borderRadius: "12px",
                        background: isSelected ? "rgba(244, 91, 19, 0.03)" : "#fff",
                        padding: "16px",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        boxShadow: isSelected ? "0 8px 24px rgba(244, 91, 19, 0.12)" : "0 2px 6px rgba(0,0,0,0.02)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span
                            style={{
                              fontSize: "10.5px",
                              fontWeight: 700,
                              textTransform: "uppercase",
                              padding: "2px 8px",
                              borderRadius: "6px",
                              background: strat.recommendedRole === "primary" ? "#10B981" : "#6B7280",
                              color: "#fff",
                            }}
                          >
                            {strat.recommendedRole}
                          </span>
                          <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--ink-muted)" }}>
                            {Math.round(strat.confidenceScore * 100)}% Match
                          </span>
                        </div>

                        <h4 style={{ fontSize: "14px", fontWeight: 700, marginTop: "10px", color: "var(--ink-charcoal)" }}>
                          {strat.title}
                        </h4>
                        <p style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "4px", lineHeight: "1.4" }}>
                          {strat.subtitle}
                        </p>

                        {/* Trade-Off Scorecard (PRD § 21) */}
                        <div
                          style={{
                            background: "rgba(0,0,0,0.02)",
                            borderRadius: "8px",
                            padding: "10px 12px",
                            marginTop: "12px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "6px",
                            border: "1px solid rgba(0,0,0,0.04)",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                            <span style={{ color: "var(--ink-muted)" }}>Peak Density:</span>
                            <strong style={{ color: "#059669" }}>
                              {strat.impactScorecard.peakDensityReductionPercent}%
                            </strong>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                            <span style={{ color: "var(--ink-muted)" }}>Critical Zones:</span>
                            <strong>
                              {strat.impactScorecard.criticalZonesDelta.from} → {strat.impactScorecard.criticalZonesDelta.to}
                            </strong>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                            <span style={{ color: "var(--ink-muted)" }}>Transit Bus Impact:</span>
                            <strong style={{ color: strat.impactScorecard.delayedBusesDelta > 0 ? "#D97706" : "#059669" }}>
                              {strat.impactScorecard.delayedBusesDelta > 0
                                ? `+${strat.impactScorecard.delayedBusesDelta} delayed`
                                : "No delay"}
                            </strong>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                            <span style={{ color: "var(--ink-muted)" }}>Force Required:</span>
                            <strong>{strat.impactScorecard.workforceRequired} personnel</strong>
                          </div>
                        </div>

                        {/* Action Steps */}
                        <div style={{ marginTop: "12px" }}>
                          <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--ink-muted)" }}>
                            Key Directives:
                          </div>
                          <ul style={{ paddingLeft: "16px", marginTop: "6px", fontSize: "11.5px", color: "var(--ink-charcoal)", display: "flex", flexDirection: "column", gap: "4px" }}>
                            {strat.keyActions.slice(0, 3).map((act, i) => (
                              <li key={i}>{act}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div style={{ marginTop: "16px" }}>
                        <button
                          type="button"
                          style={{
                            width: "100%",
                            padding: "8px",
                            borderRadius: "8px",
                            background: isSelected ? "var(--action-orange, #F45B13)" : "rgba(0,0,0,0.05)",
                            color: isSelected ? "#fff" : "var(--ink-charcoal)",
                            fontWeight: 600,
                            fontSize: "12.5px",
                            border: "none",
                            cursor: "pointer",
                          }}
                        >
                          {isSelected ? "Selected Strategy" : "Choose Strategy"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: AGENCY DISPATCH DIRECTIVES (PRD §§ 23, 26) */}
          {currentStep === "agency_dispatch" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ fontSize: "15px", fontWeight: 700 }}>Multi-Agency Deployment Checklist</h3>
                  <p style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "2px" }}>
                    Authorize command transmission to municipal, police, transit, and emergency healthcare dispatch units
                  </p>
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    background: "rgba(244, 91, 19, 0.1)",
                    color: "var(--action-orange)",
                    padding: "4px 12px",
                    borderRadius: "12px",
                  }}
                >
                  Pending Commander Authorization
                </div>
              </div>

              {/* Directives Table */}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {directives.map((dir) => (
                  <div
                    key={dir.id}
                    style={{
                      background: "#fff",
                      border: "1px solid rgba(0,0,0,0.08)",
                      borderRadius: "10px",
                      padding: "14px 18px",
                      display: "grid",
                      gridTemplateColumns: "180px 1fr 180px",
                      gap: "16px",
                      alignItems: "center",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        {dir.department === "police" && <Shield size={16} style={{ color: "#3B82F6" }} />}
                        {dir.department === "traffic" && <Bus size={16} style={{ color: "#F59E0B" }} />}
                        {dir.department === "transit" && <Bus size={16} style={{ color: "#10B981" }} />}
                        {dir.department === "medical" && <Cross size={16} style={{ color: "#EF4444" }} />}
                        {dir.department === "accommodations" && <Building2 size={16} style={{ color: "#8B5CF6" }} />}
                        <strong style={{ fontSize: "12.5px" }}>{dir.departmentLabel}</strong>
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginTop: "3px" }}>
                        Target: {dir.location}
                      </div>
                    </div>

                    <div>
                      <div style={{ fontWeight: 700, fontSize: "13px", color: "var(--ink-charcoal)" }}>
                        {dir.actionTitle}
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "2px" }}>
                        {dir.instruction}
                      </div>
                      <div style={{ fontSize: "11px", color: "#3B82F6", marginTop: "4px", fontWeight: 600 }}>
                        Assigned: {dir.assignedUnits}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          background:
                            dir.priority === "critical"
                              ? "rgba(239, 68, 68, 0.1)"
                              : "rgba(245, 158, 11, 0.1)",
                          color: dir.priority === "critical" ? "#DC2626" : "#D97706",
                        }}
                      >
                        {dir.priority} priority
                      </span>
                      <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginTop: "6px" }}>
                        {dispatchedSuccess ? "Dispatched" : "Ready for link"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer */}
        <footer
          style={{
            padding: "16px 24px",
            borderTop: "1px solid rgba(0,0,0,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "rgba(255,255,255,0.7)",
          }}
        >
          {currentStep === "context_interview" ? (
            <>
              <button
                type="button"
                onClick={onClose}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "var(--ink-muted)",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProceedToStrategies}
                disabled={synthesizing}
                style={{
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 4px 12px rgba(244, 91, 19, 0.3)",
                }}
              >
                {synthesizing ? (
                  <>Synthesizing AI Strategies...</>
                ) : (
                  <>
                    Synthesize Strategies <ArrowRight size={16} />
                  </>
                )}
              </button>
            </>
          ) : currentStep === "strategy_comparison" ? (
            <>
              <button
                type="button"
                onClick={() => setCurrentStep("context_interview")}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "var(--ink-muted)",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <ArrowLeft size={16} /> Back to Context
              </button>
              <button
                type="button"
                onClick={handleProceedToDirectives}
                style={{
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  border: "none",
                  padding: "10px 20px",
                  borderRadius: "8px",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 4px 12px rgba(244, 91, 19, 0.3)",
                }}
              >
                Review Agency Orders <ArrowRight size={16} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setCurrentStep("strategy_comparison")}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "var(--ink-muted)",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <ArrowLeft size={16} /> Back to Strategies
              </button>
              <button
                type="button"
                onClick={handleAuthorizeAndExecute}
                disabled={dispatchedSuccess}
                style={{
                  background: dispatchedSuccess ? "#10B981" : "var(--action-orange, #F45B13)",
                  color: "#fff",
                  border: "none",
                  padding: "10px 24px",
                  borderRadius: "8px",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 4px 14px rgba(244, 91, 19, 0.35)",
                }}
              >
                {dispatchedSuccess ? (
                  <>
                    <CheckCircle2 size={18} /> Directives Transmitted!
                  </>
                ) : (
                  <>
                    <Send size={16} /> Authorize & Broadcast Directives
                  </>
                )}
              </button>
            </>
          )}
        </footer>
      </section>
    </div>
  );
}
