import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UnifiedDiagnosticModal } from "./unified-diagnostic-modal";
import { MOCK_UNIFIED_DIAGNOSTICS } from "@/mock/mock-unified-diagnostics";

describe("UnifiedDiagnosticModal Component", () => {
  const mockData = MOCK_UNIFIED_DIAGNOSTICS["zone-ramkund"];

  it("renders modal header, title, and badge correctly", () => {
    render(
      <UnifiedDiagnosticModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/Ramkund Sacred Basin Surge & Chokepoint/i)).toBeInTheDocument();
    expect(screen.getByText(/CRITICAL CROWD SURGE DETECTED/i)).toBeInTheDocument();
  });

  it("renders top 3 KPI cards with plain English badges", () => {
    render(
      <UnifiedDiagnosticModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/Current Density \/ Headcount/i)).toBeInTheDocument();
    expect(screen.getByText(/Net Flow Velocity \/ Delta/i)).toBeInTheDocument();
    expect(screen.getByText(/Time to Critical Choke \/ Stampede/i)).toBeInTheDocument();

    // Plain English badges without complex formulas
    expect(screen.getByText(/184% Capacity \(Very Crowded\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Filling Up Fast \(\+85\/min\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Action Needed Now \(~8 mins\)/i)).toBeInTheDocument();
  });

  it("renders sensor verification evidence and sub-officer ground report", () => {
    render(
      <UnifiedDiagnosticModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText(/Sensor Verification Evidence/i)).toBeInTheDocument();
    expect(screen.getByText(/Ramkund Ingress Barricade Beam/i)).toBeInTheDocument();
    expect(screen.getByText(/CRITICAL OVERRUN/i)).toBeInTheDocument();
    expect(screen.getByText(/Sub-officer reports queue spilled beyond capacity/i)).toBeInTheDocument();
  });

  it("toggles between live video and heatmap fallback", () => {
    render(
      <UnifiedDiagnosticModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    const toggleBtn = screen.getByRole("button", { name: /view heatmap/i });
    fireEvent.click(toggleBtn);

    expect(screen.getByText(/COLOR DENSITY HEATMAP/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /view video/i })).toBeInTheDocument();
  });

  it("triggers action button callbacks", () => {
    const handleInspect = vi.fn();
    const handleRunPlan = vi.fn();

    render(
      <UnifiedDiagnosticModal
        data={mockData}
        isOpen={true}
        onClose={vi.fn()}
        onInspectPhysicalSector={handleInspect}
        onRunEmergencyActionPlan={handleRunPlan}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /inspect physical sector/i }));
    expect(handleInspect).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /run emergency action plan/i }));
    expect(handleRunPlan).toHaveBeenCalledTimes(1);
  });
});
