import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AssetManagementConsole } from "./asset-management-console";

describe("AssetManagementConsole — CCTV Hardware & CAD Ingestion", () => {
  it("renders active cameras, sensor count, and stream cards", () => {
    render(<AssetManagementConsole />);

    // Header & KPIs
    expect(screen.getByText(/Asset & Sensor Registry/i)).toBeInTheDocument();
    expect(screen.getByText(/ACTIVE CCTV NODES/i)).toBeInTheDocument();
    expect(screen.getByText(/TELEMETRY SENSORS/i)).toBeInTheDocument();

    // Stream grid
    expect(screen.getByText(/Ambulance Deck North PTZ/i)).toBeInTheDocument();
    expect(screen.getByText(/Triage Waiting Room Panoramic 360/i)).toBeInTheDocument();
  });

  it("registers a new camera node and updates stream list", async () => {
    const user = userEvent.setup();
    render(<AssetManagementConsole />);

    const openRegisterBtn = screen.getByRole("button", { name: /Register New Camera Node/i });
    await user.click(openRegisterBtn);

    const labelInput = screen.getByPlaceholderText(/South Emergency Ingress Wide Angle/i);
    await user.type(labelInput, "East Wing Trauma Bay 4");

    const submitBtn = screen.getByRole("button", { name: /Complete Node Binding/i });
    await user.click(submitBtn);

    expect(await screen.findByText(/Successfully registered CCTV node: East Wing Trauma Bay 4/i, {}, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByText("East Wing Trauma Bay 4")).toBeInTheDocument();
  }, 15000);

  it("switches to Sensors and CAD tabs", async () => {
    const user = userEvent.setup();
    render(<AssetManagementConsole />);

    // Click Sensors
    const sensorsTab = screen.getByRole("button", { name: /Sensors & Turnstiles/i });
    await user.click(sensorsTab);
    expect(screen.getByText(/Bi-directional Optical Turnstiles A1-A4/i)).toBeInTheDocument();

    // Click CAD
    const cadTab = screen.getByRole("button", { name: /CAD Floor Ingestion/i });
    await user.click(cadTab);
    expect(screen.getByText(/Upload CAD Blueprint or Building Floor Plan/i)).toBeInTheDocument();
  });
});
