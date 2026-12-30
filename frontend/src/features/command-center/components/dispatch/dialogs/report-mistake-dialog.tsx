"use client";

import { useState } from "react";
import { X, Send, AlertTriangle } from "lucide-react";
import { policeIncidentService } from "@/features/command-center/services/police-incident-service";

interface ReportMistakeDialogProps {
  incidentId: string;
  placeName: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

export function ReportMistakeDialog({
  incidentId,
  placeName,
  onClose,
  onSubmitted,
}: ReportMistakeDialogProps) {
  const [wrongType, setWrongType] = useState<
    "Wrong place" | "Crowd level is wrong" | "Route is wrong" | "Other"
  >("Crowd level is wrong");
  const [description, setDescription] = useState("");
  const [observedTime, setObservedTime] = useState(
    new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + " IST"
  );
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    policeIncidentService.submitCorrection({
      incidentId,
      wrongType,
      description: description.trim(),
      observedTime,
      reportedBy: "Ground Officer Patil",
    });

    setIsSuccess(true);
    setTimeout(() => {
      onSubmitted?.();
      onClose();
    }, 1400);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(12, 14, 16, 0.65)",
        backdropFilter: "blur(6px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          backgroundColor: "#FFFFFF",
          borderRadius: "14px",
          padding: "24px",
          boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
          border: "1px solid rgba(0,0,0,0.1)",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          fontFamily: "Inter, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 800, textTransform: "uppercase", color: "#D9480F", letterSpacing: "0.04em", display: "flex", alignItems: "center", gap: "6px" }}>
              <AlertTriangle size={14} />
              <span>Ground Correction</span>
            </div>
            <h3 style={{ fontSize: "17px", fontWeight: 800, margin: "4px 0 0 0", color: "var(--ink-charcoal)" }}>
              Report Wrong Information
            </h3>
            <p style={{ fontSize: "12px", color: "var(--ink-muted)", margin: "2px 0 0 0" }}>
              Location: <strong>{placeName}</strong> ({incidentId})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--ink-muted)",
              cursor: "pointer",
              padding: "4px",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {isSuccess ? (
          <div
            style={{
              padding: "20px",
              borderRadius: "10px",
              backgroundColor: "#D3F9D8",
              color: "#2B8A3E",
              textAlign: "center",
              fontSize: "13.5px",
              fontWeight: 700,
            }}
          >
            Correction sent to the duty officer.
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <label style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--ink-muted)", display: "block", marginBottom: "4px" }}>
                What is wrong?
              </label>
              <select
                value={wrongType}
                onChange={(e) => setWrongType(e.target.value as any)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  fontSize: "13px",
                  fontWeight: 600,
                  outline: "none",
                  backgroundColor: "#FAF9F5",
                }}
              >
                <option value="Wrong place">Wrong place</option>
                <option value="Crowd level is wrong">Crowd level is wrong</option>
                <option value="Route is wrong">Route is wrong</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--ink-muted)", display: "block", marginBottom: "4px" }}>
                What did you see?
              </label>
              <textarea
                required
                rows={3}
                placeholder="Write what you saw on the ground..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  fontSize: "13px",
                  outline: "none",
                  resize: "none",
                  backgroundColor: "#FAF9F5",
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: "11.5px", fontWeight: 700, color: "var(--ink-muted)", display: "block", marginBottom: "4px" }}>
                When?
              </label>
              <input
                type="text"
                value={observedTime}
                onChange={(e) => setObservedTime(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.15)",
                  fontSize: "13px",
                  outline: "none",
                  backgroundColor: "#FAF9F5",
                }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: "9px 14px",
                  borderRadius: "8px",
                  border: "1px solid rgba(0,0,0,0.12)",
                  background: "#fff",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: "9px 18px",
                  borderRadius: "8px",
                  border: "none",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  boxShadow: "0 2px 8px rgba(244, 91, 19, 0.25)",
                }}
              >
                <Send size={13} />
                <span>Send correction</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
