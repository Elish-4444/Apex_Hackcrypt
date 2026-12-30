import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReviewBeforeSendingModal } from "./review-before-sending-modal";

describe("ReviewBeforeSendingModal", () => {
  it("requires both safety acknowledgements before an order can be confirmed", () => {
    const onOrderSent = vi.fn();

    render(
      <ReviewBeforeSendingModal
        draft={{
          location: "Ramkund Sacred Basin",
          actions: [
            {
              id: "action-1",
              stepNumber: 1,
              instruction: "Open Gate 3 for controlled outflow",
              assignedTeam: "Gate team",
            },
          ],
          recipientTeams: ["Gate team"],
          availableTeams: ["Gate team", "Route team"],
          message: "Open Gate 3 and report when the route is clear.",
          warning: "Confirm the diversion route with the on-site team before sending.",
        }}
        onBack={vi.fn()}
        onClose={vi.fn()}
        onOrderSent={onOrderSent}
      />
    );

    const sendButton = screen.getByRole("button", { name: /Send order/i });
    expect(sendButton).toBeDisabled();

    fireEvent.click(screen.getByLabelText(/I checked the place and route details/i));
    fireEvent.click(screen.getByLabelText(/I understand this will send an order/i));
    expect(sendButton).toBeEnabled();

    fireEvent.click(sendButton);
    fireEvent.click(screen.getByRole("button", { name: /Yes, send order/i }));

    expect(onOrderSent).toHaveBeenCalledWith({
      recipientTeams: ["Gate team"],
      message: "Open Gate 3 and report when the route is clear.",
      checkedPlaceAndRoute: true,
    });
  });
});
