"use client";

import { BarChart3, Lock, Info } from "lucide-react";
import type {
  AuditTrailResponse,
  TrafficDashboardSnapshot,
} from "@/features/traffic/types";
import { ProvenanceTag } from "../ui-helpers";

export function AnalyticsView({
  snapshot,
  auditTrail,
}: {
  snapshot: TrafficDashboardSnapshot;
  auditTrail: AuditTrailResponse | null;
}) {
  const series = snapshot.historicalSeries;
  const width = 680;
  const height = 210;
  const padX = 42;
  const padY = 24;

  const toX = (idx: number) =>
    padX + (idx / Math.max(1, series.length - 1)) * (width - padX * 2);
  const toY = (val: number) =>
    height - padY - (val / 100) * (height - padY * 2);

  const histPath = series
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(i)},${toY(p.historicalPct)}`)
    .join(" ");

  const curPts = series
    .map((p, i) => (p.currentPct !== null ? `${toX(i)},${toY(p.currentPct)}` : null))
    .filter(Boolean)
    .join(" L");

  const predPts = series
    .map((p, i) => (p.predictedPct !== null ? `${toX(i)},${toY(p.predictedPct)}` : null))
    .filter(Boolean)
    .join(" L");

  // Incident breakdown by category
  const counts: Record<string, number> = {};
  for (const inc of snapshot.incidents) {
    counts[inc.category] = (counts[inc.category] ?? 0) + 1;
  }

  const bm = snapshot.benchmarkReference;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#10B981]" />
            Analytics, Trends &amp; Credibility Report
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Distinguishes historical baseline, current simulated state, short-horizon predictions, and external published benchmarks.
          </p>
        </div>
        <ProvenanceTag kind="simulated" />
      </div>

      {/* Current vs Predicted vs Historical SVG Chart */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-white">
            Congestion Trajectory: Historical vs Current vs Predicted (%)
          </h3>
          <div className="flex items-center gap-4 font-mono-tech text-[10px]">
            <span className="flex items-center gap-1.5 text-[#71717A]">
              <i className="h-0.5 w-3 bg-[#71717A]" /> Historical
            </span>
            <span className="flex items-center gap-1.5 text-[#10B981]">
              <i className="h-0.5 w-3 bg-[#10B981]" /> Current (Sim)
            </span>
            <span className="flex items-center gap-1.5 text-[#FF244F]">
              <i className="h-0.5 w-3 bg-[#FF244F]" /> Predicted
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Traffic congestion historical, current, and predicted trend chart"
        >
          {[25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line
                x1={padX}
                x2={width - padX}
                y1={toY(v)}
                y2={toY(v)}
                stroke="#27272A"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 8}
                y={toY(v) + 3}
                textAnchor="end"
                fill="#71717A"
                fontSize="9"
                fontFamily="Space Mono, monospace"
              >
                {v}%
              </text>
            </g>
          ))}
          <path d={histPath} fill="none" stroke="#71717A" strokeWidth="2" strokeDasharray="4 4" />
          {curPts && <path d={`M${curPts}`} fill="none" stroke="#10B981" strokeWidth="2.5" />}
          {predPts && <path d={`M${predPts}`} fill="none" stroke="#FF244F" strokeWidth="2.5" />}
          {series.map((p, i) => (
            <text
              key={p.time}
              x={toX(i)}
              y={height - 6}
              textAnchor="middle"
              fill="#71717A"
              fontSize="9"
              fontFamily="Space Mono, monospace"
            >
              {p.time}
            </text>
          ))}
        </svg>
      </div>

      {/* Benchmark Reference + Incident Breakdown */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              External Published Benchmark ({bm.city})
            </h3>
            <span className="rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2 py-0.5 font-mono-tech text-[9px] uppercase text-[#FBBF24]">
              External Reference
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 font-mono-tech text-center">
            <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-3">
              <div className="text-[9px] text-[#71717A]">CONGESTION</div>
              <div className="text-lg font-bold text-white">{bm.avgCongestionLevelPct}%</div>
            </div>
            <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-3">
              <div className="text-[9px] text-[#71717A]">TIME LOST / YR</div>
              <div className="text-lg font-bold text-[#FF244F]">
                {bm.annualRushHourTimeLostHours}h
              </div>
            </div>
            <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-3">
              <div className="text-[9px] text-[#71717A]">PM AVG SPEED</div>
              <div className="text-lg font-bold text-[#F59E0B]">
                {bm.eveningRushHourAvgSpeedKmh} km/h
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-[#27272A] bg-[#09090B] p-2.5 text-[11px] text-[#A1A1AA]">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#71717A]" />
            <span>
              Source: {bm.source}. {bm.disclaimer}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-3">
          <h3 className="text-sm font-semibold text-white">Incident Breakdown by Category</h3>
          <div className="space-y-2.5">
            {Object.entries(counts).map(([cat, count]) => (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between font-mono-tech text-[10px]">
                  <span className="uppercase text-[#E4E4E7]">{cat.replace("_", " ")}</span>
                  <span className="text-[#10B981]">{count}</span>
                </div>
                <div className="h-2 w-full rounded bg-[#27272A] overflow-hidden">
                  <div
                    className="h-full bg-[#FF244F]"
                    style={{
                      width: `${Math.min(100, (count / Math.max(1, snapshot.incidents.length)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-[#27272A] flex items-center justify-between font-mono-tech text-[10px]">
            <span className="flex items-center gap-1.5 text-[#A1A1AA]">
              <Lock className="h-3.5 w-3.5 text-[#10B981]" />
              SHA-256 Audit Ledger Integrity
            </span>
            <span className="text-[#10B981] font-bold">
              {auditTrail?.chainValid ? "VERIFIED" : "CHECKING"} ({auditTrail?.eventCount ?? 0} events)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
