import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApprovalBadge, KpiCard, ProvenanceTag, SeverityBadge } from "./ui-helpers";

describe("PS-03 traffic UI helpers", () => {
  it("renders severity badges with geometric motifs", () => {
    render(<SeverityBadge severity="critical" />);
    expect(screen.getByText("□")).toBeInTheDocument();
    expect(screen.getByText("Critical")).toBeInTheDocument();
  });

  it("renders approval status and explicit simulated provenance", () => {
    render(
      <>
        <ApprovalBadge status="pending_approval" />
        <ProvenanceTag kind="simulated" />
      </>
    );
    expect(screen.getByText("Pending Approval")).toBeInTheDocument();
    expect(screen.getByText("Simulated")).toBeInTheDocument();
  });

  it("renders KPI card values and metadata", () => {
    render(<KpiCard label="Network Congestion" value="79%" sub="Avg speed 21.4 km/h" motif="△" />);
    expect(screen.getByText("Network Congestion")).toBeInTheDocument();
    expect(screen.getByText("79%")).toBeInTheDocument();
    expect(screen.getByText("Avg speed 21.4 km/h")).toBeInTheDocument();
  });
});
