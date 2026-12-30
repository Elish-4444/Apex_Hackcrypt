"use client";

import { useState } from "react";
import { CheckCircle2, Lock, ShieldCheck, Siren, XCircle } from "lucide-react";
import type {
  AuditTrailResponse,
  TrafficDashboardSnapshot,
} from "@/features/traffic/types";
import { trafficApi } from "@/lib/traffic-api";
import { ApprovalBadge, ProvenanceTag } from "../ui-helpers";

export function CorridorsView({
  snapshot,
  auditTrail,
  onRefresh,
}: {
  snapshot: TrafficDashboardSnapshot;
  auditTrail: AuditTrailResponse | null;
  onRefresh: () => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [operatorName, setOperatorName] = useState("ACP Traffic Control");

  const handleDecision = async (
    id: string,
    decision: "approve" | "reject" | "verify"
  ) => {
    setBusyId(id);
    try {
      await trafficApi.decideApproval(
        id,
        decision,
        operatorName.trim() || "Chief Traffic Controller",
        `Decision recorded via VANTAGE Approval Gate (${decision})`
      );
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
            <Siren className="h-5 w-5 text-[#10B981]" />
            Emergency Corridors &amp; Human-in-the-Loop Approval Gate
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Explicit operator approval is enforced before any simulated emergency pre-emption or signal actuation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="font-mono-tech text-[10px] text-[#71717A]">
            OPERATOR:
            <input
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="ml-2 rounded border border-[#27272A] bg-[#18181B] px-2 py-1 text-xs text-white"
            />
          </label>
          <ProvenanceTag kind="simulated" />
        </div>
      </div>

      {/* Emergency Units */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {snapshot.emergencyUnits.map((unit) => (
          <div
            key={unit.id}
            className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono-tech text-[10px] uppercase text-[#10B981]">
                  {unit.vehicleType.replace("_", " ")} · {unit.id}
                </div>
                <h3 className="text-sm font-bold text-white">{unit.callsign}</h3>
              </div>
              <ApprovalBadge status={unit.approvalStatus} />
            </div>

            <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-2.5 text-xs space-y-1">
              <div className="text-[#A1A1AA]">
                <span className="text-[#71717A]">From:</span> {unit.originName}
              </div>
              <div className="text-white font-medium">
                <span className="text-[#71717A]">To:</span> {unit.destinationHospital}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono-tech">
              <div className="rounded bg-[#09090B] py-1.5 border border-[#27272A]">
                <div className="text-[9px] text-[#71717A]">BASE</div>
                <div className="text-xs text-[#E4E4E7]">{unit.baselineEtaMin}m</div>
              </div>
              <div className="rounded bg-[#09090B] py-1.5 border border-[#27272A]">
                <div className="text-[9px] text-[#71717A]">CORRIDOR</div>
                <div className="text-xs font-bold text-[#10B981]">{unit.corridorEtaMin}m</div>
              </div>
              <div className="rounded bg-[#09090B] py-1.5 border border-[#27272A]">
                <div className="text-[9px] text-[#71717A]">SAVED</div>
                <div className="text-xs font-bold text-[#10B981]">-{unit.etaSavedMin}m</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {unit.intersectionsInPath.map((iid) => {
                const node = snapshot.intersections.find((x) => x.id === iid);
                return (
                  <span
                    key={iid}
                    className="rounded border border-[#27272A] bg-[#18181B] px-1.5 py-0.5 font-mono-tech text-[9px] text-[#A1A1AA]"
                  >
                    {node?.code ?? iid}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Human Approval Queue */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-[#27272A] pb-3">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#FF244F]" />
            L2 Autonomy Human Approval Queue
          </h3>
          <span className="font-mono-tech text-[10px] text-[#71717A]">
            {snapshot.pendingApprovalsCount} pending sign-off
          </span>
        </div>

        <div className="space-y-3">
          {snapshot.approvals.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-[#27272A] bg-[#18181B] p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tech text-[10px] font-bold text-[#A1A1AA]">
                    {item.id}
                  </span>
                  <ApprovalBadge status={item.approvalStatus} />
                  <span className="rounded border border-[#3F3F46] px-1.5 py-0.5 font-mono-tech text-[9px] uppercase text-[#A1A1AA]">
                    {item.kind.replace("_", " ")}
                  </span>
                  <span className="font-mono-tech text-[10px] text-[#71717A]">
                    conf {Math.round(item.confidence * 100)}%
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                <p className="text-xs text-[#A1A1AA]">{item.reason}</p>
                <p className="text-xs text-[#10B981]">Outcome: {item.predictedOutcome}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {item.safetyConstraints.map((sc) => (
                    <span
                      key={sc}
                      className="rounded bg-[#09090B] border border-[#27272A] px-2 py-0.5 font-mono-tech text-[9px] text-[#A1A1AA]"
                    >
                      {sc}
                    </span>
                  ))}
                </div>
                {item.auditHash && (
                  <div className="flex items-center gap-1.5 font-mono-tech text-[9px] text-[#34D399] pt-1">
                    <Lock className="h-3 w-3" />
                    SHA-256: {item.auditHash.slice(0, 28)}… (by {item.decidedBy})
                  </div>
                )}
              </div>

              <div className="flex gap-2 shrink-0">
                {item.approvalStatus === "pending_approval" && (
                  <>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleDecision(item.id, "approve")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-2 text-xs font-bold text-[#052e16] hover:bg-[#34D399]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve (Sim)
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleDecision(item.id, "reject")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF244F]/50 bg-[#FF244F]/15 px-3.5 py-2 text-xs font-semibold text-[#FF6B86] hover:bg-[#FF244F]/25"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}
                {item.approvalStatus === "approved" && (
                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleDecision(item.id, "verify")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#10B981]/60 bg-[#10B981]/20 px-4 py-2 text-xs font-semibold text-[#6EE7B7]"
                  >
                    Mark Verified
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Ledger Preview */}
      {auditTrail && auditTrail.events.length > 0 && (
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-white">Recent SHA-256 Audit Ledger Events</h3>
            <span className="font-mono-tech text-[10px] text-[#10B981]">
              Chain Valid: {auditTrail.chainValid ? "YES" : "NO"} · {auditTrail.eventCount} events
            </span>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto font-mono-tech text-[10px]">
            {auditTrail.events.slice(0, 8).map((ev) => (
              <div
                key={ev.sequence}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#27272A] bg-[#09090B] px-3 py-1.5"
              >
                <span className="text-white">
                  #{ev.sequence} {ev.action}
                </span>
                <span className="text-[#A1A1AA]">{ev.actor}</span>
                <span className="text-[#10B981]">{ev.current_hash.slice(0, 18)}…</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
