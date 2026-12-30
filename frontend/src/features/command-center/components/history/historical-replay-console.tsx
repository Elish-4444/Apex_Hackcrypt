"use client";

import { useState, useEffect } from "react";
import {
  Calendar,
  ChevronRight,
  Clock,
  FileCheck2,
  History,
  Info,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  TrendingDown,
  TrendingUp
} from "lucide-react";
import { MOCK_HISTORICAL_EVENTS } from "@/mock/mock-revised-data";
import { vantageApiClient } from "@/services/api-client";
import type { HistoricalEventRecord } from "@/contracts/report-history.types";

interface HistoricalReplayConsoleProps {
  onOpenReport?: (reportId: string) => void;
}

export function HistoricalReplayConsole({ onOpenReport }: HistoricalReplayConsoleProps) {
  const [events, setEvents] = useState<HistoricalEventRecord[]>(MOCK_HISTORICAL_EVENTS);
  const [selectedEvent, setSelectedEvent] = useState<HistoricalEventRecord>(MOCK_HISTORICAL_EVENTS[0]);
  const [scrubberMinute, setScrubberMinute] = useState<number>(45);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    vantageApiClient.history.getAll()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          const mapped: HistoricalEventRecord[] = data.map((e: any) => ({
            id: e.id || `hist-${Date.now()}`,
            title: e.title || "Historical Operation",
            type: e.type || "festival",
            siteName: e.siteName || e.site_name || "Nashik Ramkund",
            dateStart: e.dateStart || e.date_start || e.date || "2026-09-18",
            dateEnd: e.dateEnd || e.date_end || e.date || "2026-09-19",
            totalFootfallEstimate: e.totalFootfallEstimate || e.total_footfall_estimate || 420000,
            maxPressureIndex: e.maxPressureIndex || e.max_pressure_index || 85,
            status: e.status || "resolved",
            reportId: e.reportId || e.report_id,
          }));
          setEvents(mapped);
          setSelectedEvent(mapped[0]);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Time calculations based on scrubber position (0 to 60 minutes)
  const peak = selectedEvent.totalFootfallEstimate || 42000;
  const simulatedCrowd = Math.round(
    peak * 0.45 + (peak * 0.55) * (scrubberMinute <= 35 ? scrubberMinute / 35 : (60 - scrubberMinute) / 25)
  );

  const predictedCrowd = Math.round(
    peak * 0.45 + (peak * 0.45) * (scrubberMinute / 40)
  );

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "360px 1fr",
        height: "100%",
        width: "100%",
        overflow: "hidden",
        background: "var(--surface-canvas, #F7F5F0)",
        color: "var(--ink-charcoal, #1C1B1A)",
      }}
    >
      {/* LEFT COLUMN: Past Incident Archive Selector */}
      <aside
        style={{
          borderRight: "1px solid rgba(0,0,0,0.08)",
          background: "rgba(255, 255, 255, 0.85)",
          backdropFilter: "blur(14px)",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          overflowY: "auto",
        }}
      >
        <header>
          <div
            style={{
              fontSize: "11px",
              fontWeight: 750,
              textTransform: "uppercase",
              color: "var(--action-orange, #F45B13)",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <History size={15} />
            <span>Operational Learning & Replay</span>
          </div>
          <h2 style={{ fontSize: "18px", fontWeight: 750, margin: "6px 0 2px 0" }}>
            Past Incidents & Exercises
          </h2>
          <p style={{ fontSize: "12px", color: "var(--ink-muted)", margin: 0 }}>
            Scrub historical time horizons to evaluate crowd flow and response efficacy.
          </p>
        </header>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {events.map((event) => {
            const isSelected = selectedEvent.id === event.id;
            return (
              <div
                key={event.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedEvent(event)}
                style={{
                  padding: "14px",
                  borderRadius: "10px",
                  background: isSelected ? "#fff" : "rgba(0,0,0,0.02)",
                  border: isSelected ? "1.5px solid var(--action-orange, #F45B13)" : "1px solid rgba(0,0,0,0.06)",
                  boxShadow: isSelected ? "0 4px 12px rgba(0,0,0,0.06)" : "none",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--action-orange, #F45B13)" }}>
                    {event.dateStart}
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      textTransform: "uppercase",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      background: event.maxPressureIndex > 80 ? "#FFE3E3" : "#FFF3BF",
                      color: event.maxPressureIndex > 80 ? "#C92A2A" : "#D9480F",
                      fontWeight: 700,
                    }}
                  >
                    {event.status}
                  </span>
                </div>
                <h3 style={{ fontSize: "13px", fontWeight: 700, margin: "0 0 4px 0" }}>{event.title}</h3>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "var(--ink-muted)" }}>
                  <MapPin size={12} />
                  <span>{event.siteName}</span>
                </div>
                <div style={{ marginTop: "8px", display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
                  <span>Peak Crowd: <strong>{(event.totalFootfallEstimate || 0).toLocaleString()}</strong></span>
                  <span>Congestion: <strong>{event.maxPressureIndex}%</strong></span>
                </div>
              </div>
            );
          })}
        </div>

        {onOpenReport && (
          <div style={{ marginTop: "auto", paddingTop: "12px", borderTop: "1px solid rgba(0,0,0,0.08)" }}>
            <button
              suppressHydrationWarning
              type="button"
              onClick={() => onOpenReport(selectedEvent.reportId || "rep-2026-001")}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: "8px",
                background: "rgba(0,0,0,0.04)",
                border: "1px solid rgba(0,0,0,0.08)",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <FileCheck2 size={15} />
              <span>View Certified Legal Report</span>
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </aside>

      {/* RIGHT MAIN AREA: Interactive Spatial Replay & Debrief */}
      <main
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          overflowY: "auto",
          padding: "24px 32px",
          gap: "24px",
        }}
      >
        {/* Event Header Banner */}
        <section
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            background: "#fff",
            padding: "20px 24px",
            borderRadius: "14px",
            border: "1px solid rgba(0,0,0,0.07)",
            boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--ink-muted)", marginBottom: "6px" }}>
              <Calendar size={14} />
              <span>{selectedEvent.dateStart}</span>
              <span>•</span>
              <Clock size={14} />
              <span>Timeline Horizon: 60 Minutes</span>
            </div>
            <h1 style={{ fontSize: "20px", fontWeight: 800, margin: "0 0 6px 0" }}>
              {selectedEvent.title}
            </h1>
            <p style={{ fontSize: "13px", color: "var(--ink-muted)", margin: 0 }}>
              Location: <strong>{selectedEvent.siteName}</strong> (Nashik District Jurisdiction)
            </p>
          </div>

          <div style={{ textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
                background: "#E7F5FF",
                color: "#1971C2",
                padding: "3px 10px",
                borderRadius: "12px",
              }}
            >
              Status: {selectedEvent.status.toUpperCase()}
            </span>
            <span style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
              Ref: {selectedEvent.reportId || "rep-2026-001"}
            </span>
          </div>
        </section>

        {/* Time Scrubber & Playback Controls */}
        <section
          style={{
            background: "#fff",
            padding: "20px 24px",
            borderRadius: "14px",
            border: "1px solid rgba(0,0,0,0.07)",
            boxShadow: "0 2px 10px rgba(0,0,0,0.03)",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <h3 style={{ fontSize: "14px", fontWeight: 700, margin: 0 }}>
                Incident Time Scrubber (T+0 to T+60 Minutes)
              </h3>
              <p style={{ fontSize: "12px", color: "var(--ink-muted)", margin: "2px 0 0 0" }}>
                Current Timeline Point: <strong>T+{scrubberMinute} min</strong>
              </p>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setScrubberMinute(0)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid rgba(0,0,0,0.1)",
                  background: "#fff",
                  fontSize: "12px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  border: "none",
                  background: "var(--action-orange, #F45B13)",
                  color: "#fff",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {isPlaying ? <Pause size={14} /> : <Play size={14} />}
                <span>{isPlaying ? "Pause" : "Play Replay"}</span>
              </button>
            </div>
          </div>

          <input
            suppressHydrationWarning
            type="range"
            min={0}
            max={60}
            value={scrubberMinute}
            onChange={(e) => setScrubberMinute(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--action-orange, #F45B13)", cursor: "pointer" }}
            aria-label="Time horizon scrubber"
          />

          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--ink-muted)" }}>
            <span>T+0m (Surge Initialized)</span>
            <span>T+20m (Directives Dispatched)</span>
            <span>T+35m (Peak Density Reached)</span>
            <span>T+60m (Congestion Dissipated)</span>
          </div>
        </section>

        {/* Observed vs Predicted Reality Cards */}
        <section
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: "16px",
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: "16px 20px",
              borderRadius: "12px",
              border: "1px solid rgba(0,0,0,0.06)",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Observed Real-World Crowd
            </div>
            <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "4px", color: "var(--ink-charcoal)" }}>
              {simulatedCrowd.toLocaleString()}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "#C92A2A", marginTop: "4px" }}>
              <TrendingUp size={13} />
              <span>Ground count via 18 city CCTV nodes</span>
            </div>
          </div>

          <div
            style={{
              background: "#fff",
              padding: "16px 20px",
              borderRadius: "12px",
              border: "1px solid rgba(0,0,0,0.06)",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Model Anticipated Crowd
            </div>
            <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "4px", color: "#1971C2" }}>
              {predictedCrowd.toLocaleString()}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "var(--ink-muted)", marginTop: "4px" }}>
              <Info size={13} />
              <span>Forecast algorithm expectation</span>
            </div>
          </div>

          <div
            style={{
              background: "#fff",
              padding: "16px 20px",
              borderRadius: "12px",
              border: "1px solid rgba(0,0,0,0.06)",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--ink-muted)", textTransform: "uppercase" }}>
              Prediction Accuracy
            </div>
            <div style={{ fontSize: "26px", fontWeight: 800, marginTop: "4px", color: "#2B8A3E" }}>
              89.4%
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "#2B8A3E", marginTop: "4px" }}>
              <TrendingDown size={13} />
              <span>Variance: 10.6% deviation</span>
            </div>
          </div>
        </section>

        {/* Chronological Action Directives Deployed */}
        <section
          style={{
            background: "#fff",
            padding: "20px 24px",
            borderRadius: "14px",
            border: "1px solid rgba(0,0,0,0.07)",
          }}
        >
          <h3 style={{ fontSize: "15px", fontWeight: 750, margin: "0 0 14px 0" }}>
            Field Directives Timeline
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                padding: "10px 14px",
                borderRadius: "8px",
                background: scrubberMinute >= 15 ? "rgba(43, 138, 62, 0.08)" : "rgba(0,0,0,0.03)",
                border: scrubberMinute >= 15 ? "1px solid rgba(43, 138, 62, 0.2)" : "1px solid rgba(0,0,0,0.06)",
              }}
            >
              <div style={{ fontWeight: 800, fontSize: "12px", color: scrubberMinute >= 15 ? "#2B8A3E" : "var(--ink-muted)" }}>
                T+15m
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: "13px" }}>
                  Staggered Pedestrian Barricades Deployed at Ghat Steps 3 & 4
                </div>
                <div style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "2px" }}>
                  Police Sector 2 staged 4-tier cordons to decelerate incoming pilgrim surge.
                </div>
              </div>
              <span style={{ fontSize: "11px", fontWeight: 700, color: scrubberMinute >= 15 ? "#2B8A3E" : "var(--ink-muted)" }}>
                {scrubberMinute >= 15 ? "Executed" : "Upcoming"}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "12px",
                padding: "10px 14px",
                borderRadius: "8px",
                background: scrubberMinute >= 28 ? "rgba(43, 138, 62, 0.08)" : "rgba(0,0,0,0.03)",
                border: scrubberMinute >= 28 ? "1px solid rgba(43, 138, 62, 0.2)" : "1px solid rgba(0,0,0,0.06)",
              }}
            >
              <div style={{ fontWeight: 800, fontSize: "12px", color: scrubberMinute >= 28 ? "#2B8A3E" : "var(--ink-muted)" }}>
                T+28m
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: "13px" }}>
                  Emergency Medical Green Corridor Activated via Victoria Bridge
                </div>
                <div style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "2px" }}>
                  Traffic police diverted private vehicles, securing 6-minute ambulance transfer to Civil Hospital.
                </div>
              </div>
              <span style={{ fontSize: "11px", fontWeight: 700, color: scrubberMinute >= 28 ? "#2B8A3E" : "var(--ink-muted)" }}>
                {scrubberMinute >= 28 ? "Executed" : "Upcoming"}
              </span>
            </div>
          </div>
        </section>

        {/* Operational Learnings Debrief */}
        <section
          style={{
            background: "#fff",
            padding: "20px 24px",
            borderRadius: "14px",
            border: "1px solid rgba(0,0,0,0.07)",
          }}
        >
          <h3 style={{ fontSize: "15px", fontWeight: 750, margin: "0 0 12px 0" }}>
            Operational Debrief & Institutional Learnings
          </h3>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div
              style={{
                padding: "14px",
                borderRadius: "10px",
                background: "rgba(43, 138, 62, 0.06)",
                border: "1px solid rgba(43, 138, 62, 0.15)",
              }}
            >
              <h4 style={{ fontSize: "13px", fontWeight: 750, color: "#2B8A3E", margin: "0 0 6px 0" }}>
                What Succeeded
              </h4>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12px", color: "var(--ink-charcoal)", lineHeight: 1.6 }}>
                <li>Early barricade hold dissipated peak crowd pressure within 26 minutes.</li>
                <li>Zero stampede injuries recorded along Godavari Ghat steps.</li>
                <li>Continuous emergency corridor kept hospital transit under 7 minutes.</li>
              </ul>
            </div>

            <div
              style={{
                padding: "14px",
                borderRadius: "10px",
                background: "rgba(217, 72, 15, 0.06)",
                border: "1px solid rgba(217, 72, 15, 0.15)",
              }}
            >
              <h4 style={{ fontSize: "13px", fontWeight: 750, color: "#D9480F", margin: "0 0 6px 0" }}>
                Where Assumptions Deviated
              </h4>
              <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12px", color: "var(--ink-charcoal)", lineHeight: 1.6 }}>
                <li>Actual crowd growth between 14:15 and 14:30 was +28% higher than projected.</li>
                <li>Special shuttle buses arrived simultaneously, causing bus bay congestion.</li>
                <li>Recommended for future: Stagger inbound shuttle arrival slots by 15 minutes.</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
