"use client";

import { useEffect, useState } from "react";
import { BrainCircuit, Edit3 } from "lucide-react";
import type { CrowdCauseIntelligence } from "@/contracts/vantage-entities.types";
import { vantageDataService } from "@/mock/vantage-data-service";

type CauseIntelligenceCardProps = {
  zoneId: string;
  onPlanResponse?: () => void;
};

export function CauseIntelligenceCard({ zoneId, onPlanResponse }: CauseIntelligenceCardProps) {
  const [causeInfo, setCauseInfo] = useState<CrowdCauseIntelligence | null>(null);

  useEffect(() => {
    let active = true;
    vantageDataService.getCauseIntelligence(zoneId).then((data) => {
      if (active) setCauseInfo(data);
    });
    return () => {
      active = false;
    };
  }, [zoneId]);

  if (!causeInfo) return null;

  return (
    <div
      className="cause-intelligence-card"
      style={{
        margin: "12px 0",
        padding: "14px 16px",
        borderRadius: "10px",
        background: "rgba(244, 91, 19, 0.05)",
        border: "1px solid rgba(244, 91, 19, 0.18)",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <BrainCircuit size={16} style={{ color: "var(--action-orange, #F45B13)" }} />
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              color: "var(--action-orange, #F45B13)",
            }}
          >
            Cause Intelligence
          </span>
        </div>
        <span
          style={{
            fontSize: "11px",
            fontWeight: 700,
            color: "#059669",
            background: "rgba(16, 185, 129, 0.1)",
            padding: "2px 8px",
            borderRadius: "10px",
          }}
        >
          {causeInfo.confidencePercent}% Confidence
        </span>
      </div>

      <div>
        <div style={{ fontSize: "13.5px", fontWeight: 700, color: "var(--ink-charcoal)" }}>
          {causeInfo.inferredCauseLabel}
        </div>
        <div style={{ fontSize: "11.5px", color: "var(--ink-muted)", marginTop: "2px" }}>
          Inferred from CCTV/CV lane flow, GPS probes &amp; downstream signal telemetry.
        </div>
      </div>

      {onPlanResponse && (
        <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
          <button
            type="button"
            onClick={onPlanResponse}
            style={{
              flex: 1,
              padding: "6px 10px",
              borderRadius: "6px",
              background: "var(--action-orange, #F45B13)",
              color: "#fff",
              fontWeight: 600,
              fontSize: "12px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <Edit3 size={13} />
            Refine Context & Plan
          </button>
        </div>
      )}
    </div>
  );
}
