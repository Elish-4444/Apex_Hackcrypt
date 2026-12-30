import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { UnifiedAlertCenter } from "./unified-alert-center";

describe("UnifiedAlertCenter — Early Warning and Cross-Domain Alert Ingestion", () => {
  it("renders alerts with critical and warning indicators", () => {
    const onPlanAi = vi.fn();
    const onLocate = vi.fn();

    render(
      <UnifiedAlertCenter
        onPlanAiResponse={onPlanAi}
        onLocateMap={onLocate}
      />
    );

    expect(screen.getByText(/Unified Alert & Early Warning Center/i)).toBeInTheDocument();
    expect(screen.getByText(/Extreme Ingress Density Surge/i)).toBeInTheDocument();
    expect(screen.getByText(/Trauma Emergency Corridor Blockade/i)).toBeInTheDocument();
    expect(screen.getByText(/2 Critical/i)).toBeInTheDocument();
  });

  it("filters alerts by jurisdiction", () => {
    render(<UnifiedAlertCenter />);

    const privateBtn = screen.getByRole("button", { name: /Private Enterprise/i });
    fireEvent.click(privateBtn);

    expect(screen.getByText(/Trauma Emergency Corridor Blockade/i)).toBeInTheDocument();
    expect(screen.queryByText(/Extreme Ingress Density Surge/i)).not.toBeInTheDocument();
  });

  it("triggers AI Response planning when Engage AI Planner is clicked", () => {
    const onPlanAi = vi.fn();

    render(<UnifiedAlertCenter onPlanAiResponse={onPlanAi} />);

    const engageButtons = screen.getAllByRole("button", { name: /Engage AI Planner/i });
    expect(engageButtons.length).toBeGreaterThan(0);
    fireEvent.click(engageButtons[0]);

    expect(onPlanAi).toHaveBeenCalledTimes(1);
    expect(onPlanAi).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "ALT-2026-0924-01",
        severity: "critical",
      })
    );
  });
});
