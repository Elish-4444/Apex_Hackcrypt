"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Shield,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { MOCK_GOV_USER, MOCK_PRIVATE_USER } from "@/mock/mock-auth-users";
import type {
  GovernmentDepartment,
  GovernmentLoginCredentials,
  GovernmentRegisterPayload,
  PrivateOrganizationType,
  PrivateOrgLoginCredentials,
  PrivateOrgRegisterPayload,
  UserDomain,
} from "@/contracts/auth.types";

type AuthMode = "login" | "register";

interface AuthPortalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after any successful authentication, before onClose fires. */
  onSuccess?: () => void;
}

export function AuthPortalDialog({ isOpen, onClose, onSuccess }: AuthPortalDialogProps) {
  const {
    user,
    isAuthenticated,
    activeDomain,
    loginGovernment,
    loginPrivateOrg,
    registerGovernment,
    registerPrivateOrg,
    logout,
  } = useAuth();

  const [selectedDomain, setSelectedDomain] = useState<UserDomain>(activeDomain);
  const [mode, setMode] = useState<AuthMode>("login");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Government Login Form State
  const [govLoginState, setGovLoginState] = useState<GovernmentLoginCredentials>({
    badgeOrEmail: "MH-NP-49102",
    servicePin: "123456",
    department: "police_command",
    twoFactorOtp: "882194",
  });

  // Private Org Login Form State
  const [pvtLoginState, setPvtLoginState] = useState<PrivateOrgLoginCredentials>({
    orgRegOrEmail: "GSTIN27AABCA1234F1Z5",
    accessKey: "secretkey123",
    orgType: "hospital_network",
  });

  // Government Register Form State
  const [govRegisterState, setGovRegisterState] = useState<GovernmentRegisterPayload>({
    fullName: "",
    email: "",
    officialBadgeId: "",
    department: "police_command",
    designation: "",
    jurisdictionZone: "Zone 1 — Panchavati & Sacred Ghats",
    cadreServiceNumber: "",
    password: "",
  });

  // Private Org Register Form State
  const [pvtRegisterState, setPvtRegisterState] = useState<PrivateOrgRegisterPayload>({
    fullName: "",
    email: "",
    organizationName: "",
    orgRegistrationNumber: "",
    organizationType: "hospital_network",
    facilityLocation: "",
    totalCapacityUnits: 100,
    contactPersonDesignation: "",
    password: "",
  });

  if (!isOpen) return null;

  const handleGovLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await loginGovernment(govLoginState);
      setSuccessMessage("Authenticated as Government Authority with Tactical Clearance.");
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else {
          onClose();
        }
      }, 700);
    } catch {
      setErrorMessage("Authentication failed. Please check your credentials.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePvtLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await loginPrivateOrg(pvtLoginState);
      setSuccessMessage("Authenticated as Verified Private Organization Partner.");
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else {
          onClose();
        }
      }, 700);
    } catch {
      setErrorMessage("Authentication failed. Please check organization credentials.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGovRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!govRegisterState.fullName || !govRegisterState.officialBadgeId || !govRegisterState.email) {
      setErrorMessage("Please complete all mandatory government officer fields.");
      return;
    }
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await registerGovernment(govRegisterState);
      setSuccessMessage("Officer profile enrolled and clearance granted.");
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else {
          onClose();
        }
      }, 800);
    } catch {
      setErrorMessage("Registration failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePvtRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pvtRegisterState.fullName || !pvtRegisterState.organizationName || !pvtRegisterState.orgRegistrationNumber) {
      setErrorMessage("Please complete all mandatory organization fields.");
      return;
    }
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await registerPrivateOrg(pvtRegisterState);
      setSuccessMessage("Private organization registered into Vantage network.");
      setTimeout(() => {
        if (onSuccess) {
          onSuccess();
        } else {
          onClose();
        }
      }, 800);
    } catch {
      setErrorMessage("Registration failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadPresetGov = () => {
    setGovLoginState({
      badgeOrEmail: MOCK_GOV_USER.governmentProfile!.officialBadgeId,
      servicePin: "123456",
      department: MOCK_GOV_USER.governmentProfile!.department,
      twoFactorOtp: "882194",
    });
  };

  const loadPresetPvt = () => {
    setPvtLoginState({
      orgRegOrEmail: MOCK_PRIVATE_USER.privateOrgProfile!.orgRegistrationNumber,
      accessKey: "secretkey123",
      orgType: MOCK_PRIVATE_USER.privateOrgProfile!.organizationType,
    });
  };

  return (
    <div
      role="presentation"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(10, 14, 20, 0.72)",
        backdropFilter: "blur(6px)",
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-portal-title"
        style={{
          width: "100%",
          maxWidth: "640px",
          background: "var(--surface-bone, #FCFAF6)",
          borderRadius: "16px",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.08)",
          overflow: "hidden",
          color: "var(--ink-charcoal, #171A1E)",
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif',
          display: "flex",
          flexDirection: "column",
          maxHeight: "92vh",
        }}
      >
        {/* Header with Close */}
        <div
          style={{
            padding: "20px 24px 16px",
            borderBottom: "1px solid rgba(0, 0, 0, 0.08)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            background: "rgba(255, 255, 255, 0.6)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "24px",
                  height: "24px",
                  borderRadius: "6px",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: "13px",
                }}
              >
                V
              </span>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--ink-muted, #71767D)",
                }}
              >
                VANTAGE IDENTITY & ACCESS GATEWAY
              </span>
            </div>
            <h2 id="auth-portal-title" style={{ fontSize: "19px", fontWeight: 700, marginTop: "6px" }}>
              {mode === "login" ? "Secure Portal Sign-In" : "Authorized Network Enrollment"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication gateway"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: "4px",
              color: "var(--ink-muted, #71767D)",
              borderRadius: "6px",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Current Active User Status Bar (if already authenticated) */}
        {isAuthenticated && user && (
          <div
            style={{
              padding: "10px 24px",
              background: "rgba(16, 185, 129, 0.08)",
              borderBottom: "1px solid rgba(16, 185, 129, 0.2)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "12.5px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <ShieldCheck size={16} style={{ color: "#059669" }} />
              <span>
                Active Session: <strong>{user.fullName}</strong> (
                {user.domain === "government" ? "Government Official" : "Private Partner"})
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {onSuccess && (
                <button
                  type="button"
                  onClick={() => onSuccess()}
                  style={{
                    background: "var(--action-orange, #F45B13)",
                    border: "none",
                    color: "#fff",
                    borderRadius: "6px",
                    padding: "4px 12px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Enter Dashboard →
                </button>
              )}
              <button
                type="button"
                onClick={logout}
                style={{
                  background: "transparent",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  color: "#DC2626",
                  borderRadius: "6px",
                  padding: "3px 10px",
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <LogOut size={12} />
                Sign Out
              </button>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div style={{ overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* Domain Category Selector: Government vs Private */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
              background: "rgba(0, 0, 0, 0.04)",
              padding: "4px",
              borderRadius: "10px",
            }}
          >
            <button
              type="button"
              onClick={() => {
                setSelectedDomain("government");
                setErrorMessage(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "10px 14px",
                borderRadius: "8px",
                border: "none",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
                transition: "all 0.15s ease",
                background: selectedDomain === "government" ? "#fff" : "transparent",
                color: selectedDomain === "government" ? "var(--action-orange, #F45B13)" : "var(--ink-muted)",
                boxShadow: selectedDomain === "government" ? "0 2px 8px rgba(0,0,0,0.08)" : "none",
              }}
            >
              <Shield size={16} />
              Government Authority
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedDomain("private");
                setErrorMessage(null);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "10px 14px",
                borderRadius: "8px",
                border: "none",
                fontWeight: 700,
                fontSize: "13px",
                cursor: "pointer",
                transition: "all 0.15s ease",
                background: selectedDomain === "private" ? "#fff" : "transparent",
                color: selectedDomain === "private" ? "var(--action-orange, #F45B13)" : "var(--ink-muted)",
                boxShadow: selectedDomain === "private" ? "0 2px 8px rgba(0,0,0,0.08)" : "none",
              }}
            >
              <Building2 size={16} />
              Private Organization
            </button>
          </div>

          {/* Mode Switcher: Sign In vs Register */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
              {selectedDomain === "government"
                ? "Police, Municipal, Traffic & Disaster Command Access"
                : "Hospitals, Hotels, Lodges & Fleet Operator Access"}
            </span>

            <div style={{ display: "flex", gap: "6px", fontSize: "12px" }}>
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMessage(null);
                }}
                style={{
                  background: mode === "login" ? "rgba(0,0,0,0.08)" : "transparent",
                  border: "none",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontWeight: mode === "login" ? 700 : 500,
                  cursor: "pointer",
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMessage(null);
                }}
                style={{
                  background: mode === "register" ? "rgba(0,0,0,0.08)" : "transparent",
                  border: "none",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontWeight: mode === "register" ? 700 : 500,
                  cursor: "pointer",
                }}
              >
                Register
              </button>
            </div>
          </div>

          {/* Feedback messages */}
          {errorMessage && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: "8px",
                background: "rgba(239, 68, 68, 0.1)",
                border: "1px solid rgba(239, 68, 68, 0.25)",
                color: "#DC2626",
                fontSize: "12.5px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <AlertCircle size={15} />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: "8px",
                background: "rgba(16, 185, 129, 0.1)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                color: "#059669",
                fontSize: "12.5px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <CheckCircle2 size={15} />
              <span>{successMessage}</span>
            </div>
          )}

          {/* FORM 1: Government Authority Login */}
          {selectedDomain === "government" && mode === "login" && (
            <form onSubmit={handleGovLogin} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Officer Badge ID or Official .gov.in Email
                </label>
                <div style={{ position: "relative" }}>
                  <User
                    size={16}
                    style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--ink-muted)" }}
                  />
                  <input
                    required
                    type="text"
                    value={govLoginState.badgeOrEmail}
                    onChange={(e) => setGovLoginState({ ...govLoginState, badgeOrEmail: e.target.value })}
                    placeholder="e.g. MH-NP-49102 or name@police.gov.in"
                    style={{
                      width: "100%",
                      padding: "10px 12px 10px 36px",
                      borderRadius: "8px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13.5px",
                      outline: "none",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Government Department
                </label>
                <select
                  value={govLoginState.department}
                  onChange={(e) =>
                    setGovLoginState({
                      ...govLoginState,
                      department: e.target.value as GovernmentDepartment,
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontSize: "13.5px",
                    background: "#fff",
                  }}
                >
                  <option value="police_command">Nashik City Police Command & Control</option>
                  <option value="traffic_police">Traffic Police Operations Bureau</option>
                  <option value="municipal_corporation">Nashik Municipal Corporation (NMC)</option>
                  <option value="disaster_management">State Disaster Management Authority (SDMA)</option>
                  <option value="health_directorate">Directorate of Health Services (DHS)</option>
                  <option value="transit_authority">MSRTC / City Mass Transit Control</option>
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Service Passcode / PIN
                  </label>
                  <div style={{ position: "relative" }}>
                    <Lock
                      size={16}
                      style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--ink-muted)" }}
                    />
                    <input
                      required
                      type="password"
                      value={govLoginState.servicePin}
                      onChange={(e) => setGovLoginState({ ...govLoginState, servicePin: e.target.value })}
                      placeholder="••••••••"
                      style={{
                        width: "100%",
                        padding: "10px 12px 10px 36px",
                        borderRadius: "8px",
                        border: "1px solid rgba(0,0,0,0.15)",
                        fontSize: "13.5px",
                        outline: "none",
                        background: "#fff",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Official 2FA Token OTP
                  </label>
                  <div style={{ position: "relative" }}>
                    <KeyRound
                      size={16}
                      style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--ink-muted)" }}
                    />
                    <input
                      type="text"
                      maxLength={6}
                      value={govLoginState.twoFactorOtp}
                      onChange={(e) => setGovLoginState({ ...govLoginState, twoFactorOtp: e.target.value })}
                      placeholder="6-digit code"
                      style={{
                        width: "100%",
                        padding: "10px 12px 10px 36px",
                        borderRadius: "8px",
                        border: "1px solid rgba(0,0,0,0.15)",
                        fontSize: "13.5px",
                        outline: "none",
                        background: "#fff",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Quick Demo Pre-fill */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "2px" }}>
                <button
                  type="button"
                  onClick={loadPresetGov}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--action-orange, #F45B13)",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  Fill Demo IPS Commander Credentials
                </button>
                <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Class 3 Encrypted Handshake</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  marginTop: "8px",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "14px",
                  border: "none",
                  cursor: isSubmitting ? "wait" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <ShieldCheck size={18} />
                {isSubmitting ? "Authenticating Authority..." : "Authorize Official Session"}
              </button>
            </form>
          )}

          {/* FORM 2: Private Organization Login */}
          {selectedDomain === "private" && mode === "login" && (
            <form onSubmit={handlePvtLogin} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Organization Reg. Number (GSTIN / CIN / Trust Reg)
                </label>
                <div style={{ position: "relative" }}>
                  <Building2
                    size={16}
                    style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--ink-muted)" }}
                  />
                  <input
                    required
                    type="text"
                    value={pvtLoginState.orgRegOrEmail}
                    onChange={(e) => setPvtLoginState({ ...pvtLoginState, orgRegOrEmail: e.target.value })}
                    placeholder="e.g. GSTIN27AABCA1234F1Z5 or partner@domain.org"
                    style={{
                      width: "100%",
                      padding: "10px 12px 10px 36px",
                      borderRadius: "8px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13.5px",
                      outline: "none",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Organization Classification
                </label>
                <select
                  value={pvtLoginState.orgType}
                  onChange={(e) =>
                    setPvtLoginState({
                      ...pvtLoginState,
                      orgType: e.target.value as PrivateOrganizationType,
                    })
                  }
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontSize: "13.5px",
                    background: "#fff",
                  }}
                >
                  <option value="hospital_network">Hospital / Emergency Healthcare Network</option>
                  <option value="hotel_association">Hotel, Lodge & Dharamshala Association</option>
                  <option value="transport_fleet">Private Bus / Fleet Transport Provider</option>
                  <option value="temple_religious_trust">Temple Trust / Pilgrimage Committee</option>
                  <option value="emergency_service_provider">Private Ambulance & Rescue Corps</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Organization Access Key
                </label>
                <div style={{ position: "relative" }}>
                  <Lock
                    size={16}
                    style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--ink-muted)" }}
                  />
                  <input
                    required
                    type="password"
                    value={pvtLoginState.accessKey}
                    onChange={(e) => setPvtLoginState({ ...pvtLoginState, accessKey: e.target.value })}
                    placeholder="••••••••••••"
                    style={{
                      width: "100%",
                      padding: "10px 12px 10px 36px",
                      borderRadius: "8px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13.5px",
                      outline: "none",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              {/* Demo Pre-fill */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "2px" }}>
                <button
                  type="button"
                  onClick={loadPresetPvt}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--action-orange, #F45B13)",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  Fill Demo Apollo Hospital Network Credentials
                </button>
                <span style={{ fontSize: "11px", color: "var(--ink-muted)" }}>Direct Capacity Link</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  marginTop: "8px",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "14px",
                  border: "none",
                  cursor: isSubmitting ? "wait" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <Building2 size={18} />
                {isSubmitting ? "Authenticating Partner..." : "Sign In to Capacity Exchange"}
              </button>
            </form>
          )}

          {/* FORM 3: Government Authority Registration */}
          {selectedDomain === "government" && mode === "register" && (
            <form onSubmit={handleGovRegister} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Officer Full Name
                  </label>
                  <input
                    required
                    type="text"
                    value={govRegisterState.fullName}
                    onChange={(e) => setGovRegisterState({ ...govRegisterState, fullName: e.target.value })}
                    placeholder="e.g. Anand Shinde, ACP"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Official Badge ID
                  </label>
                  <input
                    required
                    type="text"
                    value={govRegisterState.officialBadgeId}
                    onChange={(e) => setGovRegisterState({ ...govRegisterState, officialBadgeId: e.target.value })}
                    placeholder="e.g. MH-NP-77189"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Govt. Email Address
                  </label>
                  <input
                    required
                    type="email"
                    value={govRegisterState.email}
                    onChange={(e) => setGovRegisterState({ ...govRegisterState, email: e.target.value })}
                    placeholder="officer@police.gov.in"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Cadre Service Number
                  </label>
                  <input
                    required
                    type="text"
                    value={govRegisterState.cadreServiceNumber}
                    onChange={(e) => setGovRegisterState({ ...govRegisterState, cadreServiceNumber: e.target.value })}
                    placeholder="e.g. IPS-2018-MH-112"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Department
                  </label>
                  <select
                    value={govRegisterState.department}
                    onChange={(e) =>
                      setGovRegisterState({ ...govRegisterState, department: e.target.value as GovernmentDepartment })
                    }
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  >
                    <option value="police_command">Police Command</option>
                    <option value="traffic_police">Traffic Police</option>
                    <option value="municipal_corporation">Municipal Corp (NMC)</option>
                    <option value="disaster_management">Disaster Management</option>
                    <option value="health_directorate">Health Directorate</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Operational Designation
                  </label>
                  <input
                    required
                    type="text"
                    value={govRegisterState.designation}
                    onChange={(e) => setGovRegisterState({ ...govRegisterState, designation: e.target.value })}
                    placeholder="e.g. Assistant Commissioner"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Assigned Command Jurisdiction Zone
                </label>
                <input
                  required
                  type="text"
                  value={govRegisterState.jurisdictionZone}
                  onChange={(e) => setGovRegisterState({ ...govRegisterState, jurisdictionZone: e.target.value })}
                  placeholder="e.g. Zone 1 — Panchavati & Sacred Ghats"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontSize: "13px",
                    background: "#fff",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Service Account Password
                </label>
                <input
                  required
                  type="password"
                  value={govRegisterState.password}
                  onChange={(e) => setGovRegisterState({ ...govRegisterState, password: e.target.value })}
                  placeholder="Min 8 characters"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontSize: "13px",
                    background: "#fff",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  marginTop: "6px",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "14px",
                  border: "none",
                  cursor: isSubmitting ? "wait" : "pointer",
                }}
              >
                {isSubmitting ? "Verifying Credentials..." : "Enlist Government Authority Officer"}
              </button>
            </form>
          )}

          {/* FORM 4: Private Organization Registration */}
          {selectedDomain === "private" && mode === "register" && (
            <form onSubmit={handlePvtRegister} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Organization Name
                  </label>
                  <input
                    required
                    type="text"
                    value={pvtRegisterState.organizationName}
                    onChange={(e) => setPvtRegisterState({ ...pvtRegisterState, organizationName: e.target.value })}
                    placeholder="e.g. Sahyadri Hospital & Trauma Care"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Registration No. (GSTIN / CIN)
                  </label>
                  <input
                    required
                    type="text"
                    value={pvtRegisterState.orgRegistrationNumber}
                    onChange={(e) =>
                      setPvtRegisterState({ ...pvtRegisterState, orgRegistrationNumber: e.target.value })
                    }
                    placeholder="e.g. GSTIN27AABCS9876Q1Z9"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Facility Category
                  </label>
                  <select
                    value={pvtRegisterState.organizationType}
                    onChange={(e) =>
                      setPvtRegisterState({
                        ...pvtRegisterState,
                        organizationType: e.target.value as PrivateOrganizationType,
                      })
                    }
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  >
                    <option value="hospital_network">Hospital / Trauma Care</option>
                    <option value="hotel_association">Hotel / Lodge / Dharamshala</option>
                    <option value="transport_fleet">Transit / Bus Fleet Operator</option>
                    <option value="temple_religious_trust">Temple Trust / Ashram</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Total Capacity Units (Beds / Rooms / Vehicles)
                  </label>
                  <input
                    required
                    type="number"
                    value={pvtRegisterState.totalCapacityUnits}
                    onChange={(e) =>
                      setPvtRegisterState({ ...pvtRegisterState, totalCapacityUnits: parseInt(e.target.value) || 0 })
                    }
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Contact Person Full Name
                  </label>
                  <input
                    required
                    type="text"
                    value={pvtRegisterState.fullName}
                    onChange={(e) => setPvtRegisterState({ ...pvtRegisterState, fullName: e.target.value })}
                    placeholder="e.g. Dr. Sunil Deshmukh"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                    Designation
                  </label>
                  <input
                    required
                    type="text"
                    value={pvtRegisterState.contactPersonDesignation}
                    onChange={(e) =>
                      setPvtRegisterState({ ...pvtRegisterState, contactPersonDesignation: e.target.value })
                    }
                    placeholder="e.g. General Manager / Chief Medical Officer"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      border: "1px solid rgba(0,0,0,0.15)",
                      fontSize: "13px",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Physical Facility Location / Street Address
                </label>
                <input
                  required
                  type="text"
                  value={pvtRegisterState.facilityLocation}
                  onChange={(e) => setPvtRegisterState({ ...pvtRegisterState, facilityLocation: e.target.value })}
                  placeholder="e.g. Mumbai-Agra Highway, near City Center Mall"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontSize: "13px",
                    background: "#fff",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Official Email Address
                </label>
                <input
                  required
                  type="email"
                  value={pvtRegisterState.email}
                  onChange={(e) => setPvtRegisterState({ ...pvtRegisterState, email: e.target.value })}
                  placeholder="admin@sahyadri-nashik.org"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontSize: "13px",
                    background: "#fff",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Account Password
                </label>
                <input
                  required
                  type="password"
                  value={pvtRegisterState.password}
                  onChange={(e) => setPvtRegisterState({ ...pvtRegisterState, password: e.target.value })}
                  placeholder="Min 8 characters"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "1px solid rgba(0,0,0,0.15)",
                    fontSize: "13px",
                    background: "#fff",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  marginTop: "6px",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "14px",
                  border: "none",
                  cursor: isSubmitting ? "wait" : "pointer",
                }}
              >
                {isSubmitting ? "Submitting Registration..." : "Enlist Organization into Vantage Data Fabric"}
              </button>
            </form>
          )}
        </div>

        {/* Footer info */}
        <div
          style={{
            padding: "12px 24px",
            borderTop: "1px solid rgba(0, 0, 0, 0.08)",
            background: "rgba(0, 0, 0, 0.02)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "11px",
            color: "var(--ink-muted)",
          }}
        >
          <span>Audit Trail: Section 43A IT Act & CERT-In Compliant</span>
          <span>Version 2.4 — Live Dispatch Node</span>
        </div>
      </div>
    </div>
  );
}
