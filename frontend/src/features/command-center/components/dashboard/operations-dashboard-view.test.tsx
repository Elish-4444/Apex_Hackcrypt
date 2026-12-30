import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OperationsDashboardView } from "./operations-dashboard-view";
import { AppProviders } from "@/lib/providers/app-providers";

describe("OperationsDashboardView — Unified Workspace & Contextual In-Drawer Planning", () => {
  it("renders the unified operational workspace with floating alert container and primary surface", () => {
    const onOpenMap = vi.fn();
    const onSelectAlertLocation = vi.fn();

    render(
      <AppProviders>
        <OperationsDashboardView
          onOpenMap={onOpenMap}
          onSelectAlertLocation={onSelectAlertLocation}
          childrenMapPanel={<div data-testid="mock-live-map">Live City Map</div>}
        />
      </AppProviders>
    );

    // Primary surface has live map
    expect(screen.getByTestId("mock-live-map")).toBeInTheDocument();

    // Floating alert container
    expect(screen.getByText(/Live Operational Alerts/i)).toBeInTheDocument();
    expect(screen.getByText(/CRITICAL ALERTS/i)).toBeInTheDocument();
    expect(screen.getByText(/EXPECTED CROWD/i)).toBeInTheDocument();
    expect(screen.getByText(/Immediate Actions/i)).toBeInTheDocument();

    // Contextual drawer is open by default for selected alert rendering IncidentBriefing
    expect(screen.getByLabelText(/Contextual Incident Intelligence/i)).toBeInTheDocument();
    expect(screen.getByText(/Time to critical level/i)).toBeInTheDocument();
    expect(screen.getByText(/Why it matters/i)).toBeInTheDocument();
    expect(screen.getByText(/Forecast/i)).toBeInTheDocument();
    expect(screen.getByText(/Estimated crowd/i)).toBeInTheDocument();
  });

  it(
    "clicks an alert to focus location and transitions drawer into in-drawer planning workflow",
    async () => {
      const user = userEvent.setup();
    const onSelectAlertLocation = vi.fn();
    const onOpenPlanResponse = vi.fn();

    render(
      <AppProviders>
        <OperationsDashboardView
          onOpenMap={vi.fn()}
          onOpenPlanResponse={onOpenPlanResponse}
          onSelectAlertLocation={onSelectAlertLocation}
          childrenMapPanel={<div data-testid="mock-live-map">Live City Map</div>}
        />
      </AppProviders>
    );

    // Click on East Arterial Axis Congestion Hold alert
    const arterialAlert = screen.getByText(/East Arterial Axis Congestion Hold/i);
    await user.click(arterialAlert);

    // Map focus triggered
    expect(onSelectAlertLocation).toHaveBeenCalledWith("zone-ramkund");

    // Drawer renders focused alert zone briefing
    expect(screen.getAllByText(/Ramkund-Panchavati Ghats/i).length).toBeGreaterThan(0);

    // Click Plan Response button inside contextual drawer
    const startPlanningBtn = screen.getAllByRole("button", { name: /Plan response/i })[0];
    await user.click(startPlanningBtn);

    // Drawer transitions to in-drawer planning
    expect(screen.getByText(/Officer Guided Plan/i)).toBeInTheDocument();
    expect(screen.getByText(/Tactical AI initialized for/i)).toBeInTheDocument();

    // Click suggestion chip for cause
    const protestChip = await screen.findByRole("button", { name: /Unannounced Public Protest/i });
    await user.click(protestChip);

    // Dynamic AI follow-up inquiry appears in drawer
    expect(await screen.findByText(/stationary/i, {}, { timeout: 5000 })).toBeInTheDocument();

    // Click movement follow-up chip
    const stationaryChip = await screen.findByRole("button", { name: /Stationary assembly/i }, { timeout: 5000 });
    await user.click(stationaryChip);

    // Synthesized Action Directives generate in drawer
    expect(await screen.findByText(/Synthesized Response Protocol/i, {}, { timeout: 6000 })).toBeInTheDocument();
    expect(screen.getByText(/Authorize & Dispatch Directives/i)).toBeInTheDocument();

    // Click Authorize button
    const authBtn = screen.getByRole("button", { name: /Authorize & Dispatch Directives/i });
    await user.click(authBtn);

    // Dispatched confirmation displayed in drawer
    expect(await screen.findByText(/Directives Authorized & Dispatched/i)).toBeInTheDocument();
    expect(onOpenPlanResponse).toHaveBeenCalled();
  }, 15000);

  it("closes and re-opens contextual drawer to grant uninterrupted map view", async () => {
    const user = userEvent.setup();

    render(
      <AppProviders>
        <OperationsDashboardView
          onOpenMap={vi.fn()}
          childrenMapPanel={<div data-testid="mock-live-map">Live City Map</div>}
        />
      </AppProviders>
    );

    // Drawer is initially visible
    expect(screen.getByLabelText(/Contextual Incident Intelligence/i)).toBeInTheDocument();

    // Close drawer
    const closeBtn = screen.getByLabelText(/Close Incident Drawer/i);
    await user.click(closeBtn);

    // Drawer is dismissed
    expect(screen.queryByLabelText(/Contextual Incident Intelligence/i)).not.toBeInTheDocument();

    // Map still in background
    expect(screen.getByTestId("mock-live-map")).toBeInTheDocument();

    // Re-open via floating badge button
    const openBtn = screen.getByRole("button", { name: /Show Incident Context/i });
    await user.click(openBtn);

    expect(screen.getByLabelText(/Contextual Incident Intelligence/i)).toBeInTheDocument();
  });

  it("adapts layout in Private Organization mode with docked alerts and non-overlapping CCTV cards", async () => {
    const user = userEvent.setup();

    render(
      <AppProviders>
        <OperationsDashboardView
          onOpenMap={vi.fn()}
          childrenMapPanel={<div data-testid="mock-live-map">Live City Map</div>}
        />
      </AppProviders>
    );

    // Switch to Private domain
    const switchBtn = screen.getByRole("button", { name: /Switch Domain/i });
    await user.click(switchBtn);

    // In Private mode, verify adaptive header and facility CCTV matrix
    expect(screen.getByText(/Apollo/i)).toBeInTheDocument();
    expect(screen.getByText(/Active Sector Monitoring/i)).toBeInTheDocument();
    expect(screen.getByText(/Outdoor Map View/i)).toBeInTheDocument();

    // Verify docked alerts panel is rendered
    expect(screen.getByText(/Live Operational Alerts/i)).toBeInTheDocument();

    // Verify facility rooms and CCTV feeds are visible and accessible
    expect(screen.getByText(/Trauma Intake & Emergency Ingress Bay/i)).toBeInTheDocument();
    expect(screen.getByText(/Main Outpatient Waiting Atrium/i)).toBeInTheDocument();

    // Contextual drawer is open in docked mode
    expect(screen.getByLabelText(/Contextual Incident Intelligence/i)).toBeInTheDocument();

    // Close contextual drawer
    const closeBtn = screen.getByLabelText(/Close Incident Drawer/i);
    await user.click(closeBtn);

    // Contextual drawer is dismissed and CCTV surface expands
    expect(screen.queryByLabelText(/Contextual Incident Intelligence/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Contextual Incident Intelligence/i })).toBeInTheDocument();

    // CCTV feeds remain fully visible and accessible
    expect(screen.getByText(/Trauma Intake & Emergency Ingress Bay/i)).toBeInTheDocument();
  });
});

