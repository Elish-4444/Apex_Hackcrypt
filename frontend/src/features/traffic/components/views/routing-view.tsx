"use client";

import { Route, ShieldAlert, Info } from "lucide-react";
import type { AntiHerdingPlanResponse } from "@/features/traffic/types";
import { ProvenanceTag } from "../ui-helpers";

export function RoutingView({ plan }: { plan: AntiHerdingPlanResponse | null }) {
  if (!plan) {
    return (
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-8 text-center text-xs text-[#71717A]">
        Loading anti-herding route distribution plan…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Route className="h-5 w-5 text-[#10B981]" />
            Anti-Herding Alternative Routing Engine
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Distributes {plan.totalDivertedVehPerHr.toLocaleString()} veh/hr from{" "}
            <span className="text-white font-medium">{plan.originName}</span> →{" "}
            <span className="text-white font-medium">{plan.destinationName}</span> using capacity-weighted BPR equilibrium splits.
          </p>
        </div>
        <ProvenanceTag kind="simulated" />
      </div>

      {/* Herding Risk Banner */}
      <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 flex items-start gap-3">
        <Info className="h-4 w-4 text-[#FBBF24] shrink-0 mt-0.5" />
        <div className="text-xs text-[#FEF3C7]">
          <strong className="font-semibold">Why not shortest-path only?</strong>{" "}
          {plan.herdingRiskAvoided}
        </div>
      </div>

      {/* Visual Split Bar */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-2.5">
        <div className="font-mono-tech text-[10px] uppercase text-[#71717A]">
          Recommended Traffic Split Allocation (Sums to 100%)
        </div>
        <div className="flex h-7 w-full overflow-hidden rounded-lg border border-[#27272A]">
          {plan.alternatives.map((alt) => (
            <div
              key={alt.routeId}
              style={{
                width: `${alt.recommendedSplitPct}%`,
                backgroundColor:
                  alt.role === "primary_balanced"
                    ? "#10B981"
                    : alt.role === "secondary_alternate"
                      ? "#3B82F6"
                      : "#F59E0B",
              }}
              className="flex items-center justify-center font-mono-tech text-[11px] font-bold text-[#09090B]"
            >
              {alt.recommendedSplitPct}%
            </div>
          ))}
        </div>
      </div>

      {/* Route Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {plan.alternatives.map((alt) => {
          const accent =
            alt.role === "primary_balanced"
              ? "#10B981"
              : alt.role === "secondary_alternate"
                ? "#60A5FA"
                : "#F59E0B";
          return (
            <div
              key={alt.routeId}
              className="rounded-xl border border-[#27272A] bg-[#111114] p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className="font-mono-tech text-[10px] font-bold uppercase"
                    style={{ color: accent }}
                  >
                    {alt.role.replace("_", " ")}
                  </span>
                  <h3 className="mt-1 text-sm font-bold text-white">{alt.label}</h3>
                </div>
                <div
                  className="rounded-lg border px-2.5 py-1 font-mono-tech text-sm font-bold"
                  style={{
                    color: accent,
                    borderColor: `${accent}66`,
                    backgroundColor: `${accent}1A`,
                  }}
                >
                  {alt.recommendedSplitPct}%
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center font-mono-tech text-xs">
                <div className="rounded bg-[#18181B] border border-[#27272A] p-2">
                  <div className="text-[9px] text-[#71717A]">BPR ETA</div>
                  <div className="text-white font-bold">{alt.estimatedTravelTimeMin} min</div>
                </div>
                <div className="rounded bg-[#18181B] border border-[#27272A] p-2">
                  <div className="text-[9px] text-[#71717A]">CAPACITY</div>
                  <div className="text-white font-bold">{alt.capacityVehPerHr} v/h</div>
                </div>
                <div className="rounded bg-[#18181B] border border-[#27272A] p-2">
                  <div className="text-[9px] text-[#71717A]">CURRENT LOAD</div>
                  <div className="text-[#E4E4E7]">{alt.currentDensityPct}%</div>
                </div>
                <div className="rounded bg-[#18181B] border border-[#27272A] p-2">
                  <div className="text-[9px] text-[#71717A]">+30m PRED</div>
                  <div
                    className={
                      alt.predicted30mPct >= 85 ? "text-[#FF244F] font-bold" : "text-[#10B981]"
                    }
                  >
                    {alt.predicted30mPct}%
                  </div>
                </div>
              </div>

              {alt.emergencyCorridorConflict && (
                <div className="flex items-center gap-1.5 rounded-lg border border-[#FF244F]/40 bg-[#FF244F]/10 px-2.5 py-1.5 text-[10px] text-[#FF6B86]">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  Emergency corridor preserved — general inflow throttled.
                </div>
              )}

              <p className="text-xs leading-relaxed text-[#A1A1AA]">{alt.explanation}</p>

              <div className="mt-auto flex flex-wrap gap-1 pt-2 border-t border-[#27272A]">
                {alt.corridorNames.map((n) => (
                  <span
                    key={n}
                    className="rounded bg-[#09090B] border border-[#27272A] px-2 py-0.5 font-mono-tech text-[9px] text-[#71717A]"
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
