"use client";

import { useState } from "react";
import { AlertTriangle, ChevronLeft, Send, ShieldAlert, X } from "lucide-react";

export interface ReviewPlanAction {
  id: string;
  stepNumber: number;
  instruction: string;
  assignedTeam: string;
}

export interface ReviewOrderDraft {
  location: string;
  actions: ReviewPlanAction[];
  recipientTeams: string[];
  availableTeams: string[];
  message: string;
  warning?: string;
  confirmationTitle?: string;
}

export interface ConfirmedOrder {
  recipientTeams: string[];
  message: string;
  checkedPlaceAndRoute: true;
}

interface ReviewBeforeSendingModalProps {
  draft: ReviewOrderDraft;
  onBack: () => void;
  onClose: () => void;
  onOrderSent: (order: ConfirmedOrder) => void | Promise<void>;
}

export function ReviewBeforeSendingModal({
  draft,
  onBack,
  onClose,
  onOrderSent,
}: ReviewBeforeSendingModalProps) {
  const [selectedTeams, setSelectedTeams] = useState<string[]>(draft.recipientTeams);
  const [message, setMessage] = useState(draft.message);
  const [checkedPlaceAndRoute, setCheckedPlaceAndRoute] = useState(false);
  const [understoodBinding, setUnderstoodBinding] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const canSubmit =
    checkedPlaceAndRoute &&
    understoodBinding &&
    selectedTeams.length > 0 &&
    message.trim().length > 0;

  const toggleTeam = (team: string) => {
    setSelectedTeams((current) =>
      current.includes(team)
        ? current.filter((selectedTeam) => selectedTeam !== team)
        : [...current, team]
    );
  };

  const confirmOrder = async () => {
    if (!canSubmit || isSubmitting) return;

    setIsSubmitting(true);
    setErrorText(null);
    try {
      await onOrderSent({
        recipientTeams: selectedTeams,
        message: message.trim(),
        checkedPlaceAndRoute: true,
      });
      setIsConfirming(false);
    } catch {
      setErrorText("Order was not sent. Check the connection and try again.");
      setIsConfirming(false);
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Review before sending"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 10010,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          backgroundColor: "rgba(12, 14, 16, 0.68)",
          backdropFilter: "blur(8px)",
          fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section
          style={{
            width: "min(680px, 100%)",
            maxHeight: "92vh",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            border: "1px solid rgba(0, 0, 0, 0.12)",
            borderRadius: "16px",
            backgroundColor: "#FFFFFF",
            boxShadow: "0 24px 64px rgba(0, 0, 0, 0.28)",
          }}
        >
          <header
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "16px",
              padding: "16px 24px",
              borderBottom: "1px solid rgba(0, 0, 0, 0.08)",
              backgroundColor: "var(--surface-canvas, #F7F5F0)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to suggested plan"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  flexShrink: 0,
                  padding: "6px 0",
                  border: 0,
                  background: "transparent",
                  color: "var(--action-orange, #C2410C)",
                  fontSize: "12.5px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Suggested plan
              </button>
              <span aria-hidden="true" style={{ color: "rgba(0, 0, 0, 0.2)" }}>|</span>
              <h2
                style={{
                  overflow: "hidden",
                  margin: 0,
                  color: "var(--ink-charcoal, #1C1B1A)",
                  fontSize: "17px",
                  fontWeight: 800,
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                Review before sending — {draft.location}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close review"
              style={{
                width: "32px",
                height: "32px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                border: "1px solid rgba(0, 0, 0, 0.12)",
                borderRadius: "8px",
                backgroundColor: "#FFFFFF",
                color: "var(--ink-charcoal, #1C1B1A)",
                cursor: "pointer",
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              overflowY: "auto",
              padding: "24px",
            }}
          >
            {errorText && (
              <div role="alert" style={{ padding: "12px", borderRadius: "8px", backgroundColor: "#FFE3E3", color: "#A61E1E", fontSize: "13px", fontWeight: 700 }}>
                {errorText}
              </div>
            )}

            <section aria-labelledby="review-actions-heading">
              <h3 id="review-actions-heading" style={{ margin: "0 0 8px", color: "var(--ink-muted, #625F5A)", fontSize: "12px", fontWeight: 800 }}>
                Actions ready to send
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {draft.actions.map((action) => (
                  <div
                    key={action.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "16px",
                      padding: "10px 14px",
                      border: "1px solid rgba(0, 0, 0, 0.07)",
                      borderRadius: "8px",
                      backgroundColor: "#FAF9F5",
                      color: "var(--ink-charcoal, #1C1B1A)",
                      fontSize: "13px",
                    }}
                  >
                    <strong>{action.stepNumber}. {action.instruction}</strong>
                    <span style={{ flexShrink: 0, color: "var(--action-orange, #C2410C)", fontSize: "11.5px", fontWeight: 700 }}>
                      {action.assignedTeam}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {draft.warning && (
              <div
                role="note"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "12px 14px",
                  border: "1px solid #F08C8C",
                  borderRadius: "8px",
                  backgroundColor: "#FFF5F5",
                  color: "#A61E1E",
                  fontSize: "12.5px",
                  fontWeight: 700,
                }}
              >
                <AlertTriangle size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
                <span>{draft.warning}</span>
              </div>
            )}

            <fieldset style={{ margin: 0, padding: 0, border: 0 }}>
              <legend style={{ marginBottom: "8px", color: "var(--ink-muted, #625F5A)", fontSize: "12px", fontWeight: 800 }}>
                Send to
              </legend>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {draft.availableTeams.map((team) => {
                  const selected = selectedTeams.includes(team);
                  return (
                    <button
                      key={team}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleTeam(team)}
                      style={{
                        padding: "7px 14px",
                        border: selected ? "1px solid var(--action-orange, #C2410C)" : "1px solid rgba(0, 0, 0, 0.14)",
                        borderRadius: "8px",
                        backgroundColor: selected ? "rgba(244, 91, 19, 0.08)" : "#FFFFFF",
                        color: selected ? "var(--action-orange, #C2410C)" : "var(--ink-charcoal, #1C1B1A)",
                        fontSize: "12.5px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {selected ? "Selected: " : "Add: "}{team}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <label style={{ display: "flex", flexDirection: "column", gap: "6px", color: "var(--ink-muted, #625F5A)", fontSize: "12px", fontWeight: 800 }}>
              Message
              <textarea
                rows={3}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid rgba(0, 0, 0, 0.16)",
                  borderRadius: "8px",
                  outlineColor: "var(--action-orange, #C2410C)",
                  backgroundColor: "#FAF9F5",
                  color: "var(--ink-charcoal, #1C1B1A)",
                  font: "500 13px/1.5 inherit",
                  resize: "vertical",
                }}
              />
            </label>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--ink-charcoal, #1C1B1A)", fontSize: "12.5px", fontWeight: 650, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={checkedPlaceAndRoute}
                  onChange={(event) => setCheckedPlaceAndRoute(event.target.checked)}
                  style={{ width: "16px", height: "16px", accentColor: "var(--action-orange, #C2410C)" }}
                />
                I checked the place and route details.
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--ink-charcoal, #1C1B1A)", fontSize: "12.5px", fontWeight: 650, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={understoodBinding}
                  onChange={(event) => setUnderstoodBinding(event.target.checked)}
                  style={{ width: "16px", height: "16px", accentColor: "var(--action-orange, #C2410C)" }}
                />
                I understand this will send an order to the selected team.
              </label>
            </div>

            <footer style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "4px" }}>
              <button type="button" onClick={onBack} style={{ padding: "10px 16px", border: "1px solid rgba(0, 0, 0, 0.15)", borderRadius: "8px", backgroundColor: "#FFFFFF", color: "var(--ink-charcoal, #1C1B1A)", fontSize: "13px", fontWeight: 650, cursor: "pointer" }}>
                Back
              </button>
              <button
                type="button"
                disabled={!canSubmit || isSubmitting}
                onClick={() => setIsConfirming(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 22px",
                  border: 0,
                  borderRadius: "8px",
                  backgroundColor: canSubmit ? "var(--action-orange, #C2410C)" : "#B8B8B8",
                  color: "#FFFFFF",
                  fontSize: "13px",
                  fontWeight: 750,
                  cursor: canSubmit ? "pointer" : "not-allowed",
                  boxShadow: canSubmit ? "0 3px 10px rgba(194, 65, 12, 0.24)" : "none",
                }}
              >
                <Send size={14} aria-hidden="true" />
                Send order
              </button>
            </footer>
          </div>
        </section>
      </div>

      {isConfirming && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label="Confirm order"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10020,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            backgroundColor: "rgba(12, 14, 16, 0.76)",
            backdropFilter: "blur(8px)",
          }}
        >
          <section style={{ width: "min(440px, 100%)", display: "flex", flexDirection: "column", gap: "16px", padding: "24px", borderRadius: "14px", backgroundColor: "#FFFFFF", boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <ShieldAlert size={22} aria-hidden="true" style={{ color: "var(--action-orange, #C2410C)" }} />
              <h3 style={{ margin: 0, color: "var(--ink-charcoal, #1C1B1A)", fontSize: "16px", fontWeight: 800 }}>
                {draft.confirmationTitle || "Confirm field order"}
              </h3>
            </div>
            <p style={{ margin: 0, color: "var(--ink-charcoal, #1C1B1A)", fontSize: "13px", lineHeight: 1.5 }}>
              Send {draft.actions.length} {draft.actions.length === 1 ? "action" : "actions"} to <strong>{selectedTeams.join(", ")}</strong>?
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button type="button" disabled={isSubmitting} onClick={() => setIsConfirming(false)} style={{ padding: "8px 14px", border: "1px solid rgba(0, 0, 0, 0.12)", borderRadius: "8px", backgroundColor: "#FFFFFF", fontSize: "12.5px", fontWeight: 650, cursor: "pointer" }}>
                Cancel
              </button>
              <button type="button" disabled={isSubmitting} onClick={confirmOrder} style={{ padding: "8px 18px", border: 0, borderRadius: "8px", backgroundColor: "var(--action-orange, #C2410C)", color: "#FFFFFF", fontSize: "12.5px", fontWeight: 750, cursor: isSubmitting ? "wait" : "pointer" }}>
                {isSubmitting ? "Sending…" : "Yes, send order"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
