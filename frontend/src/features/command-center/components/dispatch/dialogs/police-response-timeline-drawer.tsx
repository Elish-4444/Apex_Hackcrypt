"use client";

import { useState } from "react";
import {
  X,
  ChevronLeft,
  MessageSquare,
  Plus,
  RefreshCw,
  Edit2,
  CheckCircle,
  Clock,
  MapPin,
  Shield,
  Send,
} from "lucide-react";
import type { PoliceIncident, PoliceTimelineEntry } from "@/contracts/police-incident-flow.types";
import { policeIncidentService } from "@/features/command-center/services/police-incident-service";

interface PoliceResponseTimelineDrawerProps {
  incident: PoliceIncident;
  onBackToAlert: () => void;
  onChangePlan: () => void;
  onOpenCloseIncident: () => void;
  onClose: () => void;
}

export function PoliceResponseTimelineDrawer({
  incident,
  onBackToAlert,
  onChangePlan,
  onOpenCloseIncident,
  onClose,
}: PoliceResponseTimelineDrawerProps) {
  const [timeline, setTimeline] = useState<PoliceTimelineEntry[]>(incident.timeline);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;

    policeIncidentService.addTimelineNote(incident.id, noteText.trim());
    const updated = policeIncidentService.getIncidentById(incident.id);
    if (updated) setTimeline([...updated.timeline]);
    setNoteText("");
    setIsAddingNote(false);
    showToast("Update note saved to audit ledger.");
  };

  const handleAskForUpdate = (teamName: string) => {
    policeIncidentService.askForUpdate(incident.id, teamName);
    const updated = policeIncidentService.getIncidentById(incident.id);
    if (updated) setTimeline([...updated.timeline]);
    showToast(`Status update requested from ${teamName}.`);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(12, 14, 16, 0.68)",
        backdropFilter: "blur(8px)",
        zIndex: 9940,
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

            <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", padding: "3px 8px", borderRadius: "5px", background: "#E7F5FF", color: "#1971C2" }}>
              [IN RESPONSE]
            </span>

            <h2 style={{ fontSize: "17px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal)" }}>
              Response in progress — {incident.placeName}
            </h2>

            <span style={{ fontSize: "12px", color: "var(--ink-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
              <Clock size={12} />
              Updated {incident.updatedTime}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close response"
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
        {toastMessage && (
          <div style={{ padding: "8px 24px", background: "#D3F9D8", color: "#2B8A3E", fontSize: "12px", fontWeight: 700 }}>
            {toastMessage}
          </div>
        )}

        {/* 2-Column Body */}
        <div style={{ flex: 1, overflowY: "auto", display: "grid", gridTemplateColumns: "1.2fr 1fr" }}>
          {/* LEFT: TIMELINE OF ORDERS & TEAM RESPONSES */}
          <div style={{ padding: "24px", borderRight: "1px solid rgba(0,0,0,0.08)", display: "flex", flexDirection: "column", gap: "16px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
              ACTION & DELIVERY TIMELINE
            </span>

            {/* Timeline Items */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {timeline.length === 0 ? (
                <div style={{ fontSize: "12.5px", color: "var(--ink-muted)", padding: "16px", textAlign: "center" }}>
                  No field responses logged yet. Orders are in delivery.
                </div>
              ) : (
                timeline.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: "12px 14px",
                      borderRadius: "8px",
                      backgroundColor: "#FAF9F5",
                      border: "1px solid rgba(0,0,0,0.06)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)" }}>
                        {item.timestamp} • <strong>{item.actor}</strong>
                      </span>
                      {item.deliveryState && (
                        <span style={{ fontSize: "10px", fontWeight: 800, textTransform: "uppercase", padding: "2px 6px", borderRadius: "4px", background: "#EBFBEE", color: "#2B8A3E" }}>
                          {item.deliveryState}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: 650, color: "var(--ink-charcoal)" }}>
                      {item.action}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* In-Line Add Note Form */}
            {isAddingNote ? (
              <form
                onSubmit={handleAddNote}
                style={{
                  padding: "14px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  backgroundColor: "#FFF9F6",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <label style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)" }}>
                  Write a short update:
                </label>
                <textarea
                  required
                  rows={2}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Record on-site report, route status change, or observation..."
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid rgba(0,0,0,0.15)", fontSize: "12.5px" }}
                />
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setIsAddingNote(false)}
                    style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid rgba(0,0,0,0.1)", background: "#fff", fontSize: "12px", cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{ padding: "6px 14px", borderRadius: "6px", border: "none", background: "var(--action-orange)", color: "#fff", fontSize: "12px", fontWeight: 700, cursor: "pointer" }}
                  >
                    Save update
                  </button>
                </div>
              </form>
            ) : null}

            {/* Quick Actions */}
            <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <button
                type="button"
                onClick={() => handleAskForUpdate("Gate Team")}
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.12)",
                  background: "#fff",
                  fontSize: "12.5px",
                  fontWeight: 650,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <RefreshCw size={13} />
                <span>Ask for update</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAddingNote(true)}
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.12)",
                  background: "#fff",
                  fontSize: "12.5px",
                  fontWeight: 650,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Plus size={14} />
                <span>Add note</span>
              </button>
            </div>
          </div>

          {/* RIGHT: LIVE MAP & ROUTE STATUS */}
          <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <span style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", letterSpacing: "0.06em" }}>
              LIVE MAP / VERIFIED SECTOR
            </span>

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
                <circle cx="80" cy="80" r="14" fill="#E7F5FF" stroke="#1971C2" strokeWidth="2" />
                <text x="74" y="84" fontSize="10" fontWeight="800" fill="#1971C2">G1</text>
                
                <circle cx="240" cy="80" r="14" fill="#FFF5F5" stroke="#E03131" strokeWidth="2" />
                <text x="234" y="84" fontSize="10" fontWeight="800" fill="#E03131">R1</text>

                <path d="M 94 80 L 226 80" stroke="#1971C2" strokeWidth="2" strokeDasharray="3 3" />
              </svg>

              <div
                style={{
                  position: "absolute",
                  bottom: "10px",
                  left: "10px",
                  background: "rgba(255,255,255,0.9)",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  color: "var(--ink-muted)",
                  fontStyle: "italic",
                }}
              >
                Team location not shared (radio channel active)
              </div>
            </div>

            {/* Bottom Actions: Change Plan / Close Incident */}
            <div style={{ marginTop: "auto", display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={onChangePlan}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  background: "#fff",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Change plan
              </button>

              <button
                type="button"
                onClick={onOpenCloseIncident}
                style={{
                  flex: 1.2,
                  padding: "12px",
                  borderRadius: "8px",
                  border: "none",
                  background: "var(--frame-gunmetal, #1E2022)",
                  color: "#fff",
                  fontSize: "13px",
                  fontWeight: 750,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <CheckCircle size={15} />
                <span>Close incident</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
