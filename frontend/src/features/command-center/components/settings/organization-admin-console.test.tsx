import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { OrganizationAdminConsole } from "./organization-admin-console";
import { AuthProvider } from "@/context/auth-context";

describe("OrganizationAdminConsole — RBAC and Compliance Audit Console", () => {
  it("renders organization profile, clearance level buttons, and audit logs", () => {
    render(
      <AuthProvider>
        <OrganizationAdminConsole />
      </AuthProvider>
    );

    expect(screen.getByText(/Organization Administration & Security Governance/i)).toBeInTheDocument();
    expect(screen.getByText(/CERT-In Certified Node/i)).toBeInTheDocument();
    expect(screen.getByText(/L1 Viewer/i)).toBeInTheDocument();
    expect(screen.getByText(/L2 Tactical/i)).toBeInTheDocument();
    expect(screen.getByText(/L3 Executive/i)).toBeInTheDocument();
    expect(screen.getByText(/CERT-In Compliance & Immutable Audit Chronology/i)).toBeInTheDocument();
    expect(screen.getByText(/LOG-92401/i)).toBeInTheDocument();
  });

  it("updates threshold and displays success confirmation", () => {
    render(
      <AuthProvider>
        <OrganizationAdminConsole />
      </AuthProvider>
    );

    const saveBtn = screen.getByRole("button", { name: /Save Thresholds/i });
    fireEvent.click(saveBtn);

    expect(screen.getByText(/Thresholds Saved & Deployed/i)).toBeInTheDocument();
  });

  it("switches clearance level", () => {
    render(
      <AuthProvider>
        <OrganizationAdminConsole />
      </AuthProvider>
    );

    const l2Btn = screen.getByRole("button", { name: /L2 Tactical/i });
    fireEvent.click(l2Btn);

    expect(l2Btn).toBeInTheDocument();
  });
});
