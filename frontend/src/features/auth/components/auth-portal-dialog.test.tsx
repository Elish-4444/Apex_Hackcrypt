import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AuthPortalDialog } from "./auth-portal-dialog";
import { AppProviders } from "@/lib/providers/app-providers";

describe("AuthPortalDialog", () => {
  it("renders Government and Private Organization tabs and permits domain switching", async () => {
    const onClose = vi.fn();

    render(
      <AppProviders>
        <AuthPortalDialog isOpen={true} onClose={onClose} />
      </AppProviders>
    );

    // Initial render displays Government Authority tab by default
    expect(screen.getByText(/VANTAGE IDENTITY & ACCESS GATEWAY/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Government Authority/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Private Organization/i })).toBeInTheDocument();

    // Check Government fields
    expect(screen.getByText(/Officer Badge ID or Official .gov.in Email/i)).toBeInTheDocument();
    expect(screen.getByText(/Nashik City Police Command & Control/i)).toBeInTheDocument();

    // Switch to Private Organization
    const pvtTab = screen.getByRole("button", { name: /Private Organization/i });
    fireEvent.click(pvtTab);

    // Check Private Org fields
    expect(screen.getByText(/Organization Reg. Number/i)).toBeInTheDocument();
    expect(screen.getByText(/Hospital \/ Emergency Healthcare Network/i)).toBeInTheDocument();

    // Switch to Register Mode
    const registerToggle = screen.getByRole("button", { name: /^Register$/i });
    fireEvent.click(registerToggle);

    expect(screen.getByText(/Enlist Organization into Vantage Data Fabric/i)).toBeInTheDocument();
  });
});
