import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppProviders } from "@/lib/providers/app-providers";
import { CommandCenterScreen } from "./command-center-screen";
import { vantageMockSnapshot } from "@/mock/vantage.mock";
import { VoiceAgentService } from "@/features/voice-command/services/voice-agent-service";
import { describe, expect, it, vi } from "vitest";

const mockUseCommandCenter = vi.fn();

vi.mock("@/features/command-center/hooks/use-command-center", () => ({
  useCommandCenter: () => mockUseCommandCenter(),
}));

describe("CommandCenterScreen — Operations Console", () => {
  it("renders the Operations Dashboard by default with alerts, KPIs, and embedded map surface", () => {
    mockUseCommandCenter.mockReturnValue({
      status: "ready",
      snapshot: vantageMockSnapshot,
    });

    render(
      <AppProviders>
        <CommandCenterScreen />
      </AppProviders>,
    );

    // Default state: nav is collapsed, Show Nav button is visible
    expect(screen.getByRole("button", { name: /show navigation/i })).toBeInTheDocument();

    // Operations Dashboard is default view (Combined Map, Alerts, and Actions)
    expect(screen.getByRole("main", { name: /operations dashboard/i })).toBeInTheDocument();
    expect(screen.getByTestId("dispatch-workspace")).toBeInTheDocument();

    // Operations KPIs and Alerts
    expect(screen.getByText(/Live Operational Alerts/i)).toBeInTheDocument();
    expect(screen.getByText(/CRITICAL ALERTS/i)).toBeInTheDocument();
    expect(screen.getByText(/Immediate Actions/i)).toBeInTheDocument();
  });

  it("displays accessible synthetic scenario label when in mock mode", () => {
    mockUseCommandCenter.mockReturnValue({
      status: "ready",
      snapshot: vantageMockSnapshot,
    });

    render(
      <AppProviders>
        <CommandCenterScreen />
      </AppProviders>,
    );

    expect(screen.getByRole("status", { name: /synthetic scenario active/i })).toBeInTheDocument();
    expect(screen.getByText(/synthetic scenario/i)).toBeInTheDocument();
  });

  it("renders live failure state when live data is unavailable", () => {
    mockUseCommandCenter.mockReturnValue({
      status: "unconfigured",
      message: "Live data unavailable: upstream connection refused",
    });

    render(
      <AppProviders>
        <CommandCenterScreen />
      </AppProviders>,
    );

    expect(screen.getByRole("heading", { name: /live service connection required/i })).toBeInTheDocument();
    expect(screen.getByText(/Live data unavailable: upstream connection refused/i)).toBeInTheDocument();
    expect(screen.queryByRole("main", { name: /operations dashboard/i })).not.toBeInTheDocument();
  });

  it("opens and closes the operational navigation sidebar and switches domains", async () => {
    mockUseCommandCenter.mockReturnValue({
      status: "ready",
      snapshot: vantageMockSnapshot,
    });

    const user = userEvent.setup();

    render(
      <AppProviders>
        <CommandCenterScreen />
      </AppProviders>,
    );

    // Open sidebar
    const showNavBtn = screen.getByRole("button", { name: /show navigation/i });
    await user.click(showNavBtn);

    // Sidebar navigation items are visible with Government routes (Premises and Assets hidden for police/civic)
    expect(screen.getByRole("complementary", { name: /operational navigation/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /dashboard/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /reports/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /history/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /alerts/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /settings/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /premises/i })).toBeInTheDocument();

    // Switch to Private Venue domain: Premises is now visible, History is hidden
    const switchDomainBtn = screen.getByRole("button", { name: /^switch$/i });
    await user.click(switchDomainBtn);
    expect(screen.getByRole("button", { name: /premises/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /history/i })).not.toBeInTheDocument();

    // Switch back to Government Command
    await user.click(screen.getByRole("button", { name: /^switch$/i }));
    expect(screen.getByRole("button", { name: /history/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /premises/i })).toBeInTheDocument();

    // Hide Nav button is available
    const hideNavBtn = screen.getByRole("button", { name: /hide navigation/i });
    expect(hideNavBtn).toBeInTheDocument();

    // Close sidebar
    await user.click(hideNavBtn);

    // Sidebar items are removed from view, Show Nav button returns
    expect(screen.queryByRole("complementary", { name: /operational navigation/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /show navigation/i })).toBeInTheDocument();
  });

  it("switches to Incidents, Alerts, Settings, and Premises consoles from navigation", async () => {
    mockUseCommandCenter.mockReturnValue({
      status: "ready",
      snapshot: vantageMockSnapshot,
    });

    const user = userEvent.setup();

    render(
      <AppProviders>
        <CommandCenterScreen />
      </AppProviders>,
    );

    // Open sidebar
    await user.click(screen.getByRole("button", { name: /show navigation/i }));

    // Switch to Incidents
    await user.click(screen.getByRole("button", { name: /incidents/i }));
    await waitFor(() => {
      expect(screen.getByRole("main", { name: /incident and tactical directive execution/i })).toBeInTheDocument();
    });

    // Switch to Alerts
    await user.click(screen.getByRole("button", { name: /alerts/i }));
    await waitFor(() => {
      expect(screen.getByRole("main", { name: /unified early warning alerts/i })).toBeInTheDocument();
      expect(screen.getByText(/Unified Alert & Early Warning Center/i)).toBeInTheDocument();
    });

    // Switch to Settings
    await user.click(screen.getByRole("button", { name: /settings/i }));
    await waitFor(() => {
      expect(screen.getByRole("main", { name: /organization administration and governance/i })).toBeInTheDocument();
      expect(screen.getByText(/Organization Administration & Security Governance/i)).toBeInTheDocument();
    });

    // Switch to History (Decoupled Operational Replay)
    await user.click(screen.getByRole("button", { name: /history/i }));
    await waitFor(() => {
      expect(screen.getByRole("main", { name: /operational incident replay and learning/i })).toBeInTheDocument();
      expect(screen.getByText(/Past Incidents & Exercises/i)).toBeInTheDocument();
    });

    // Switch to Reports (Decoupled Compliance Audit)
    await user.click(screen.getByRole("button", { name: /reports/i }));
    await waitFor(() => {
      expect(screen.getByRole("main", { name: /audit and compliance reports/i })).toBeInTheDocument();
    });

    // Switch to Resources
    await user.click(screen.getByRole("button", { name: /resources/i }));
    await waitFor(() => {
      expect(screen.getByRole("main", { name: /workforce, fleet and resource dispatch/i })).toBeInTheDocument();
      expect(screen.getByText(/Workforce, Fleet & Resource Deployment Hub/i)).toBeInTheDocument();
    });
  });

  it("executes voice command through Jarvis HUD to mutate UI state and navigate consoles", async () => {
    mockUseCommandCenter.mockReturnValue({
      status: "ready",
      snapshot: vantageMockSnapshot,
    });

    vi.spyOn(VoiceAgentService, "processCommand").mockResolvedValue({
      status: "available",
      spokenResponse: "Switching to resources and workforce dispatch, Commander.",
      tacticalSummary: "Resources Console",
      actions: [
        { type: "NAVIGATE_TAB", payload: { tab: "resources" }, label: "Switch to Resources" },
      ],
      confidence: 0.95,
    });

    const user = userEvent.setup();
    render(
      <AppProviders>
        <CommandCenterScreen />
      </AppProviders>
    );

    // Default view is Operations Dashboard
    expect(screen.getByRole("main", { name: /operations dashboard/i })).toBeInTheDocument();

    // Issue Jarvis voice command via HUD input
    const voiceInput = screen.getByPlaceholderText(/type a tactical voice command/i);
    await user.type(voiceInput, "Jarvis, switch to resources and workforce dispatch");
    await user.click(screen.getByRole("button", { name: /execute/i }));

    // Verify UI mutated directly to Workforce & Resources Dispatch console
    await waitFor(() => {
      expect(screen.getByRole("main", { name: /workforce, fleet and resource dispatch/i })).toBeInTheDocument();
      expect(screen.getByText(/Workforce, Fleet & Resource Deployment Hub/i)).toBeInTheDocument();
    }, { timeout: 15000 });
  }, 25000);
});
