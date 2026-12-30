import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ScenarioSimulationBar } from "./scenario-simulation-bar";
import { MapLayerLegendWidget } from "./map-layer-legend-widget";
import { AntiHerdingBlueprintModal } from "./anti-herding-blueprint-modal";

describe("ScenarioSimulationBar & Digital Twin Controls", () => {
  it("renders slider, presets, and evaluates mathematical metrics correctly", async () => {
    const user = userEvent.setup();
    const onMetricsChange = vi.fn();
    const onSimulationChange = vi.fn();

    render(
      <ScenarioSimulationBar
        onMetricsChange={onMetricsChange}
        onSimulationChange={onSimulationChange}
      />
    );

    // Initial render
    expect(screen.getByText(/Digital Twin Simulator/i)).toBeInTheDocument();
    expect(screen.getByText(/Morning Normal/i)).toBeInTheDocument();
    expect(screen.getByText(/Auspicious Snan Peak/i)).toBeInTheDocument();

    // Click Peak Surge preset (22,000 visitors)
    const peakBtn = screen.getByRole("button", { name: /Auspicious Snan Peak/i });
    await user.click(peakBtn);

    // Simulation metrics update to reflect peak crowd
    expect(screen.getByText(/22,000/i)).toBeInTheDocument();
    expect(onSimulationChange).toHaveBeenCalledWith(22000, false);
  });

  it("toggles Anti-Herding rebalance and opens tactical blueprint", async () => {
    const user = userEvent.setup();
    const onOpenBlueprint = vi.fn();
    const onSimulationChange = vi.fn();

    render(
      <ScenarioSimulationBar
        onOpenBlueprint={onOpenBlueprint}
        onSimulationChange={onSimulationChange}
      />
    );

    const antiHerdingBtn = screen.getByRole("button", { name: /Execute Anti-Herding/i });
    await user.click(antiHerdingBtn);

    // Anti-Herding is engaged
    expect(onOpenBlueprint).toHaveBeenCalled();
    expect(screen.getByText(/Anti-Herding ACTIVE/i)).toBeInTheDocument();
    expect(screen.getByText(/View Blueprint Details/i)).toBeInTheDocument();
  });

  it("collapses into a small floating pill and expands back on click", async () => {
    const user = userEvent.setup();

    render(<ScenarioSimulationBar />);

    // Initially expanded
    expect(screen.getByText(/Simulated Inflow Crowd/i)).toBeInTheDocument();
    const collapseBtn = screen.getByRole("button", { name: /Collapse/i });
    await user.click(collapseBtn);

    // Collapsed state: small div saying "Digital Twin Simulator" is visible
    expect(screen.queryByText(/Simulated Inflow Crowd/i)).not.toBeInTheDocument();
    const pill = screen.getByRole("button", { name: /Expand Digital Twin Simulator/i });
    expect(pill).toBeInTheDocument();
    expect(pill).toHaveTextContent("Digital Twin Simulator");

    // Click pill to expand back
    await user.click(pill);
    expect(screen.getByText(/Simulated Inflow Crowd/i)).toBeInTheDocument();
  });
});

describe("MapLayerLegendWidget", () => {
  it("renders layer controls, allows toggling layers and applying presets", async () => {
    const user = userEvent.setup();
    const onToggleLayer = vi.fn();
    const onApplyPreset = vi.fn();

    const mockLayers = {
      crowd: true,
      traffic: true,
      cameras: false,
      hotels: false,
      hospitals: true,
      resources: true,
    };

    render(
      <MapLayerLegendWidget
        layers={mockLayers}
        onToggleLayer={onToggleLayer}
        onApplyPreset={onApplyPreset}
      />
    );

    // Header pill
    const headerPill = screen.getByText(/Map Layers & Legend/i);
    expect(headerPill).toBeInTheDocument();
    expect(screen.getByText(/4 Active/i)).toBeInTheDocument();

    // Expand panel
    await user.click(headerPill);

    // Toggles should now be visible
    expect(screen.getByText(/Hospitals & Emergency Care/i)).toBeInTheDocument();
    expect(screen.getByText(/Hotels & Accommodations/i)).toBeInTheDocument();

    // Click hospital toggle
    const hospitalRow = screen.getByText(/Hospitals & Emergency Care/i);
    await user.click(hospitalRow);
    expect(onToggleLayer).toHaveBeenCalledWith("hospitals");

    // Click Clean Map preset
    const cleanPresetBtn = screen.getByRole("button", { name: /Clean Map/i });
    await user.click(cleanPresetBtn);
    expect(onApplyPreset).toHaveBeenCalledWith("clean");
  });
});

describe("AntiHerdingBlueprintModal", () => {
  it("renders 3-stage tactical pipeline and metric comparison for judges", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onFocusArc = vi.fn();

    render(
      <AntiHerdingBlueprintModal
        isOpen={true}
        onClose={onClose}
        onFocusArc={onFocusArc}
        simulatedCrowd={22000}
      />
    );

    expect(screen.getByText(/Anti-Herding Capacity Transfer/i)).toBeInTheDocument();
    expect(screen.getByText(/Origin: Ramkund Basin/i)).toBeInTheDocument();
    expect(screen.getByText(/Target: Tapovan Grounds/i)).toBeInTheDocument();
    expect(screen.getByText(/18 Feeder Shuttles/i)).toBeInTheDocument();
    expect(screen.getByText(/0 DEFICIT/i)).toBeInTheDocument();
    expect(screen.getByText(/LOS F → Safe LOS C/i)).toBeInTheDocument();

    // Click Focus Arc button
    const focusBtn = screen.getByRole("button", { name: /Focus Transfer Arc on Map/i });
    await user.click(focusBtn);
    expect(onFocusArc).toHaveBeenCalled();
  });
});
