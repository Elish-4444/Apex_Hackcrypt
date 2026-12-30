"use client";

import { useState } from "react";
import { ShieldAlert, SlidersHorizontal, Waves, CheckCircle2 } from "lucide-react";
import type { TrafficDashboardSnapshot } from "@/features/traffic/types";
import { trafficApi } from "@/lib/traffic-api";
import { ApprovalBadge, ProvenanceTag, SeverityBadge } from "../ui-helpers";

export function SignalsView({
  snapshot,
  onRefresh,
}: {
  snapshot: TrafficDashboardSnapshot;
  onRefresh: () => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const approveGroup = async (groupId: string) => {
    const item = snapshot.approvals.find((a) => a.targetId === groupId);
    if (!item) return;
    setBusyId(groupId);
    try {
      await trafficApi.decideApproval(item.id, "approve", "Signal Control Desk");
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-[#10B981]" />
            Adaptive Signal Optimisation &amp; Green-Wave Coordination
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Deterministic Webster cycle &amp; green-split proposals with safety bounds and downstream spillover guards.
          </p>
        </div>
        <ProvenanceTag kind="simulated" />
      </div>

      {/* Multi-Intersection Coordination Groups */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {snapshot.coordinationGroups.map((group) => {
          const matchingApr = snapshot.approvals.find((a) => a.targetId === group.id);
          return (
            <div
              key={group.id}
              className="rounded-xl border border-[#27272A] bg-[#111114] p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 font-mono-tech text-[10px] text-[#10B981]">
                    <Waves className="h-3.5 w-3.5" />
                    GREEN WAVE · {group.progressionSpeedKmh} km/h
                  </div>
                  <h3 className="mt-1 text-sm font-bold text-white">{group.name}</h3>
                  <p className="text-[11px] text-[#71717A]">{group.direction}</p>
                </div>
                <ApprovalBadge status={group.approvalStatus} />
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#27272A] bg-[#18181B] p-2.5 text-center">
                <div>
                  <div className="font-mono-tech text-[9px] text-[#71717A]">SHARED CYCLE</div>
                  <div className="font-mono-tech text-sm font-bold text-white">
                    {group.cycleSec}s
                  </div>
                </div>
                <div>
                  <div className="font-mono-tech text-[9px] text-[#71717A]">EST. STOP DROP</div>
                  <div className="font-mono-tech text-sm font-bold text-[#10B981]">
                    -{group.estimatedStopReductionPct}%
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                {group.offsets.map((off) => (
                  <div
                    key={off.intersectionId}
                    className="flex items-center justify-between rounded border border-[#27272A]/80 bg-[#09090B] px-2.5 py-1.5 font-mono-tech text-[10px]"
                  >
                    <span className="text-[#E4E4E7]">
                      {off.code} <span className="text-[#71717A]">({off.congestionPct}%)</span>
                    </span>
                    <span className="text-[#10B981]">offset +{off.offsetSec}s</span>
                  </div>
                ))}
              </div>

              {matchingApr && matchingApr.approvalStatus === "pending_approval" && (
                <button
                  type="button"
                  disabled={busyId === group.id}
                  onClick={() => approveGroup(group.id)}
                  className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 py-2 text-xs font-semibold text-[#34D399] hover:bg-[#10B981]/25"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve Sync Plan (Sim)
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Intersection-Level Signal Timing Matrix */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
        <h3 className="mb-3 text-sm font-semibold text-white">
          Intersection Signal Timing Matrix (Current vs Webster Recommended)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#27272A] font-mono-tech text-[10px] uppercase text-[#71717A]">
              <tr>
                <th className="py-2 pr-3">Intersection</th>
                <th className="py-2 pr-3">V/C</th>
                <th className="py-2 pr-3">Cycle (Cur → Rec)</th>
                <th className="py-2 pr-3">N-S Green Split</th>
                <th className="py-2 pr-3">E-W Green Split</th>
                <th className="py-2 pr-3">Phase Bar</th>
                <th className="py-2">Guard / Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A]/60">
              {snapshot.intersections.map((node) => {
                const sp = node.signalPlan;
                const total = sp.recommendedCycleSec;
                const nsPct = (sp.recommendedNsGreenSec / total) * 100;
                const ewPct = (sp.recommendedEwGreenSec / total) * 100;
                return (
                  <tr key={node.id} className="hover:bg-[#18181B]">
                    <td className="py-3 pr-3">
                      <div className="font-mono-tech text-[11px] font-bold text-white">
                        {node.code}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">{node.name}</div>
                    </td>
                    <td className="py-3 pr-3 font-mono-tech">
                      <span
                        className={
                          node.vcRatio >= 0.9
                            ? "text-[#FF244F] font-bold"
                            : "text-[#E4E4E7]"
                        }
                      >
                        {node.vcRatio.toFixed(2)}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono-tech">
                      {sp.currentCycleSec}s →{" "}
                      <span className="text-[#10B981] font-bold">
                        {sp.recommendedCycleSec}s
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono-tech">
                      {sp.currentNsGreenSec}s → {sp.recommendedNsGreenSec}s{" "}
                      <span
                        className={
                          sp.deltaNsSec >= 0 ? "text-[#10B981]" : "text-[#F59E0B]"
                        }
                      >
                        ({sp.deltaNsSec >= 0 ? `+${sp.deltaNsSec}` : sp.deltaNsSec}s)
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono-tech">
                      {sp.currentEwGreenSec}s → {sp.recommendedEwGreenSec}s
                    </td>
                    <td className="py-3 pr-3 w-40">
                      <div className="flex h-3 w-full overflow-hidden rounded bg-[#27272A]">
                        <div
                          style={{ width: `${nsPct}%` }}
                          className="bg-[#10B981]"
                          title={`N-S Green ${sp.recommendedNsGreenSec}s`}
                        />
                        <div
                          style={{ width: `${ewPct}%` }}
                          className="bg-[#60A5FA]"
                          title={`E-W Green ${sp.recommendedEwGreenSec}s`}
                        />
                        <div className="flex-1 bg-[#F59E0B]" title="Yellow + All-Red" />
                      </div>
                      <div className="mt-0.5 flex justify-between font-mono-tech text-[8px] text-[#71717A]">
                        <span>NS</span>
                        <span>EW</span>
                        <span>CLR</span>
                      </div>
                    </td>
                    <td className="py-3">
                      <div className="flex flex-col gap-1 items-start">
                        <SeverityBadge severity={node.tier} />
                        {sp.spilloverGuardTriggered && (
                          <span className="inline-flex items-center gap-1 font-mono-tech text-[9px] text-[#FBBF24]">
                            <ShieldAlert className="h-3 w-3" /> Spillover Guard
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
