"use client";

import { AlertTriangle, ArrowUpRight, ShieldCheck, Siren, Activity } from "lucide-react";
import type {
  AntiHerdingPlanResponse,
  TrafficDashboardSnapshot,
  TrafficNavView,
} from "@/features/traffic/types";
import { TrafficOperationalMap } from "../traffic-map";
import { ApprovalBadge, KpiCard, ProvenanceTag, SeverityBadge } from "../ui-helpers";

export function OverviewView({
  snapshot,
  antiHerdingPlan,
  onNavigate,
}: {
  snapshot: TrafficDashboardSnapshot;
  antiHerdingPlan: AntiHerdingPlanResponse | null;
  onNavigate: (view: TrafficNavView) => void;
}) {
  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <KpiCard
          label="Network Congestion"
          value={`${snapshot.overallCongestionPct}%`}
          sub={`Avg speed ${snapshot.avgNetworkSpeedKmh} km/h`}
          accent={snapshot.overallCongestionPct >= 75 ? "#FF244F" : "#F59E0B"}
          motif={snapshot.overallCongestionPct >= 75 ? "□" : "△"}
        />
        <KpiCard
          label="+30m Predicted Peak"
          value={`${snapshot.predictedPeak30mPct}%`}
          sub="Flow propagation model"
          accent="#FF244F"
          motif="△"
        />
        <KpiCard
          label="Active Incidents"
          value={snapshot.activeIncidentsCount}
          sub={`${snapshot.criticalIntersectionsCount} critical nodes`}
          accent="#F59E0B"
          motif="△"
        />
        <KpiCard
          label="Emergency Units"
          value={snapshot.activeEmergencyCount}
          sub="Multi-node corridor ready"
          accent="#10B981"
          motif="○"
        />
        <KpiCard
          label="Coordinated Waves"
          value={snapshot.corridorsCoordinatedCount}
          sub="10 linked intersections"
          accent="#10B981"
          motif="○"
        />
        <KpiCard
          label="Pending Human Gate"
          value={snapshot.pendingApprovalsCount}
          sub="L2 Autonomy enforced"
          accent={snapshot.pendingApprovalsCount > 0 ? "#FF244F" : "#10B981"}
          motif="□"
        />
      </div>

      {/* Main Split: Embedded Traffic Map + Operational Alerts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#10B981]" />
              Mumbai Arterial Operating Picture (WEH · BKC · Dadar · Sion · Kurla)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("map")}
              className="inline-flex items-center gap-1 font-mono-tech text-[10px] text-[#10B981] hover:underline"
            >
              FULL MAP <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
          <TrafficOperationalMap
            compact
            intersections={snapshot.intersections}
            corridors={snapshot.corridors}
            incidents={snapshot.incidents}
            emergencyUnits={snapshot.emergencyUnits}
            antiHerdingPlan={antiHerdingPlan}
            onOpenFullMap={() => onNavigate("map")}
          />
        </div>

        {/* Alerts & Priority Gate Feed */}
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 flex flex-col">
          <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#FF244F]" />
              Operational Alerts
            </h2>
            <ProvenanceTag kind="simulated" />
          </div>
          <div className="mt-3 space-y-2.5 overflow-y-auto max-h-[340px] pr-1">
            {snapshot.alerts.map((alert) => (
              <div
                key={alert.id}
                className="rounded-lg border border-[#27272A] bg-[#18181B] p-3 transition hover:border-[#3F3F46]"
              >
                <div className="flex items-center justify-between gap-2">
                  <SeverityBadge severity={alert.severity} />
                  <span className="font-mono-tech text-[9px] text-[#71717A]">{alert.motif}</span>
                </div>
                <div className="mt-1.5 text-xs font-semibold text-white">{alert.title}</div>
                <div className="mt-0.5 text-[11px] text-[#A1A1AA]">{alert.detail}</div>
              </div>
            ))}
          </div>
          <div className="mt-auto pt-3 border-t border-[#27272A] flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate("corridors")}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10B981] hover:underline"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Review Approval Queue ({snapshot.pendingApprovalsCount})
            </button>
            <button
              type="button"
              onClick={() => onNavigate("simulation")}
              className="font-mono-tech text-[10px] text-[#A1A1AA] hover:text-white"
            >
              SIM LAB →
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: Emergency Corridors + Intersection Quick Table */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Siren className="h-4 w-4 text-[#10B981]" />
              Active Emergency Priority Corridors
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("corridors")}
              className="font-mono-tech text-[10px] text-[#A1A1AA] hover:text-white"
            >
              MANAGE →
            </button>
          </div>
          <div className="space-y-2.5">
            {snapshot.emergencyUnits.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs font-bold text-white">
                      {u.callsign}
                    </span>
                    <ApprovalBadge status={u.approvalStatus} />
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#A1A1AA]">
                    {u.originName} → {u.destinationHospital}
                  </div>
                </div>
                <div className="text-right font-mono-tech">
                  <div className="text-xs font-bold text-[#10B981]">
                    -{u.etaSavedMin} min saved
                  </div>
                  <div className="text-[10px] text-[#71717A]">
                    {u.baselineEtaMin}m → {u.corridorEtaMin}m
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-white">
              Critical &amp; Monitored Intersections
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("signals")}
              className="font-mono-tech text-[10px] text-[#A1A1AA] hover:text-white"
            >
              SIGNAL PLAN →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#27272A] font-mono-tech text-[10px] uppercase text-[#71717A]">
                <tr>
                  <th className="py-2 pr-3">Node</th>
                  <th className="py-2 pr-3">Load</th>
                  <th className="py-2 pr-3">+30m</th>
                  <th className="py-2 pr-3">TCPI</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#27272A]/60">
                {snapshot.intersections.slice(0, 5).map((node) => (
                  <tr key={node.id} className="hover:bg-[#18181B]">
                    <td className="py-2 pr-3">
                      <span className="font-mono-tech text-[11px] font-bold text-white">
                        {node.code}
                      </span>{" "}
                      <span className="text-[#A1A1AA] text-[11px]">{node.name}</span>
                    </td>
                    <td className="py-2 pr-3 font-mono-tech">{node.congestionPct}%</td>
                    <td className="py-2 pr-3 font-mono-tech text-[#FF244F]">
                      {node.predicted30mPct}%
                    </td>
                    <td className="py-2 pr-3 font-mono-tech">{node.tcpi}</td>
                    <td className="py-2">
                      <SeverityBadge severity={node.tier} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Decision Workflow Banner */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono-tech text-[10px] tracking-wider text-[#A1A1AA]">
          <span className="text-[#10B981] font-bold">WORKFLOW:</span>{" "}
          DATA → PREDICT → EXPLAIN → SIMULATE →{" "}
          <span className="text-[#FF244F] font-bold">HUMAN APPROVAL</span> → ACT (SIM) → VERIFY
        </div>
        <div className="font-mono-tech text-[10px] text-[#71717A]">
          Cognition:{" "}
          <span className="text-white">
            {snapshot.aiCognitionMode === "dual_cognition_llm"
              ? "Dual-Cognition (Deterministic + LLM)"
              : "Deterministic Fast Path (Zero LLM)"}
          </span>
        </div>
      </div>
    </div>
  );
}
