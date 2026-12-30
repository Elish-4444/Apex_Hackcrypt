import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AlertDiagnosticModal } from "./alert-diagnostic-modal";
import type { OperationalAlert } from "./unified-alert-center";

describe("AlertDiagnosticModal Component", () => {
  const sampleAlert: OperationalAlert = {
    id: "alert-test-01",
    title: "Primary Emergency Triage Choke",
    location: "Apollo Super Specialty Campus",
    severity: "critical",
    domain: "private",
    status: "active",
    sourceSensor: "Turnstile Optical Sensor 01",
    telemetrySummary: "Density 6.4 ppl/m² • Overcrowding critical",
    suggestedAction: "Reroute ingress traffic to North Gate",
    timestamp: "2026-09-25T12:00:00Z",
  };

  it("renders diagnostic modal and displays sensor net and CCTV stream sections", async () => {
    const handleClose = vi.fn();
    render(<AlertDiagnosticModal alert={sampleAlert} onClose={handleClose} />);

    expect(screen.getByText(/Primary Emergency Triage Choke/i)).toBeInTheDocument();
    
    await waitFor(() => {
      expect(screen.getByText("Sensor Verification Evidence")).toBeInTheDocument();
      expect(screen.getByText("LIVE STREAM EVIDENCE")).toBeInTheDocument();
    });
  });

  it("invokes onPlanResponse when clicking Plan Action Plan button", async () => {
    const handlePlan = vi.fn();
    render(
      <AlertDiagnosticModal
        alert={sampleAlert}
        onClose={vi.fn()}
        onPlanResponse={handlePlan}
      />
    );

    const planBtn = screen.getByRole("button", { name: /Plan Emergency Action Plan/i });
    fireEvent.click(planBtn);
    expect(handlePlan).toHaveBeenCalled();
  });

  it("invokes onClose when clicking the close button", () => {
    const handleClose = vi.fn();
    render(<AlertDiagnosticModal alert={sampleAlert} onClose={handleClose} />);

    const closeBtn = screen.getByRole("button", { name: "Close Diagnostics" });
    fireEvent.click(closeBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
