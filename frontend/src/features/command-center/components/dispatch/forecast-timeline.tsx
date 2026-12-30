"use client";

import { useEffect, useState } from "react";
import { Pause, Play, Radio, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VantageMockState } from "@/mock/vantage.mock";

type ForecastTimelineProps = {
  horizons: VantageMockState["timelineHorizons"];
  selectedMinutes: number;
  onSelect: (minutes: number) => void;
};

export function ForecastTimeline({ horizons, selectedMinutes, onSelect }: ForecastTimelineProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 2 | 4>(1);

  const selected = horizons.find((horizon) => horizon.horizonMinutes === selectedMinutes) ?? horizons[0];
  const live = selectedMinutes === 0;

  // Auto-advance scrubber when Play is activated
  useEffect(() => {
    if (!isPlaying) return;
    const intervalTime = 2400 / playbackSpeed;
    const timer = setInterval(() => {
      const horizonValues = horizons.map((h) => h.horizonMinutes);
      const currentIndex = horizonValues.indexOf(selectedMinutes);
      if (currentIndex < horizonValues.length - 1) {
        onSelect(horizonValues[currentIndex + 1]);
      } else {
        setIsPlaying(false);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isPlaying, playbackSpeed, horizons, selectedMinutes, onSelect]);

  return (
    <section className="forecast-timeline" aria-label="Forecast time horizon" style={{ display: "flex", alignItems: "center", gap: "16px" }}>
      {/* Play / Pause / Reset Controls */}
      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
        <button
          suppressHydrationWarning
          type="button"
          className="timeline-play"
          onClick={() => setIsPlaying(!isPlaying)}
          aria-label={isPlaying ? "Pause simulation playback" : "Play simulation playback"}
          style={{ background: isPlaying ? "var(--action-orange, #F45B13)" : "rgba(0,0,0,0.06)", color: isPlaying ? "#fff" : "inherit" }}
        >
          {isPlaying ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
        </button>

        <button
          suppressHydrationWarning
          type="button"
          onClick={() => onSelect(0)}
          aria-label="Reset timeline to live observed"
          style={{
            background: "transparent",
            border: "none",
            cursor: "pointer",
            padding: "6px",
            borderRadius: "6px",
            color: "var(--ink-muted)",
          }}
          title="Reset to Live (T+0)"
        >
          <RotateCcw size={15} />
        </button>

        {/* Speed multiplier toggle */}
        <button
          suppressHydrationWarning
          type="button"
          onClick={() => setPlaybackSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
          style={{
            background: "rgba(0,0,0,0.05)",
            border: "1px solid rgba(0,0,0,0.08)",
            padding: "2px 8px",
            borderRadius: "6px",
            fontSize: "11px",
            fontWeight: 700,
            cursor: "pointer",
          }}
          title="Playback speed"
        >
          {playbackSpeed}x
        </button>
      </div>

      <div className="timeline-status">
        <span className={cn("timeline-mode", !live && "timeline-mode--forecast")}>
          <Radio size={14} aria-hidden="true" />
          {live ? "LIVE · OBSERVED" : "SIMULATED · DIGITAL TWIN"}
        </span>
        <strong>{live ? "14:37:00 IST" : `+${selectedMinutes} minutes`}</strong>
      </div>

      <div className="timeline-track" style={{ flex: 1 }}>
        <span className="timeline-line" aria-hidden="true" />
        {horizons.map((horizon) => {
          const active = horizon.horizonMinutes === selectedMinutes;
          const isCriticalBreach = horizon.horizonMinutes === 15 || horizon.horizonMinutes === 30;

          return (
            <button
              suppressHydrationWarning
              key={horizon.id}
              type="button"
              className={cn("timeline-stop", active && "timeline-stop--active")}
              aria-pressed={active}
              aria-label={horizon.label}
              onClick={() => {
                setIsPlaying(false);
                onSelect(horizon.horizonMinutes);
              }}
              style={{ position: "relative" }}
            >
              <span
                aria-hidden="true"
                style={{
                  background: isCriticalBreach ? "#EF4444" : undefined,
                  boxShadow: isCriticalBreach ? "0 0 0 2px rgba(239, 68, 68, 0.25)" : undefined,
                }}
              />
              {horizon.label}
              {isCriticalBreach && (
                <span
                  aria-hidden="true"
                  title="Predicted Capacity Breach"
                  style={{
                    position: "absolute",
                    top: "-12px",
                    color: "#EF4444",
                    fontSize: "9px",
                    fontWeight: 800,
                  }}
                >
                  ⚠️
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="timeline-summary" style={{ maxWidth: "340px", fontSize: "12px", lineHeight: "1.3" }}>
        {selected.summary}
      </p>
    </section>
  );
}
