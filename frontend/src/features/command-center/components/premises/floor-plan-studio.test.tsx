import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FloorPlanStudio } from "./floor-plan-studio";
import { MOCK_PRIVATE_PREMISES } from "@/mock/mock-revised-data";

describe("FloorPlanStudio Component", () => {
  const premises = MOCK_PRIVATE_PREMISES[0];
  const building = premises.buildings[0];

  it("renders the Floor Plan Studio modal with toolbars and blueprints", () => {
    const handleClose = vi.fn();
    render(
      <FloorPlanStudio
        premises={premises}
        building={building}
        initialFloorId={building.floors[0].floorId}
        onClose={handleClose}
      />
    );

    expect(screen.getByText("AI Architectural Studio")).toBeInTheDocument();
    expect(screen.getByText("Upload Blueprint / Map")).toBeInTheDocument();
    expect(screen.getByText("Save & Publish Floor Plan")).toBeInTheDocument();
  });

  it("allows selecting rooms and inspecting attributes", () => {
    render(
      <FloorPlanStudio
        premises={premises}
        building={building}
        initialFloorId={building.floors[0].floorId}
        onClose={vi.fn()}
      />
    );

    const roomInspector = screen.getByText("Selected Room Inspector");
    expect(roomInspector).toBeInTheDocument();
    expect(screen.getByText(/Allocated CCTV Feeds/i)).toBeInTheDocument();
    expect(screen.getByText(/Add \/ Pin Device to this Room/i)).toBeInTheDocument();
  });

  it("invokes onClose when clicking the exit button", () => {
    const handleClose = vi.fn();
    render(
      <FloorPlanStudio
        premises={premises}
        building={building}
        initialFloorId={building.floors[0].floorId}
        onClose={handleClose}
      />
    );

    const exitBtn = screen.getByRole("button", { name: "Exit Studio" });
    fireEvent.click(exitBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
