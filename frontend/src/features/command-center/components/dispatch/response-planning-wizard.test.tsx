import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ResponsePlanningWizard } from "./response-planning-wizard";

describe("ResponsePlanningWizard", () => {
  it("renders Step 1 with AI Inferred Cause and enables officer override", async () => {
    const onClose = vi.fn();
    const onAuthorize = vi.fn();

    render(
      <ResponsePlanningWizard
        zoneId="zone-ramkund"
        zoneName="Ramkund Sacred Basin"
        onClose={onClose}
        onAuthorizeStrategy={onAuthorize}
      />
    );

    // Initial heading and AI Inferred Context
    expect(screen.getByText(/Step 1: Situational Context & Operational Boundaries/i)).toBeInTheDocument();
    
    await waitFor(() => {
      expect(screen.getByText(/Shahi Snan Holy Bath Congregation/i)).toBeInTheDocument();
      expect(screen.getByText(/88% Confidence/i)).toBeInTheDocument();
    }, { timeout: 4000 });

    // Verify operational questions are present
    expect(screen.getByText(/1. Ground Nature & Event Cause/i)).toBeInTheDocument();
    expect(screen.getByText(/2. Expected Clearing \/ Turnover Window/i)).toBeInTheDocument();
    expect(screen.getByText(/3. Ready Tactical Force On-Site/i)).toBeInTheDocument();
    expect(screen.getByText(/4. Strategic Constraints & Executive Permissions/i)).toBeInTheDocument();

    // Override Cause to "Unregistered Protest"
    const protestBtn = screen.getByRole("button", { name: /Unregistered Protest/i });
    fireEvent.click(protestBtn);

    expect(screen.getByText(/Officer Overridden/i)).toBeInTheDocument();

    // Click "Synthesize Strategies"
    const synthesizeBtn = screen.getByRole("button", { name: /Synthesize Strategies/i });
    fireEvent.click(synthesizeBtn);

    // Moves to Step 2
    await waitFor(() => {
      expect(screen.getByText(/Step 2: AI Synthesized Strategies/i)).toBeInTheDocument();
    }, { timeout: 4000 });

    expect(screen.getByText(/Strategy 2 — Vehicular Rerouting/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Peak Density:/i).length).toBe(3);
  }, 20000);
});
