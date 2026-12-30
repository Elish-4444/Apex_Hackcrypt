import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConversationalAiPlanningModal } from "./conversational-ai-planning-modal";

describe("ConversationalAiPlanningModal — Dynamic Multi-turn HITL Planning", () => {
  it("renders dynamic conversation interface with initial question and interactive chips", async () => {
    const handleClose = vi.fn();
    const handleAuthorize = vi.fn();

    render(
      <ConversationalAiPlanningModal
        zoneId="zone-ramkund"
        zoneName="Ramkund Sacred Ghats"
        initialTelemetrySummary="6.8 ppl/m² density"
        onClose={handleClose}
        onAuthorizePlan={handleAuthorize}
      />
    );

    // Dialog title & zone context
    expect(screen.getByText(/Human-in-the-Loop Tactical Response Engine/i)).toBeInTheDocument();
    expect(screen.getByText(/Target:/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Ramkund Sacred Ghats/i).length).toBeGreaterThan(0);

    // AI question presented
    expect(await screen.findByText(/Evidentiary sensor telemetry flags critical congestion/i)).toBeInTheDocument();

    // Suggested response chips are clickable
    expect(await screen.findByRole("button", { name: /Unannounced Public Protest/i })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Auspicious Shahi Snan/i })).toBeInTheDocument();
  });

  it("submits operator answer and dynamically triggers follow-up question", async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();

    render(
      <ConversationalAiPlanningModal
        zoneId="zone-ramkund"
        zoneName="Ramkund Sacred Ghats"
        initialTelemetrySummary="6.8 ppl/m² density"
        onClose={handleClose}
      />
    );

    // Click protest answer chip
    const protestChip = await screen.findByRole("button", { name: /Unannounced Public Protest/i });
    await user.click(protestChip);

    // AI adapts dynamically: presents movement vector inquiry
    expect(await screen.findByText(/protestors stationary/i, {}, { timeout: 4000 })).toBeInTheDocument();
  });
});
