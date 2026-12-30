"use client";

import type { PoliceIncident } from "@/contracts/police-incident-flow.types";
import { policeIncidentService } from "@/features/command-center/services/police-incident-service";
import {
  ReviewBeforeSendingModal,
  type ReviewOrderDraft,
} from "./review-before-sending-modal";

interface PoliceReviewSendModalProps {
  incident: PoliceIncident;
  onBackToPlan: () => void;
  onOrderSent: () => void;
  onClose: () => void;
}

function createPoliceOrderDraft(incident: PoliceIncident): ReviewOrderDraft {
  const recipientTeams = Array.from(
    new Set(incident.plan.actions.map((action) => action.assignedTeam))
  );

  return {
    location: incident.placeName,
    actions: incident.plan.actions.map((action) => ({
      id: action.id,
      stepNumber: action.stepNumber,
      instruction: action.instruction,
      assignedTeam: action.assignedTeam,
    })),
    recipientTeams,
    availableTeams: Array.from(
      new Set([...recipientTeams, "On-site team", "Traffic police"])
    ),
    message: `${incident.plan.actions
      .map((action) => action.instruction)
      .join(". ")}. Report back when complete.`,
    warning: incident.plan.actions.some(
      (action) => action.routeStatus === "needs_checking"
    )
      ? "A route still needs an on-site check. Do not describe it as safe until the field team confirms it."
      : undefined,
    confirmationTitle: "Confirm Police Order",
  };
}

export function PoliceReviewSendModal({
  incident,
  onBackToPlan,
  onOrderSent,
  onClose,
}: PoliceReviewSendModalProps) {
  return (
    <ReviewBeforeSendingModal
      draft={createPoliceOrderDraft(incident)}
      onBack={onBackToPlan}
      onClose={onClose}
      onOrderSent={({ recipientTeams, message, checkedPlaceAndRoute }) => {
        policeIncidentService.sendOrder(incident.id, {
          recipientTeams,
          message,
          sentBy: "Duty Officer Rajesh Mane",
          checkedPlaceAndRoute,
        });
        onOrderSent();
      }}
    />
  );
}
