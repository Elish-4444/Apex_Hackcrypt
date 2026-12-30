import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HistoricalReplayConsole } from "./historical-replay-console";

describe("HistoricalReplayConsole — Operational Crowd Replay", () => {
  it("renders past incident records, peak metrics, and scrubber controls", () => {
    render(<HistoricalReplayConsole />);

    expect(screen.getByText(/Past Incidents & Exercises/i)).toBeInTheDocument();
    expect(screen.getByText(/Incident Time Scrubber/i)).toBeInTheDocument();
    expect(screen.getByText(/Observed Real-World Crowd/i)).toBeInTheDocument();
    expect(screen.getByText(/Model Anticipated Crowd/i)).toBeInTheDocument();
    expect(screen.getByText(/Field Directives Timeline/i)).toBeInTheDocument();
  });

  it("scrubs the time slider and updates timeline position", async () => {
    render(<HistoricalReplayConsole />);

    const slider = screen.getByLabelText(/Time horizon scrubber/i);
    expect(slider).toBeInTheDocument();

    fireEvent.change(slider, { target: { value: "20" } });
    expect(screen.getByText(/T\+20 min/i)).toBeInTheDocument();
  });

  it("calls onOpenReport when View Certified Legal Report is clicked", async () => {
    const handleOpenReport = vi.fn();
    const user = userEvent.setup();

    render(<HistoricalReplayConsole onOpenReport={handleOpenReport} />);

    const reportButton = screen.getByRole("button", { name: /View Certified Legal Report/i });
    await user.click(reportButton);

    expect(handleOpenReport).toHaveBeenCalledWith("rep-2026-001");
  });
});
