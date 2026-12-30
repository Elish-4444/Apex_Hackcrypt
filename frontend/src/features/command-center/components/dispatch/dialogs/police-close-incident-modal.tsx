"use client";

import { useState } from "react";
import {
  X,
  ChevronLeft,
  CheckCircle2,
  FileCheck,
  Download,
  MapPin,
  Clock,
  ArrowRight,
} from "lucide-react";
import type { PoliceIncident } from "@/contracts/police-incident-flow.types";
import { policeIncidentService } from "@/features/command-center/services/police-incident-service";

interface PoliceCloseIncidentModalProps {
  incident: PoliceIncident;
  onBackToResponse: () => void;
  onIncidentClosed: () => void;
  onClose: () => void;
}

export function PoliceCloseIncidentModal({
  incident,
  onBackToResponse,
  onIncidentClosed,
  onClose,
}: PoliceCloseIncidentModalProps) {
  const [outcome, setOutcome] = useState<
    "crowd_cleared" | "handed_over" | "false_alert" | "other"
  >("crowd_cleared");
  const [shortNote, setShortNote] = useState("");
  const [isClosed, setIsClosed] = useState(incident.status === "closed");
  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  const closedAtTime =
    incident.closure?.closedAt ||
    new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST";

  const handleCloseIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shortNote.trim()) return;

    policeIncidentService.closeIncident(incident.id, {
      outcome,
      shortNote: shortNote.trim(),
      closedBy: "Officer Rajesh Mane, IPS",
    });

    setIsClosed(true);
  };

  const handleDownloadReport = () => {
    setDownloadToast(`Report dossier downloaded for ${incident.id}`);
    setTimeout(() => setDownloadToast(null), 3000);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(12, 14, 16, 0.68)",
        backdropFilter: "blur(8px)",
        zIndex: 9950,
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
          maxWidth: "580px",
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
            {!isClosed && (
              <button
                type="button"
                onClick={onBackToResponse}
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
                <span>Back to response</span>
              </button>
            )}

            <h2 style={{ fontSize: "17px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal)" }}>
              {isClosed ? "Incident Closed" : "Close Incident"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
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

        {downloadToast && (
          <div style={{ padding: "8px 24px", background: "#D3F9D8", color: "#2B8A3E", fontSize: "12px", fontWeight: 700 }}>
            {downloadToast}
          </div>
        )}

        {/* Form or Post-Close Screen */}
        {!isClosed ? (
          <form onSubmit={handleCloseIncident} style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ fontSize: "13px", color: "var(--ink-muted)" }}>
              Recording closure for: <strong>{incident.placeName}</strong> ({incident.id})
            </div>

            <div>
              <label style={{ fontSize: "11.5px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", display: "block", marginBottom: "6px" }}>
                What happened? (Required)
              </label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as any)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  fontSize: "13px",
                  fontWeight: 600,
                  outline: "none",
                  backgroundColor: "#FAF9F5",
                }}
              >
                <option value="crowd_cleared">Crowd cleared</option>
                <option value="handed_over">Handed to another team</option>
                <option value="false_alert">False alert</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: "11.5px", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)", display: "block", marginBottom: "6px" }}>
                Short note (Required)
              </label>
              <textarea
                required
                rows={3}
                placeholder="Write what happened..."
                value={shortNote}
                onChange={(e) => setShortNote(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  fontSize: "13px",
                  outline: "none",
                  resize: "none",
                  backgroundColor: "#FAF9F5",
                  fontFamily: "inherit",
                }}
              />
            </div>

            <div style={{ padding: "10px 12px", borderRadius: "8px", backgroundColor: "#FAF9F5", fontSize: "12px", color: "var(--ink-muted)" }}>
              Closed at: <strong>{closedAtTime}</strong>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
              <button
                type="button"
                onClick={onBackToResponse}
                style={{
                  padding: "10px 16px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.12)",
                  background: "#fff",
                  fontSize: "13px",
                  fontWeight: 650,
                  cursor: "pointer",
                }}
              >
                Back to response
              </button>

              <button
                type="submit"
                disabled={!shortNote.trim()}
                style={{
                  padding: "10px 20px",
                  borderRadius: "8px",
                  border: "none",
                  background: shortNote.trim() ? "var(--frame-gunmetal, #1E2022)" : "#CED4DA",
                  color: "#fff",
                  fontSize: "13px",
                  fontWeight: 750,
                  cursor: shortNote.trim() ? "pointer" : "not-allowed",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <CheckCircle2 size={15} />
                <span>Close incident</span>
              </button>
            </div>
          </form>
        ) : (
          /* POST-CLOSE ARCHIVED STATE */
          <div style={{ padding: "28px 24px", display: "flex", flexDirection: "column", gap: "20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  backgroundColor: "#E9ECEF",
                  color: "#495057",
                }}
              >
                [CLOSED]
              </span>
              <h3 style={{ fontSize: "18px", fontWeight: 800, margin: 0 }}>
                {incident.placeName}
              </h3>
            </div>

            <div style={{ fontSize: "13px", color: "var(--ink-muted)", lineHeight: 1.5 }}>
              Closed by <strong>{incident.closure?.closedBy || "Officer Rajesh Mane, IPS"}</strong> at {closedAtTime}
            </div>

            <div style={{ padding: "14px", borderRadius: "10px", backgroundColor: "#FAF9F5", border: "1px solid rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", gap: "6px" }}>
              <div style={{ fontSize: "11.5px", color: "var(--ink-muted)", fontWeight: 700 }}>
                RESULT & DEBRIEF NOTE:
              </div>
              <div style={{ fontSize: "14px", fontWeight: 750, color: "var(--ink-charcoal)" }}>
                {incident.closure?.outcome.replace("_", " ").toUpperCase() || outcome.replace("_", " ").toUpperCase()}
              </div>
              <div style={{ fontSize: "12.5px", color: "var(--ink-charcoal)", fontStyle: "italic" }}>
                "{incident.closure?.shortNote || shortNote}"
              </div>
            </div>

            <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
              <button
                type="button"
                onClick={handleDownloadReport}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  background: "#fff",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Download size={14} />
                <span>Download report</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onIncidentClosed();
                  onClose();
                }}
                style={{
                  flex: 1.2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "12px",
                  borderRadius: "8px",
                  border: "none",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontSize: "13px",
                  fontWeight: 750,
                  cursor: "pointer",
                }}
              >
                <span>Back to live map</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
