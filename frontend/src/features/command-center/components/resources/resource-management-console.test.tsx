import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ResourceManagementConsole } from "./resource-management-console";
import { AppProviders } from "@/lib/providers/app-providers";

describe("ResourceManagementConsole — Workforce & Emergency Resource Dispatch", () => {
  it("renders workforce metrics, sector allocation overview, and resource unit rows", () => {
    render(
      <AppProviders>
        <ResourceManagementConsole />
      </AppProviders>
    );

    // Title & Subtitle
    expect(screen.getByText(/Workforce, Fleet & Resource Deployment Hub/i)).toBeInTheDocument();

    // Summary Metric Cards
    expect(screen.getByText(/Total Deployed Strength/i)).toBeInTheDocument();
    expect(screen.getByText(/Active on Frontline/i)).toBeInTheDocument();
    expect(screen.getByText(/Staged in Reserve/i)).toBeInTheDocument();
    expect(screen.getByText(/En Route \/ Transit/i)).toBeInTheDocument();

    // Sector Allocation Overview
    expect(screen.getByText(/Sector Workforce Allocation & Density Match/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Ramkund Sacred Basin/i).length).toBeGreaterThan(0);

    // Table Content
    expect(screen.getAllByText(/QRT-Alpha-01/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Inspector S. Patil/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Apollo-ALS-Echo-1/i).length).toBeGreaterThan(0);
  });

  it("filters resource units by agency type and text search", async () => {
    const user = userEvent.setup();

    render(
      <AppProviders>
        <ResourceManagementConsole />
      </AppProviders>
    );

    // Click Medical / ALS type filter
    const medicalBtn = screen.getByRole("button", { name: /Medical \/ ALS/i });
    await user.click(medicalBtn);

    // Medical units visible in table, police hidden from table
    expect(screen.getAllByText(/Apollo-ALS-Echo-1/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Inspector S. Patil/i)).not.toBeInTheDocument();

    // Search input
    const searchInput = screen.getByPlaceholderText(/Search unit, officer, equipment/i);
    await user.type(searchInput, "Saxena");

    expect(screen.getByText(/Dr. K. Saxena/i)).toBeInTheDocument();
  });

  it("reassigns a unit to a different zone and triggers radio ping check", async () => {
    const user = userEvent.setup();
    const onDeployToIncident = vi.fn();

    render(
      <AppProviders>
        <ResourceManagementConsole onDeployToIncident={onDeployToIncident} />
      </AppProviders>
    );

    // Reassign QRT-Alpha-01 to Nashik Road Railway
    const reassignSelect = screen.getByLabelText(/Reassign QRT-Alpha-01/i);
    fireEvent.change(reassignSelect, { target: { value: "zone-rail" } });

    // Deployment callback called
    expect(onDeployToIncident).toHaveBeenCalledWith("RES-POL-01", "zone-rail");

    // Notification toast displays
    expect(screen.getByText(/Dispatched RES-POL-01 to Nashik Road Railway/i)).toBeInTheDocument();

    // Trigger radio ping
    const pingButtons = screen.getAllByRole("button", { name: /Radio Ping/i });
    await user.click(pingButtons[0]);

    // Toast message for radio ping
    await waitFor(() => {
      expect(screen.getByText(/Radio check successful/i)).toBeInTheDocument();
    });
  });
});
