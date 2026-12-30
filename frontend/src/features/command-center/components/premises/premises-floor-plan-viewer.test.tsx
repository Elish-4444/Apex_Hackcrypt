import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PremisesFloorPlanViewer } from "./premises-floor-plan-viewer";

describe("PremisesFloorPlanViewer — Closed Facility Multi-Floor CAD Console", () => {
  it("renders premises facility, active floors, indoor zones, and live camera feed", () => {
    const handlePlanAi = vi.fn();
    render(<PremisesFloorPlanViewer onPlanAiResponse={handlePlanAi} />);

    // Premises Title & Environment Badge
    expect(screen.getByText(/Closed Facility Environment/i)).toBeInTheDocument();
    expect(screen.getByText(/Apollo Super Specialty Campus Nashik/i)).toBeInTheDocument();

    // Floors rendered
    expect(screen.getAllByText(/Ground Floor — Triage & Ambulance Bay/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Level 1 — Critical Care Units/i)).toBeInTheDocument();

    // Zones rendered
    expect(screen.getAllByText(/Ambulance Arrival Deck/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Primary Triage Waiting Lobby/i).length).toBeGreaterThan(0);

    // CCTV panel
    expect(screen.getByText(/Live CCTV Feed/i)).toBeInTheDocument();
  });

  it("triggers AI Response planning with indoor telemetry context", async () => {
    const user = userEvent.setup();
    const handlePlanAi = vi.fn();
    render(<PremisesFloorPlanViewer onPlanAiResponse={handlePlanAi} />);

    const planBtn = screen.getByRole("button", { name: /Plan AI Response For Zone/i });
    await user.click(planBtn);

    expect(handlePlanAi).toHaveBeenCalledTimes(1);
    expect(handlePlanAi).toHaveBeenCalledWith(
      expect.stringContaining("Trauma & Emergency Care Center"),
      expect.stringContaining("Indoor density")
    );
  });

  it("handles zones where sensorIds is omitted without throwing unhandled TypeError", async () => {
    const incompleteZone = {
      id: "zone-no-sensors",
      name: "Triage Overflow Corridors",
      capacityMax: 40,
      currentDensity: 1.8,
      status: "nominal" as const,
      cameraIds: ["cam-99"],
      // sensorIds is intentionally omitted to verify robust boundary handling
    };

    const mockPremisesOmittedSensors = [
      {
        id: "site-incomplete",
        name: "Mock Incomplete Facility",
        organizationId: "org-test",
        category: "indoor_facility" as const,
        locationCoordinates: [73.78, 19.99] as [number, number],
        address: "Test Campus Nashik",
        buildings: [
          {
            id: "bld-test",
            name: "Annex B",
            siteId: "site-incomplete",
            address: "Test Campus Nashik",
            floors: [
              {
                floorId: "fl-test-01",
                floorNumber: 1,
                label: "Level 1 Annex",
                zones: [incompleteZone],
                evacuationRoutes: [],
              },
            ],
          },
        ],
        openZones: [],
      },
    ];

    const { vantageApiClient } = await import("@/services/api-client");
    vi.spyOn(vantageApiClient.premises, "getAll").mockResolvedValueOnce(
      mockPremisesOmittedSensors as any
    );

    render(<PremisesFloorPlanViewer onPlanAiResponse={vi.fn()} />);

    const zones = await screen.findAllByText("Triage Overflow Corridors");
    expect(zones.length).toBeGreaterThan(0);
    expect(screen.getByText(/online/i)).toBeInTheDocument();
  });
});
