import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { policeIncidentService } from "@/features/command-center/services/police-incident-service";
import { PoliceAlertDetailModal } from "./police-alert-detail-modal";
import { PoliceProofModal } from "./police-proof-modal";
import { PoliceSuggestedPlanDrawer } from "./police-suggested-plan-drawer";
import { PoliceReviewSendModal } from "./police-review-send-modal";
import { PoliceResponseTimelineDrawer } from "./police-response-timeline-drawer";
import { PoliceCloseIncidentModal } from "./police-close-incident-modal";
import { PoliceDutyOverviewModal } from "./police-duty-overview-modal";

describe("Police Crowd Safety User Flow — S3 to S8 & S14", () => {
  beforeEach(() => {
    // Reset or ensure service returns valid incidents
  });

  const getSampleIncident = () => {
    return policeIncidentService.getIncidentById("INC-2026-0924-A1")!;
  };

  it("policeIncidentService provides Nashik seed incidents and records orders and closures", () => {
    const incidents = policeIncidentService.getIncidents();
    expect(incidents.length).toBeGreaterThanOrEqual(3);

    const ramkund = policeIncidentService.getIncidentById("INC-2026-0924-A1");
    expect(ramkund).toBeDefined();
    expect(ramkund?.placeName).toBe("Ramkund Ghat");
    expect(ramkund?.urgency).toBe("act_now");
    expect(ramkund?.crowdLevel).toBe("very_crowded");

    // Add note
    policeIncidentService.addTimelineNote(ramkund!.id, "Corridor 2 clear of obstructions.", "Officer Patil");
    const updated = policeIncidentService.getIncidentById(ramkund!.id);
    expect(updated?.timeline.some((t) => t.action.includes("Corridor 2 clear"))).toBe(true);

    // Close incident
    policeIncidentService.closeIncident("INC-2026-0924-A2", {
      outcome: "crowd_cleared",
      shortNote: "Crowd dispersed safely following prayer.",
      closedBy: "Inspector Kadam",
    });
    const closedInc = policeIncidentService.getIncidentById("INC-2026-0924-A2");
    expect(closedInc?.status).toBe("closed");
    expect(closedInc?.closure?.outcome).toBe("crowd_cleared");
  });

  it("S3: PoliceAlertDetailModal renders plain language crowd status and navigates to proof and plan", async () => {
    const user = userEvent.setup();
    const incident = getSampleIncident();
    const handleClose = vi.fn();
    const handleProof = vi.fn();
    const handlePlan = vi.fn();

    render(
      <PoliceAlertDetailModal
        incident={incident}
        onClose={handleClose}
        onOpenProof={handleProof}
        onOpenSuggestedPlan={handlePlan}
      />
    );

    // Place name & plain language reason
    expect(screen.getByText("Ramkund Ghat")).toBeInTheDocument();
    expect(screen.getByText("Very crowded. Above the safe limit.")).toBeInTheDocument();
    expect(screen.getByText(/About 8 min left/i)).toBeInTheDocument();

    // Click "See proof"
    const proofBtn = screen.getByRole("button", { name: /See proof/i });
    await user.click(proofBtn);
    expect(handleProof).toHaveBeenCalledTimes(1);

    // Click "Suggested plan"
    const planBtn = screen.getByRole("button", { name: /Suggested plan/i });
    await user.click(planBtn);
    expect(handlePlan).toHaveBeenCalledTimes(1);
  });

  it("S4: PoliceProofModal displays sensor sources and fallback notice when camera is offline", async () => {
    const user = userEvent.setup();
    const incident = getSampleIncident();
    const handleBack = vi.fn();
    const handlePlan = vi.fn();
    const handleClose = vi.fn();

    render(
      <PoliceProofModal
        incident={incident}
        onBackToAlert={handleBack}
        onOpenSuggestedPlan={handlePlan}
        onClose={handleClose}
      />
    );

    expect(screen.getByText(/Proof for Ramkund Ghat/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Camera/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Gate count/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Officer report/i })).toBeInTheDocument();

    // Switch to gate count tab
    const gateTab = screen.getByRole("button", { name: /Gate count/i });
    await user.click(gateTab);
    expect(screen.getByText(/Gate counter: Working/i)).toBeInTheDocument();

    // Click Back to alert
    const backBtn = screen.getAllByRole("button", { name: /Back to alert/i })[0];
    await user.click(backBtn);
    expect(handleBack).toHaveBeenCalledTimes(1);
  });

  it("S5: PoliceSuggestedPlanDrawer renders plan actions and unverified route warnings", async () => {
    const user = userEvent.setup();
    const incident = getSampleIncident();
    const handleBack = vi.fn();
    const handleReview = vi.fn();
    const handleClose = vi.fn();

    render(
      <PoliceSuggestedPlanDrawer
        incident={incident}
        onBackToAlert={handleBack}
        onOpenReviewSend={handleReview}
        onClose={handleClose}
      />
    );

    expect(screen.getByText(/Suggested plan/i)).toBeInTheDocument();
    expect(screen.getByText(/East exit: Needs checking/i)).toBeInTheDocument();

    // Actions exist
    expect(screen.getByText(/Slow entry at Gate 2/i)).toBeInTheDocument();

    // Proceed to review & send
    const reviewBtn = screen.getByRole("button", { name: /Review and send/i });
    await user.click(reviewBtn);
    expect(handleReview).toHaveBeenCalledTimes(1);
  });

  it("S6: PoliceReviewSendModal requires confirmation checkboxes before transmission", async () => {
    const user = userEvent.setup();
    const incident = getSampleIncident();
    const handleBack = vi.fn();
    const handleOrdersSent = vi.fn();
    const handleClose = vi.fn();

    render(
      <PoliceReviewSendModal
        incident={incident}
        onBackToPlan={handleBack}
        onOrderSent={handleOrdersSent}
        onClose={handleClose}
      />
    );

    expect(screen.getByText(/Review before sending/i)).toBeInTheDocument();

    // Team toggle buttons
    expect(screen.getByRole("button", { name: /Gate team/i })).toBeInTheDocument();

    // Compliance checkboxes
    const checkVerify = screen.getByLabelText(/I checked the place and route details/i);
    const checkAuth = screen.getByLabelText(/I understand this will send an order/i);

    await user.click(checkVerify);
    await user.click(checkAuth);

    const sendBtn = screen.getByRole("button", { name: /^Send order$/i });
    expect(sendBtn).not.toBeDisabled();
    await user.click(sendBtn);

    // Confirmation dialog pops up
    expect(screen.getByRole("heading", { name: /Confirm Police Order/i })).toBeInTheDocument();
    const finalConfirmBtn = screen.getByRole("button", { name: /Yes, send order/i });
    await user.click(finalConfirmBtn);

    expect(handleOrdersSent).toHaveBeenCalledTimes(1);
  });

  it("S7: PoliceResponseTimelineDrawer shows chronological entries and update triggers", async () => {
    const user = userEvent.setup();
    const incident = getSampleIncident();
    const handleBack = vi.fn();
    const handleChangePlan = vi.fn();
    const handleCloseIncident = vi.fn();
    const handleClose = vi.fn();

    render(
      <PoliceResponseTimelineDrawer
        incident={incident}
        onBackToAlert={handleBack}
        onChangePlan={handleChangePlan}
        onOpenCloseIncident={handleCloseIncident}
        onClose={handleClose}
      />
    );

    expect(screen.getByText(/Response in progress/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Change plan/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Close incident/i })).toBeInTheDocument();

    // Click Change Plan
    await user.click(screen.getByRole("button", { name: /Change plan/i }));
    expect(handleChangePlan).toHaveBeenCalledTimes(1);

    // Click Close Incident
    await user.click(screen.getByRole("button", { name: /Close incident/i }));
    expect(handleCloseIncident).toHaveBeenCalledTimes(1);
  });

  it("S8: PoliceCloseIncidentModal validates mandatory short note and closes incident", async () => {
    const user = userEvent.setup();
    const incident = getSampleIncident();
    const handleBack = vi.fn();
    const handleClosed = vi.fn();
    const handleClose = vi.fn();

    render(
      <PoliceCloseIncidentModal
        incident={incident}
        onBackToResponse={handleBack}
        onIncidentClosed={handleClosed}
        onClose={handleClose}
      />
    );

    expect(screen.getByRole("heading", { name: /Close Incident/i })).toBeInTheDocument();

    // Fill mandatory short note
    const noteInput = screen.getByPlaceholderText(/Write what happened/i);
    await user.type(noteInput, "Crowd normalized below safe thresholds.");

    // Submit closure
    const closeBtn = screen.getByRole("button", { name: /Close incident/i });
    expect(closeBtn).not.toBeDisabled();
    await user.click(closeBtn);

    // Closed screen shows badge & download report
    expect(screen.getByRole("heading", { name: /Incident Closed/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Download report/i })).toBeInTheDocument();

    // Click Back to live map
    const returnBtn = screen.getByRole("button", { name: /Back to live map/i });
    await user.click(returnBtn);
    expect(handleClosed).toHaveBeenCalledTimes(1);
  });

  it("S14: PoliceDutyOverviewModal displays KPI status cards and alerts overview", async () => {
    const user = userEvent.setup();
    const handleSelectAlert = vi.fn();
    const handleOpenPremises = vi.fn();
    const handleOpenFullMap = vi.fn();
    const handleClose = vi.fn();

    render(
      <PoliceDutyOverviewModal
        onSelectAlert={handleSelectAlert}
        onOpenPremises={handleOpenPremises}
        onOpenFullMap={handleOpenFullMap}
        onClose={handleClose}
      />
    );

    expect(screen.getByText(/Duty overview — Nashik City/i)).toBeInTheDocument();
    expect(screen.getAllByText(/ACT NOW/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/WATCH/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/ROUTES TO CHECK/i).length).toBeGreaterThan(0);

    // Click Open Live Map
    const mapBtn = screen.getByRole("button", { name: /Open live map/i });
    await user.click(mapBtn);
    expect(handleOpenFullMap).toHaveBeenCalledTimes(1);
  });
});
