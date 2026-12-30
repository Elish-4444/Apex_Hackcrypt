import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PremisesFloorPlanViewer } from "./premises-floor-plan-viewer";

describe("Premises Unified Inspect & Before/After Planning Flow", () => {
  it(
    "renders Inspect Room Situation button and opens Unified Diagnostic Modal",
    async () => {
      const handlePlanAi = vi.fn();

      render(
        <PremisesFloorPlanViewer
          onPlanAiResponse={vi.fn()}
          onEmergencyPlanSent={handlePlanAi}
        />
      );

      // Click the Inspect Room Situation button in the right drawer
      const inspectBtn = screen.getByRole("button", { name: /inspect room situation/i });
      expect(inspectBtn).toBeInTheDocument();
      fireEvent.click(inspectBtn);

      // Expect Unified Diagnostic Modal to open
      expect(await screen.findByRole("dialog", { name: /inspect situation diagnostic modal/i })).toBeInTheDocument();
      expect(screen.getByText(/Current Density \/ Headcount/i)).toBeInTheDocument();
      expect(screen.getByText(/Sensor Verification Evidence/i)).toBeInTheDocument();

      // Click Run Emergency Action Plan button
      const runPlanBtn = screen.getByRole("button", { name: /run emergency action plan/i });
      fireEvent.click(runPlanBtn);

      // Expect Plan Response Modal with Before & After comparator to open
      expect(await screen.findByRole("dialog", { name: /emergency response planning workspace/i })).toBeInTheDocument();
      expect(screen.getAllByText(/BEFORE PLAN/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/AFTER PROPOSED PLAN/i).length).toBeGreaterThan(0);

      // Finalize the plan for review. Nothing is sent yet.
      const deployBtn = screen.getByRole("button", { name: /Deploy Plan Now/i });
      fireEvent.click(deployBtn);

      expect(await screen.findByRole("dialog", { name: /review before sending/i })).toBeInTheDocument();
      expect(screen.queryByText(/Human-in-the-Loop Tactical Response Engine/i)).not.toBeInTheDocument();
      expect(handlePlanAi).not.toHaveBeenCalled();

      fireEvent.click(screen.getByLabelText(/I checked the place and route details/i));
      fireEvent.click(screen.getByLabelText(/I understand this will send an order/i));
      fireEvent.click(screen.getByRole("button", { name: /Send order/i }));
      fireEvent.click(screen.getByRole("button", { name: /Yes, send order/i }));

      expect(handlePlanAi).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("dialog", { name: /review before sending/i })).not.toBeInTheDocument();
    },
    15000
  );
});
