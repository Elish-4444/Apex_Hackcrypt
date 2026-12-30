import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VoiceCommandProvider } from "../context/voice-command-context";
import { TacticalVoiceHud } from "./tactical-voice-hud";
import { VoiceAgentService } from "../services/voice-agent-service";
import { describe, expect, it, vi } from "vitest";

describe("TacticalVoiceHud — Jarvis Voice HUD Interface", () => {
  it("renders the floating HUD with tactical status, Ctrl+J shortcut indicator, and quick chips", () => {
    render(
      <VoiceCommandProvider>
        <TacticalVoiceHud />
      </VoiceCommandProvider>
    );

    expect(screen.getByText(/Vantage Jarvis Tactical Voice HUD/i)).toBeInTheDocument();
    expect(screen.getByText(/Ctrl \+ J/i)).toBeInTheDocument();
    expect(screen.getByText(/Focus Ramkund Sacred Basin/i)).toBeInTheDocument();
    expect(screen.getByText(/Show medical and police units/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/type a tactical voice command/i)).toBeInTheDocument();
  });

  it("submits command via text input and displays executed tactical action feedback", async () => {
    vi.spyOn(VoiceAgentService, "processCommand").mockResolvedValue({
      status: "available",
      spokenResponse: "Focusing Ramkund Sacred Basin now, Commander.",
      tacticalSummary: "Focusing Ramkund Sacred Basin",
      actions: [
        { type: "SELECT_ZONE", payload: { zoneId: "zone-ramkund" }, label: "Focus Ramkund Sacred Basin" },
      ],
      confidence: 0.95,
    });

    const user = userEvent.setup();
    render(
      <VoiceCommandProvider>
        <TacticalVoiceHud />
      </VoiceCommandProvider>
    );

    const input = screen.getByPlaceholderText(/type a tactical voice command/i);
    const submitBtn = screen.getByRole("button", { name: /execute/i });

    await user.type(input, "Jarvis, focus on Ramkund Sacred Basin");
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByTestId("executed-actions-pill")).toBeInTheDocument();
      expect(screen.getByTestId("executed-actions-pill")).toHaveTextContent(/Ramkund/i);
    }, { timeout: 10000 });
  }, 15000);

  it("clicking a quick suggestion chip executes the command", async () => {
    vi.spyOn(VoiceAgentService, "processCommand").mockResolvedValue({
      status: "available",
      spokenResponse: "Simulating +30 min surge horizon, Commander.",
      tacticalSummary: "Simulating +30 min surge",
      actions: [
        { type: "SET_HORIZON", payload: { minutes: 30 }, label: "+30 min Surge Simulation" },
      ],
      confidence: 0.95,
    });

    const user = userEvent.setup();
    render(
      <VoiceCommandProvider>
        <TacticalVoiceHud />
      </VoiceCommandProvider>
    );

    const chip = screen.getByRole("button", { name: /Simulate \+30 min surge/i });
    await user.click(chip);

    await waitFor(() => {
      expect(screen.getByTestId("executed-actions-pill")).toBeInTheDocument();
      expect(screen.getByTestId("executed-actions-pill")).toHaveTextContent(/30/i);
    }, { timeout: 10000 });
  }, 15000);

  it("toggles audio mute status when mute button is clicked", async () => {
    const user = userEvent.setup();
    render(
      <VoiceCommandProvider>
        <TacticalVoiceHud />
      </VoiceCommandProvider>
    );

    const muteBtn = screen.getByTitle(/Mute Jarvis Voice/i);
    await user.click(muteBtn);

    expect(screen.getByTitle(/Unmute Jarvis Voice/i)).toBeInTheDocument();
  });
});
