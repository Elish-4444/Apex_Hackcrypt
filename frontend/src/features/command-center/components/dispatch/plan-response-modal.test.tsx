import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PlanResponseModal } from "./plan-response-modal";
import { MOCK_UNIFIED_DIAGNOSTICS } from "@/mock/mock-unified-diagnostics";

describe("PlanResponseModal Component", () => {
  const mockData = MOCK_UNIFIED_DIAGNOSTICS["zone-ramkund"];

  it("renders response planner header and top comparison cards", () => {
    render(
      <PlanResponseModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/EMERGENCY RESPONSE PLANNER/i)).toBeInTheDocument();
    expect(screen.getByText(/CURRENT LIVE OCCUPANCY/i)).toBeInTheDocument();
    expect(screen.getByText(/PROJECTED AT T\+30 MINS/i)).toBeInTheDocument();
    expect(screen.getByText(/ESTIMATED CLEARANCE TIME/i)).toBeInTheDocument();
  });

  it("renders Before and After visual comparator elements", () => {
    render(
      <PlanResponseModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.getAllByText(/BEFORE PLAN/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/AFTER PROPOSED PLAN/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Gate 1: BLOCKED 🔴/i)).toBeInTheDocument();
    expect(screen.getByText(/Gate 3: OPEN \(Free Flow\) 🟢/i)).toBeInTheDocument();
  });

  it("allows officer adjustment via quick chip and updates AI response", () => {
    render(
      <PlanResponseModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    const quickChip = screen.getByRole("button", { name: /"I only have 20 officers"/i });
    fireEvent.click(quickChip);

    expect(screen.getByText(/Plan adjusted for 20 officers/i)).toBeInTheDocument();
    expect(screen.getByText(/Place 12 officers at Gate 3/i)).toBeInTheDocument();
  });

  it("finalizes the plan for review without claiming orders were dispatched", () => {
    const handleDeploy = vi.fn();

    render(
      <PlanResponseModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
        onDeployPlan={handleDeploy}
      />
    );

    const deployBtn = screen.getByRole("button", { name: /Deploy Plan Now/i });
    fireEvent.click(deployBtn);

    expect(handleDeploy).toHaveBeenCalledTimes(1);
    expect(handleDeploy).toHaveBeenCalledWith(
      expect.objectContaining({
        location: "Ramkund Sacred Basin",
        deployedOfficers: 30,
        ordersSent: false,
      })
    );
    expect(screen.queryByText(/Orders Dispatched to Field/i)).not.toBeInTheDocument();
  });
});
