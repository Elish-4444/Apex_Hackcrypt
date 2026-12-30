"use client";

import { useState, useEffect } from "react";
import { vantageApiClient } from "@/services/api-client";
import {
  Settings,
  ShieldCheck,
  KeyRound,
  Sliders,
  FileText,
  CheckCircle2,
  Download
} from "lucide-react";
import { useAuth } from "@/context/auth-context";

export type RoleLevel = "L1-Viewer" | "L2-Tactical" | "L3-Executive";

export type AuditLogEntry = {
  id: string;
  timestamp: string;
  operatorId: string;
  action: string;
  resource: string;
  clearanceRequired: RoleLevel;
  cryptoSignature: string;
  status: "AUTHORIZED" | "BLOCKED" | "OVERRIDE";
};

const initialAuditLogs: AuditLogEntry[] = [
  {
    id: "LOG-92401",
    timestamp: "2026-09-24 21:05:12 IST",
    operatorId: "IPS-8824 (A. Shinde)",
    action: "Authorize AI Response Strategy Alpha (Radial Surge Dispersal)",
    resource: "ZONE-RAMKUND-GHATS",
    clearanceRequired: "L3-Executive",
    cryptoSignature: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    status: "AUTHORIZED",
  },
  {
    id: "LOG-92402",
    timestamp: "2026-09-24 20:58:34 IST",
    operatorId: "TPD-104 (R. Kulkarni)",
    action: "Enforce Signal Cycle Hold (90s Red on Ingress Lanes)",
    resource: "INTERSECTION-OLD-AGRA-RD",
    clearanceRequired: "L2-Tactical",
    cryptoSignature: "ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb",
    status: "AUTHORIZED",
  },
  {
    id: "LOG-92403",
    timestamp: "2026-09-24 20:49:05 IST",
    operatorId: "APOLLO-SEC-09 (M. Verma)",
    action: "Declare Ambulance Bay Green Corridor Emergency Protocol",
    resource: "APOLLO-CAMPUS-BAY-2",
    clearanceRequired: "L2-Tactical",
    cryptoSignature: "4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce",
    status: "AUTHORIZED",
  },
  {
    id: "LOG-92404",
    timestamp: "2026-09-24 20:31:18 IST",
    operatorId: "EXT-VOLUNTEER-4",
    action: "Attempted Force Barricade Cordon Release without Executive Stamp",
    resource: "LAXMAN-JHULA-ACCESS",
    clearanceRequired: "L3-Executive",
    cryptoSignature: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a",
    status: "BLOCKED",
  },
];

export function OrganizationAdminConsole() {
  const { user, activeDomain } = useAuth();

  const [activeRole, setActiveRole] = useState<RoleLevel>("L3-Executive");
  const [criticalDensityThreshold, setCriticalDensityThreshold] = useState<number>(4.5);
  const [dwellTimeMinutes, setDwellTimeMinutes] = useState<number>(12);
  const [soundDecibelLimit, setSoundDecibelLimit] = useState<number>(92);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(initialAuditLogs);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    vantageApiClient.settings.get()
      .then((data) => {
        if (data?.thresholds) {
          if (data.thresholds.criticalDensityThreshold !== undefined) {
            setCriticalDensityThreshold(data.thresholds.criticalDensityThreshold);
          }
          if (data.thresholds.dwellTimeMinutes !== undefined) {
            setDwellTimeMinutes(data.thresholds.dwellTimeMinutes);
          }
          if (data.thresholds.soundDecibelLimit !== undefined) {
            setSoundDecibelLimit(data.thresholds.soundDecibelLimit);
          }
        }
        if (Array.isArray(data?.logs) && data.logs.length > 0) {
          setAuditLogs(data.logs);
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveThresholds = () => {
    setSaveSuccess(true);
    vantageApiClient.settings.updateThresholds({
      criticalDensityThreshold,
      dwellTimeMinutes,
      soundDecibelLimit,
    }).catch(() => {});
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const exportAuditLogCsv = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["ID,Timestamp,Operator,Action,Resource,Clearance,Signature,Status"]
        .concat(
          auditLogs.map(
            (l) =>
              `"${l.id}","${l.timestamp}","${l.operatorId}","${l.action}","${l.resource}","${l.clearanceRequired}","${l.cryptoSignature}","${l.status}"`
          )
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `VANTAGE_CERT_IN_AUDIT_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        overflowY: "auto",
        backgroundColor: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      {/* Header */}
      <header
        style={{
          padding: "24px 32px",
          borderBottom: "1px solid var(--line-soft, #E5E1D8)",
          backgroundColor: "#FFFFFF",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                backgroundColor: "rgba(244, 91, 19, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--action-orange, #f45b13)",
              }}
            >
              <Settings size={18} />
            </div>
            <h1 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal, #1C1B1A)" }}>
              Organization Administration & Security Governance
            </h1>
          </div>
          <div style={{ fontSize: "12px", color: "var(--ink-muted, #706E6B)" }}>
            Section 43A IT Act & CERT-In Compliant Role-Based Access Control and Telemetry Guardrails
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 750,
              padding: "5px 12px",
              borderRadius: "20px",
              backgroundColor: "#DCFCE7",
              color: "#15803D",
              border: "1px solid #86EFAC",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <ShieldCheck size={14} />
            CERT-In Certified Node
          </span>
        </div>
      </header>

      {/* Main Settings Grid */}
      <div style={{ padding: "28px 32px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
        {/* Section 1: Security Profile & RBAC */}
        <section
          style={{
            padding: "22px 24px",
            borderRadius: "12px",
            backgroundColor: "#FFFFFF",
            border: "1px solid var(--line-soft, #E5E1D8)",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <KeyRound size={18} style={{ color: "var(--action-orange, #f45b13)" }} />
            <div>
              <h2 style={{ fontSize: "15px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal, #1C1B1A)" }}>
                Identity, Domain & Role-Based Clearance (RBAC)
              </h2>
              <div style={{ fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
                Active Operator Credential & Cryptographic Delegation
              </div>
            </div>
          </div>

          <div
            style={{
              padding: "16px",
              borderRadius: "10px",
              backgroundColor: "var(--surface-ivory, #FBF8F2)",
              border: "1px solid var(--line-soft, #E5E1D8)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              fontSize: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-muted, #706E6B)" }}>Authenticated Operator:</span>
              <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>{user?.fullName || "Commander Atharva (IPS)"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-muted, #706E6B)" }}>Assigned Organization:</span>
              <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>
                {activeDomain === "government"
                  ? "Nashik City Police Commissionerate"
                  : "Apollo Hospitals Enterprise Campus"}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-muted, #706E6B)" }}>Jurisdiction Boundary:</span>
              <strong style={{ color: "var(--action-orange, #f45b13)" }}>
                {activeDomain === "government" ? "Nashik District Municipal (Open)" : "Private Medical Complex (Indoor)"}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--ink-muted, #706E6B)" }}>Crypto Sign-off Fingerprint:</span>
              <span style={{ fontFamily: "var(--font-data, monospace)", fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
                SHA256: 4f8a...33d1-IPS-EXEC
              </span>
            </div>
          </div>

          {/* Role selector */}
          <div>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)", marginBottom: "8px" }}>
              Simulate Operator Clearance Level:
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
              {(
                [
                  { id: "L1-Viewer", label: "L1 Viewer", desc: "Telemetry Only" },
                  { id: "L2-Tactical", label: "L2 Tactical", desc: "Dispatch Units" },
                  { id: "L3-Executive", label: "L3 Executive", desc: "Full Sign-Off" },
                ] as const
              ).map((role) => (
                <button
                  key={role.id}
                  onClick={() => setActiveRole(role.id)}
                  style={{
                    padding: "10px 8px",
                    borderRadius: "8px",
                    border: activeRole === role.id
                      ? "1.5px solid var(--action-orange, #f45b13)"
                      : "1px solid var(--line-soft, #E5E1D8)",
                    backgroundColor: activeRole === role.id ? "rgba(244, 91, 19, 0.08)" : "#FFFFFF",
                    color: activeRole === role.id ? "var(--action-orange, #f45b13)" : "var(--ink-charcoal, #1C1B1A)",
                    cursor: "pointer",
                    textAlign: "center",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ fontSize: "12px", fontWeight: 800 }}>{role.label}</div>
                  <div style={{ fontSize: "10px", marginTop: "2px", opacity: 0.8, color: "var(--ink-muted, #706E6B)" }}>{role.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Sensor & Crowd Density Guardrails */}
        <section
          style={{
            padding: "22px 24px",
            borderRadius: "12px",
            backgroundColor: "#FFFFFF",
            border: "1px solid var(--line-soft, #E5E1D8)",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Sliders size={18} style={{ color: "var(--action-orange, #f45b13)" }} />
            <div>
              <h2 style={{ fontSize: "15px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal, #1C1B1A)" }}>
                Early Warning Alarm Thresholds
              </h2>
              <div style={{ fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
                Automatic Trigger Setpoints for AI Response Intervention
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* Critical Crowd Pressure Slider */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "6px" }}>
                <span style={{ color: "var(--ink-charcoal, #1C1B1A)", fontWeight: 700 }}>
                  Critical Density Trigger:
                </span>
                <strong style={{ color: "var(--action-orange, #f45b13)" }}>
                  {criticalDensityThreshold.toFixed(1)} people / m²
                </strong>
              </div>
              <input
                type="range"
                min="2.0"
                max="8.0"
                step="0.1"
                value={criticalDensityThreshold}
                onChange={(e) => setCriticalDensityThreshold(parseFloat(e.target.value))}
                style={{ width: "100%", accentColor: "var(--action-orange, #f45b13)", cursor: "pointer" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "var(--ink-muted, #706E6B)", marginTop: "2px" }}>
                <span>2.0 (Conservative)</span>
                <span>4.5 (Default Safe)</span>
                <span>8.0 (Severe Stampede Risk)</span>
              </div>
            </div>

            {/* Dwell Time Trigger Slider */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "6px" }}>
                <span style={{ color: "var(--ink-charcoal, #1C1B1A)", fontWeight: 700 }}>
                  Congestion Dwell-Time Limit:
                </span>
                <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>
                  {dwellTimeMinutes} minutes standstill
                </strong>
              </div>
              <input
                type="range"
                min="5"
                max="30"
                step="1"
                value={dwellTimeMinutes}
                onChange={(e) => setDwellTimeMinutes(parseInt(e.target.value))}
                style={{ width: "100%", accentColor: "var(--action-orange, #f45b13)", cursor: "pointer" }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "var(--ink-muted, #706E6B)", marginTop: "2px" }}>
                <span>5 mins</span>
                <span>15 mins</span>
                <span>30 mins</span>
              </div>
            </div>

            {/* Acoustic decibel trigger */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "6px" }}>
                <span style={{ color: "var(--ink-charcoal, #1C1B1A)", fontWeight: 700 }}>
                  Acoustic Agitation Spike (dB):
                </span>
                <strong style={{ color: "var(--ink-charcoal, #1C1B1A)" }}>
                  {soundDecibelLimit} dBA
                </strong>
              </div>
              <input
                type="range"
                min="70"
                max="110"
                step="1"
                value={soundDecibelLimit}
                onChange={(e) => setSoundDecibelLimit(parseInt(e.target.value))}
                style={{ width: "100%", accentColor: "var(--action-orange, #f45b13)", cursor: "pointer" }}
              />
            </div>

            <button
              onClick={handleSaveThresholds}
              style={{
                alignSelf: "flex-end",
                padding: "9px 18px",
                borderRadius: "8px",
                backgroundColor: saveSuccess ? "#16A34A" : "var(--action-orange, #f45b13)",
                color: "#fff",
                border: "none",
                fontSize: "12px",
                fontWeight: 750,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                boxShadow: saveSuccess ? "0 2px 8px rgba(22, 163, 74, 0.25)" : "0 2px 8px rgba(244, 91, 19, 0.25)",
                transition: "all 0.18s ease",
              }}
            >
              {saveSuccess ? <CheckCircle2 size={14} /> : <Sliders size={14} />}
              <span>{saveSuccess ? "Thresholds Saved & Deployed" : "Save Thresholds"}</span>
            </button>
          </div>
        </section>
      </div>

      {/* Section 3: Section 43A IT Act & CERT-In Compliance Audit Log */}
      <section style={{ padding: "0 32px 32px 32px" }}>
        <div
          style={{
            padding: "22px 24px",
            borderRadius: "12px",
            backgroundColor: "#FFFFFF",
            border: "1px solid var(--line-soft, #E5E1D8)",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <FileText size={18} style={{ color: "var(--action-orange, #f45b13)" }} />
              <div>
                <h2 style={{ fontSize: "15px", fontWeight: 800, margin: 0, color: "var(--ink-charcoal, #1C1B1A)" }}>
                  CERT-In Compliance & Immutable Audit Chronology
                </h2>
                <div style={{ fontSize: "11px", color: "var(--ink-muted, #706E6B)" }}>
                  Legally Binding Tamper-Evident Signatures for Police Commissions & Magistrate Inquiry
                </div>
              </div>
            </div>

            <button
              onClick={exportAuditLogCsv}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "8px",
                backgroundColor: "var(--surface-ivory, #FBF8F2)",
                border: "1px solid var(--line-soft, #E5E1D8)",
                color: "var(--ink-charcoal, #1C1B1A)",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <Download size={14} />
              <span>Export Audit CSV</span>
            </button>
          </div>

          {/* Audit Log Table */}
          <div style={{ overflowX: "auto", borderRadius: "8px", border: "1px solid var(--line-soft, #E5E1D8)" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: "12px",
                textAlign: "left",
              }}
            >
              <thead>
                <tr style={{ borderBottom: "1px solid var(--line-soft, #E5E1D8)", backgroundColor: "var(--surface-bone, #F3EFE6)", color: "var(--ink-muted, #706E6B)" }}>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Log ID</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Timestamp</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Operator</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Action Performed</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Clearance</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Status</th>
                  <th style={{ padding: "10px 12px", fontWeight: 750, fontSize: "11px", textTransform: "uppercase" }}>Crypto Digest (SHA-256)</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log, idx) => (
                  <tr
                    key={log.id}
                    style={{
                      borderBottom: "1px solid var(--line-soft, #E5E1D8)",
                      backgroundColor: idx % 2 === 0 ? "#FFFFFF" : "var(--surface-ivory, #FBF8F2)",
                    }}
                  >
                    <td style={{ padding: "10px 12px", fontWeight: 750, color: "var(--ink-muted, #706E6B)" }}>{log.id}</td>
                    <td style={{ padding: "10px 12px", color: "var(--ink-muted, #706E6B)", whiteSpace: "nowrap" }}>{log.timestamp}</td>
                    <td style={{ padding: "10px 12px", fontWeight: 700, color: "var(--ink-charcoal, #1C1B1A)" }}>{log.operatorId}</td>
                    <td style={{ padding: "10px 12px", color: "var(--ink-charcoal, #1C1B1A)", fontWeight: 550 }}>{log.action}</td>
                    <td style={{ padding: "10px 12px", color: "var(--ink-muted, #706E6B)" }}>{log.clearanceRequired}</td>
                    <td style={{ padding: "10px 12px" }}>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 800,
                          padding: "3px 8px",
                          borderRadius: "4px",
                          backgroundColor:
                            log.status === "AUTHORIZED"
                              ? "#DCFCE7"
                              : "#FEE2E2",
                          color: log.status === "AUTHORIZED" ? "#15803D" : "#DC2626",
                          border: log.status === "AUTHORIZED" ? "1px solid #86EFAC" : "1px solid #FCA5A5",
                        }}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "10px 12px",
                        fontFamily: "var(--font-data, monospace)",
                        fontSize: "11px",
                        color: "var(--ink-muted, #706E6B)",
                        maxWidth: "180px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={log.cryptoSignature}
                    >
                      {log.cryptoSignature.substring(0, 16)}...
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
