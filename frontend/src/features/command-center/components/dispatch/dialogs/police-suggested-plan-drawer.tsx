"use client";

import { useState } from "react";
import {
  X,
  ChevronLeft,
  Check,
  Plus,
  Edit2,
  Trash2,
  Save,
  ArrowRight,
  AlertTriangle,
  Clock,
  Shield,
  MapPin,
} from "lucide-react";
import type { PoliceIncident, PolicePlanAction } from "@/contracts/police-incident-flow.types";
import { policeIncidentService } from "@/features/command-center/services/police-incident-service";

interface PoliceSuggestedPlanDrawerProps {
  incident: PoliceIncident;
  onBackToAlert: () => void;
  onOpenReviewSend: () => void;
  onClose: () => void;
}

export function PoliceSuggestedPlanDrawer({
  incident,
  onBackToAlert,
  onOpenReviewSend,
  onClose,
}: PoliceSuggestedPlanDrawerProps) {
  const [actions, setActions] = useState<PolicePlanAction[]>(incident.plan.actions);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [editingActionId, setEditingActionId] = useState<string | null>(null);

  // New Action Form State
  const [isAddingAction, setIsAddingAction] = useState(false);
  const [newInstruction, setNewInstruction] = useState("");
  const [newTargetPlace, setNewTargetPlace] = useState(incident.placeName);
  const [newTeam, setNewTeam] = useState("Gate team");

  const handleToggleCheck = (actionId: string, current: boolean) => {
    const updated = actions.map((a) => (a.id === actionId ? { ...a, isCheckedOnGround: !current } : a));
    setActions(updated);
    policeIncidentService.updatePlanAction(incident.id, actionId, { isCheckedOnGround: !current });
  };

  const handleSaveDraft = () => {
    policeIncidentService.savePlanDraft(incident.id);
    const nowTime = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";
    setSaveToast(`Saved draft at ${nowTime}`);
    setTimeout(() => setSaveToast(null), 3000);
  };

  const handleAddAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInstruction.trim()) return;

    const newAct: PolicePlanAction = {
      id: `act-${Date.now()}`,
      stepNumber: actions.length + 1,
      instruction: newInstruction.trim(),
      targetPlace: newTargetPlace.trim() || incident.placeName,
      assignedTeam: newTeam,
      isCheckedOnGround: false,
      routeStatus: "needs_checking",
    };

    const next = [...actions, newAct];
    setActions(next);
    policeIncidentService.addPlanAction(incident.id, newAct);
    setNewInstruction("");
    setIsAddingAction(false);
  };

  const handleDeleteAction = (actionId: string) => {
    const next = actions.filter((a) => a.id !== actionId).map((a, idx) => ({ ...a, stepNumber: idx + 1 }));
    setActions(next);
    policeIncidentService.removePlanAction(incident.id, actionId);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(12, 14, 16, 0.68)",
        backdropFilter: "blur(8px)",
        zIndex: 9920,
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
          maxWidth: "1000px",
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
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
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
              Suggested plan for {incident.placeName}
            </h2>

            <span
              style={{
                fontSize: "10.5px",
                fontWeight: 800,
                textTransform: "uppercase",
                padding: "3px 7px",
                borderRadius: "4px",
                backgroundColor: "#E9ECEF",
                color: "#495057",
              }}
            >
              [DRAFT]
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close plan"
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

        {/* Toast */}
        {saveToast && (
          <div style={{ padding: "8px 24px", background: "#D3F9D8", color: "#2B8A3E", fontSize: "12px", fontWeight: 700 }}>
            {saveToast}
          </div>
        )}

        {/* 2-Column Body */}
        <div style={{ flex: 1, overflowY: "auto", display: "grid", gridTemplateColumns: "1.25fr 1fr" }}>
          {/* LEFT: STEP ACTION CARDS */}
          <div style={{ padding: "24px", borderRight: "1px solid rgba(0,0,0,0.08)", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
                ORDER STEPS ({actions.length})
              </span>
              <button
                type="button"
                onClick={() => setIsAddingAction(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  background: "transparent",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 750,
                  color: "var(--action-orange, #F45B13)",
                  cursor: "pointer",
                }}
              >
                <Plus size={14} />
                <span>Add action</span>
              </button>
            </div>

            {/* Steps List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {actions.map((act) => (
                <div
                  key={act.id}
                  style={{
                    padding: "16px",
                    borderRadius: "10px",
                    border: "1px solid rgba(0,0,0,0.08)",
                    backgroundColor: "#FAF9F5",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)" }}>
                        STEP {act.stepNumber}
                      </span>
                      <h4 style={{ fontSize: "14.5px", fontWeight: 800, margin: "2px 0 0 0", color: "var(--ink-charcoal)" }}>
                        {act.instruction}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAction(act.id)}
                      title="Remove action"
                      style={{ background: "transparent", border: "none", color: "#C92A2A", cursor: "pointer", padding: "4px" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px", color: "var(--ink-muted)" }}>
                    <span>Target: <strong>{act.targetPlace}</strong></span>
                    <span>•</span>
                    <span>Team: <strong>{act.assignedTeam}</strong></span>
                  </div>

                  {/* Ground Check Box */}
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      backgroundColor: act.isCheckedOnGround ? "#EBFBEE" : "#FFF9DB",
                      border: act.isCheckedOnGround ? "1px solid #B2F2BB" : "1px solid #FFE066",
                      fontSize: "12px",
                      fontWeight: 650,
                      color: act.isCheckedOnGround ? "#2B8A3E" : "#D9480F",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={act.isCheckedOnGround}
                      onChange={() => handleToggleCheck(act.id, act.isCheckedOnGround)}
                      style={{ cursor: "pointer" }}
                    />
                    <span>
                      {act.isCheckedOnGround
                        ? `${act.targetPlace} has been checked and verified.`
                        : `[ ] Confirm ${act.targetPlace} is safe to control before dispatch.`}
                    </span>
                  </label>
                </div>
              ))}
            </div>

            {/* Add Action Inline Form */}
            {isAddingAction && (
              <form
                onSubmit={handleAddAction}
                style={{
                  padding: "16px",
                  borderRadius: "10px",
                  border: "1.5px dashed var(--action-orange)",
                  backgroundColor: "#FFF9F6",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <div style={{ fontSize: "12px", fontWeight: 800, color: "var(--action-orange)" }}>
                  New Plan Action
                </div>

                <div>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", display: "block", marginBottom: "4px" }}>
                    What should the team do?
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Write one clear action..."
                    value={newInstruction}
                    onChange={(e) => setNewInstruction(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid rgba(0,0,0,0.15)", fontSize: "13px" }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", display: "block", marginBottom: "4px" }}>
                      Where?
                    </label>
                    <input
                      type="text"
                      value={newTargetPlace}
                      onChange={(e) => setNewTargetPlace(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid rgba(0,0,0,0.15)", fontSize: "13px" }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", display: "block", marginBottom: "4px" }}>
                      Which team?
                    </label>
                    <select
                      value={newTeam}
                      onChange={(e) => setNewTeam(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: "1px solid rgba(0,0,0,0.15)", fontSize: "13px" }}
                    >
                      <option value="Gate team">Gate team</option>
                      <option value="Route team">Route team</option>
                      <option value="On-site team">On-site team</option>
                      <option value="Traffic police">Traffic police</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setIsAddingAction(false)}
                    style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid rgba(0,0,0,0.12)", background: "#fff", fontSize: "12px", cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{ padding: "6px 14px", borderRadius: "6px", border: "none", background: "var(--action-orange)", color: "#fff", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                  >
                    Add to plan
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* RIGHT: MAP OF THE AREA & ROUTE SAFETY */}
          <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
              MAP OF THE AREA & ROUTE CHECKS
            </span>

            {/* CAD Map Snippet */}
            <div
              style={{
                height: "220px",
                borderRadius: "10px",
                border: "1px solid rgba(0,0,0,0.1)",
                backgroundColor: "#FAF9F5",
                overflow: "hidden",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg viewBox="0 0 320 200" style={{ width: "100%", height: "100%" }}>
                <rect x="10" y="10" width="300" height="180" rx="6" fill="#FFF" stroke="#DDD" />
                <rect x="30" y="30" width="120" height="90" rx="4" fill="rgba(244,91,19,0.1)" stroke="var(--action-orange)" />
                <text x="40" y="50" fontSize="10" fontWeight="800" fill="#D9480F">Gate 2</text>
                
                <rect x="180" y="30" width="110" height="90" rx="4" fill="#FFF5F5" stroke="#FF8787" />
                <text x="190" y="50" fontSize="10" fontWeight="800" fill="#C92A2A">East exit</text>
                
                <path d="M 90 120 L 90 170 L 230 170 L 230 120" stroke="#FF922B" strokeWidth="2" strokeDasharray="4 2" fill="none" />
                <text x="110" y="162" fontSize="9" fontWeight="700" fill="#D9480F">Passage to bypass route</text>
              </svg>
            </div>

            {/* Route Status Review Box */}
            <div style={{ padding: "14px", borderRadius: "10px", backgroundColor: "#FFF9DB", border: "1px solid #FFE066" }}>
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#D9480F", display: "flex", alignItems: "center", gap: "6px" }}>
                <AlertTriangle size={15} />
                <span>East exit: Needs checking</span>
              </div>
              <div style={{ fontSize: "11.5px", color: "var(--ink-charcoal)", marginTop: "4px" }}>
                Checked by: <strong>Not yet</strong>. Do not present exit as confirmed safe to the public before ground verification.
              </div>
            </div>

            {/* Action Bar */}
            <div style={{ marginTop: "auto", display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={handleSaveDraft}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "12px 14px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  background: "#fff",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Save size={14} />
                <span>Save draft</span>
              </button>

              <button
                type="button"
                onClick={onOpenReviewSend}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "12px 18px",
                  borderRadius: "8px",
                  border: "none",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontSize: "13px",
                  fontWeight: 750,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(244, 91, 19, 0.25)",
                }}
              >
                <span>Review and send</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
