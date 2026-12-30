import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OperationsDashboardView } from "./operations-dashboard-view";
import { AppProviders } from "@/lib/providers/app-providers";

describe("Dashboard Unified Inspect & Before/After Planning Flow", () => {
  it(
    "opens Unified Diagnostic Modal and transitions to Plan Response with Before/After comparator",
    async () => {
      const handlePlanResponse = vi.fn();

      render(
        <AppProviders>
          <OperationsDashboardView
            onOpenMap={vi.fn()}
            onEmergencyPlanSent={handlePlanResponse}
            childrenMapPanel={<div data-testid="mock-live-map">Live City Map</div>}
          />
        </AppProviders>
      );

      // Find Inspect Situation button in Immediate Actions
      const inspectBtn = screen.getByRole("button", { name: /inspect situation/i });
      expect(inspectBtn).toBeInTheDocument();

      // Click Inspect Situation
      fireEvent.click(inspectBtn);

      // Expect Unified Diagnostic Modal to open
      expect(await screen.findByRole("dialog", { name: /inspect situation diagnostic modal/i })).toBeInTheDocument();
      expect(screen.getByText(/Red Triage Bay Surge & Chokepoint/i)).toBeInTheDocument();
      expect(screen.getByText(/160% Capacity \(Very Crowded\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Sensor Verification Evidence/i)).toBeInTheDocument();

      // Click Run Emergency Action Plan
      const runPlanBtn = screen.getByRole("button", { name: /run emergency action plan/i });
      fireEvent.click(runPlanBtn);

      // Expect Plan Response Modal to open
      expect(await screen.findByRole("dialog", { name: /emergency response planning workspace/i })).toBeInTheDocument();
      expect(screen.getAllByText(/BEFORE PLAN/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/AFTER PROPOSED PLAN/i).length).toBeGreaterThan(0);

      // Finalize the plan for review. Nothing is sent yet.
      const deployBtn = screen.getByRole("button", { name: /Deploy Plan Now/i });
      fireEvent.click(deployBtn);

      expect(await screen.findByRole("dialog", { name: /review before sending/i })).toBeInTheDocument();
      expect(screen.queryByText(/Human-in-the-Loop Tactical Response Engine/i)).not.toBeInTheDocument();
      expect(handlePlanResponse).not.toHaveBeenCalled();

      fireEvent.click(screen.getByLabelText(/I checked the place and route details/i));
      fireEvent.click(screen.getByLabelText(/I understand this will send an order/i));
      fireEvent.click(screen.getByRole("button", { name: /Send order/i }));
      fireEvent.click(screen.getByRole("button", { name: /Yes, send order/i }));

      expect(handlePlanResponse).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("dialog", { name: /review before sending/i })).not.toBeInTheDocument();
    },
    15000
  );
});
