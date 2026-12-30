import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { IncidentReportViewer } from "./incident-report-viewer";

describe("IncidentReportViewer — Post-Incident Review & Compliance Export", () => {
  it("renders formal dossier with executive summary, peak metrics, and chronology", () => {
    render(<IncidentReportViewer />);

    // Header & Badge
    expect(screen.getByText(/Audit & Compliance Bureau/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Shahi Snan Primary Ghat Surge/i).length).toBeGreaterThan(0);

    // Summary & metrics
    expect(screen.getByText(/Executive Operations Summary/i)).toBeInTheDocument();
    expect(screen.getAllByText(/7.1 ppl\/m²/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/84,200/i)).toBeInTheDocument();

    // Cryptographic signature
    expect(screen.getByText(/Signed by: Rajesh Mane, IPS/i)).toBeInTheDocument();
    expect(screen.getByText(/Verified Legal Record/i)).toBeInTheDocument();
  });

  it("triggers PDF export and displays confirmation toast", async () => {
    const user = userEvent.setup();
    render(<IncidentReportViewer />);

    const exportBtn = screen.getByRole("button", { name: /Export Signed PDF/i });
    await user.click(exportBtn);

    expect(await screen.findByText(/Exported report #rep-2026-001 as PDF/i)).toBeInTheDocument();
  });

  it("provides direct access to Spatial Replay when onNavigateHistory is provided", async () => {
    const user = userEvent.setup();
    const handleNavigate = vi.fn();
    render(<IncidentReportViewer onNavigateHistory={handleNavigate} />);

    const replayBtn = screen.getByRole("button", { name: /Spatial Replay/i });
    await user.click(replayBtn);

    expect(handleNavigate).toHaveBeenCalled();
  });
});
