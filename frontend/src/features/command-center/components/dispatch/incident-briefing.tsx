import { useState } from "react";
import { AlertTriangle, ArrowUpRight, Check, ChevronDown, Clock3, Copy, Database, MoveUpRight, Radio, ShieldCheck, UsersRound, X } from "lucide-react";
import type { DetailedZone } from "@/mock/vantage.mock";
import { ForecastChart } from "./forecast-chart";
import { CauseIntelligenceCard } from "./cause-intelligence-card";

type IncidentBriefingProps = {
  zone: DetailedZone;
  onClose: () => void;
  onPlanResponse: () => void;
  className?: string;
  style?: React.CSSProperties;
};

export function IncidentBriefing({ zone, onClose, onPlanResponse, className, style }: IncidentBriefingProps) {
  const [isMoreActionsOpen, setIsMoreActionsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setIsMoreActionsOpen(false);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const minutes = zone.timeToBreachMinutes ?? null;
  const velocity = zone.velocityKmH ?? (zone as any).velocity ?? 1.2;
  const movementPace = velocity < 0.6 ? "Gridlock / Standstill" : velocity < 1.5 ? "Stop-and-Go Flow" : "Moving Arterial";
  const confidence = zone.confidence ?? 0.92;
  const reliabilityText = confidence >= 0.85 ? "High assessment reliability" : "Moderate assessment reliability";
  const bullets = zone.impactBullets && zone.impactBullets.length > 0
    ? zone.impactBullets
    : [
        `Observed queue density at ${(zone as { density?: number }).density || 4.2} veh/lane-seg indicates constrained corridor.`,
        `Real-time traffic pressure index evaluated at ${zone.pressureIndex || 75}%.`,
      ];

  return (
    <aside
      className={`incident-briefing ${className || ""}`}
      style={style}
      aria-label="Contextual Incident Intelligence"
      aria-labelledby="briefing-heading"
    >
      {toastMessage && (
        <div
          style={{
            position: "absolute",
            top: "14px",
            left: "16px",
            right: "16px",
            zIndex: 50,
            padding: "8px 12px",
            borderRadius: "8px",
            backgroundColor: "#1C1B1A",
            color: "#FFFFFF",
            fontSize: "12px",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.2)",
            animation: "fadeIn 0.2s ease",
          }}
        >
          <Check size={14} style={{ color: "#00E676" }} />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="briefing-heading-row">
        <div>
          <span className={`status-chip status-chip--${zone.tier || "warning"}`}>
            <AlertTriangle size={14} aria-hidden="true" />
            {zone.tier === "critical" ? "Critical incident" : `${zone.tier || "warning"} condition`}
          </span>
          <h2 id="briefing-heading">{zone.name}</h2>
          <p>{zone.type || (zone as any).zoneType || "Operational Sector"}</p>
        </div>
        <button
          suppressHydrationWarning
          type="button"
          className="icon-control"
          onClick={onClose}
          aria-label="Close Incident Drawer"
        >
          <X size={17} aria-hidden="true" />
        </button>
      </div>

      <div className="critical-readout">
        <div>
          <span>Time to critical level</span>
          <strong>{minutes === null ? "No breach expected" : `About ${minutes} min`}</strong>
        </div>
        <span>Congestion {zone.pressureIndex ?? 75}%</span>
      </div>

      {/* Embedded Cause Intelligence Card without duplicate CTA */}
      <CauseIntelligenceCard zoneId={zone.id} />

      <div className="briefing-measures" aria-label="Intersection measurements">
        <div>
          <UsersRound size={18} aria-hidden="true" />
          <span>Vehicle volume</span>
          <strong>{(zone.estimatedCrowd || 0).toLocaleString()}</strong>
          <small>{zone.growthRate || "+18% inflow"}</small>
        </div>
        <div>
          <MoveUpRight size={18} aria-hidden="true" />
          <span>Corridor flow</span>
          <strong>{zone.movementDirection || "Southbound Arterial"}</strong>
          <small>{movementPace}</small>
        </div>
      </div>

      <section className="briefing-section">
        <h3>Why it matters</h3>
        <ul>
          {bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
        </ul>
      </section>

      <section className="briefing-section briefing-forecast">
        <div className="briefing-forecast-head">
          <h3>Forecast</h3>
          <span className="forecast-subheading">WHAT HAPPENS NEXT</span>
        </div>
        <p className="briefing-forecast-summary">{zone.forecastSummary || "Forward simulation indicates potential density escalation without diversion."}</p>

        <div className="forecast-visual-row">
          <ForecastChart zone={zone} />
          <div className="forecast-kpi-card">
            <span className="forecast-kpi-label">Likely to reach</span>
            <strong className="forecast-kpi-val">
              {zone.id === "zone-ramkund" ? "22,000 – 26,000" : "4,000 – 5,000"}
            </strong>
            <span className="forecast-kpi-sub">in ~30 min</span>
          </div>
        </div>

        <div className="confidence-line">
          <span>{reliabilityText}</span>
          <span><Clock3 size={13} aria-hidden="true" />Updated {zone.freshnessSeconds || 15}s ago</span>
        </div>
      </section>

      <section className="briefing-source">
        <Database size={15} aria-hidden="true" />
        <span>Modeled sources: simulated CCTV/CV counts, GPS probes, signal feeds, and emergency beacons</span>
      </section>

      <div className="briefing-actions" style={{ position: "relative" }}>
        <div className="briefing-action-buttons">
          <button suppressHydrationWarning type="button" className="dispatch-orange-key" onClick={onPlanResponse}>
            <ShieldCheck size={18} aria-hidden="true" />
            Plan response
            <ArrowUpRight size={17} aria-hidden="true" />
          </button>
          <button
            suppressHydrationWarning
            type="button"
            className="briefing-secondary-key"
            aria-label="More actions"
            onClick={() => setIsMoreActionsOpen(!isMoreActionsOpen)}
          >
            <span>More actions</span>
            <ChevronDown size={15} aria-hidden="true" />
          </button>
        </div>

        {isMoreActionsOpen && (
          <div
            style={{
              position: "absolute",
              bottom: "100%",
              right: 0,
              marginBottom: "8px",
              width: "220px",
              backgroundColor: "#FFFFFF",
              borderRadius: "10px",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.15)",
              border: "1px solid rgba(0, 0, 0, 0.08)",
              padding: "6px",
              zIndex: 35,
              display: "flex",
              flexDirection: "column",
              gap: "2px",
            }}
          >
            <button
              type="button"
              onClick={() => showToast(`Radio broadcast sent to ${zone.name} field units`)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "none",
                background: "transparent",
                color: "var(--ink-charcoal)",
                fontSize: "12px",
                fontWeight: 600,
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <Radio size={14} style={{ color: "#D9480F" }} />
              <span>Broadcast Field Alert</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (navigator?.clipboard) {
                  navigator.clipboard.writeText(`Vantage Alert: ${zone.name} - Congestion ${zone.pressureIndex}%. Est crowd: ${zone.estimatedCrowd}.`);
                }
                showToast("Situation summary copied to clipboard");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "none",
                background: "transparent",
                color: "var(--ink-charcoal)",
                fontSize: "12px",
                fontWeight: 600,
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <Copy size={14} style={{ color: "var(--ink-muted)" }} />
              <span>Copy Situation Summary</span>
            </button>

            <button
              type="button"
              onClick={() => showToast(`Alert acknowledged for ${zone.name}`)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "none",
                background: "transparent",
                color: "var(--ink-charcoal)",
                fontSize: "12px",
                fontWeight: 600,
                textAlign: "left",
                cursor: "pointer",
              }}
            >
              <Check size={14} style={{ color: "#16A34A" }} />
              <span>Acknowledge Warning</span>
            </button>
          </div>
        )}

        <p>Official command retains authority. Consequential actions require L2 approval.</p>
      </div>
    </aside>
  );
}




