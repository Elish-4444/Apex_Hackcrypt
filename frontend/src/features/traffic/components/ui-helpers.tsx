"use client";

import type { ApprovalStatus, Severity } from "@/features/traffic/types";

export const SEVERITY_META: Record<
  Severity,
  { label: string; motif: string; color: string; bg: string; border: string }
> = {
  normal: {
    label: "Clear",
    motif: "○",
    color: "#10B981",
    bg: "rgba(16, 185, 129, 0.12)",
    border: "rgba(16, 185, 129, 0.35)",
  },
  watch: {
    label: "Watch",
    motif: "○",
    color: "#60A5FA",
    bg: "rgba(96, 165, 250, 0.12)",
    border: "rgba(96, 165, 250, 0.35)",
  },
  warning: {
    label: "Warning",
    motif: "△",
    color: "#F59E0B",
    bg: "rgba(245, 158, 11, 0.12)",
    border: "rgba(245, 158, 11, 0.35)",
  },
  critical: {
    label: "Critical",
    motif: "□",
    color: "#FF244F",
    bg: "rgba(255, 36, 79, 0.14)",
    border: "rgba(255, 36, 79, 0.42)",
  },
};

export function SeverityBadge({ severity, label }: { severity: Severity; label?: string }) {
  const m = SEVERITY_META[severity];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider"
      style={{ color: m.color, backgroundColor: m.bg, borderColor: m.border }}
    >
      <span>{m.motif}</span>
      <span>{label ?? m.label}</span>
    </span>
  );
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  const map: Record<ApprovalStatus, { label: string; cls: string }> = {
    pending_approval: {
      label: "Pending Approval",
      cls: "border-[#F59E0B]/40 bg-[#F59E0B]/12 text-[#FBBF24]",
    },
    approved: {
      label: "Approved (Sim)",
      cls: "border-[#10B981]/40 bg-[#10B981]/12 text-[#34D399]",
    },
    executed_simulated: {
      label: "Executed (Sim)",
      cls: "border-[#10B981]/40 bg-[#10B981]/12 text-[#34D399]",
    },
    verified: {
      label: "Verified",
      cls: "border-[#10B981]/60 bg-[#10B981]/20 text-[#6EE7B7]",
    },
    rejected: {
      label: "Rejected",
      cls: "border-[#FF244F]/40 bg-[#FF244F]/12 text-[#FF6B86]",
    },
  };
  const cfg = map[status];
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 font-mono-tech text-[10px] font-bold uppercase tracking-wider ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
}

export function ProvenanceTag({ kind = "simulated" }: { kind?: string }) {
  const isLive = kind === "near_realtime";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono-tech text-[9px] uppercase tracking-wider ${
        isLive
          ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#34D399]"
          : "border-[#3F3F46] bg-[#18181B] text-[#A1A1AA]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-[#10B981]" : "bg-[#F59E0B]"}`}
      />
      {isLive ? "Near-Realtime" : "Simulated"}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  accent = "#F4F4F5",
  motif = "○",
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  motif?: string;
}) {
  return (
    <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between text-[11px] font-medium text-[#A1A1AA]">
        <span className="uppercase tracking-wider font-mono-tech text-[10px]">{label}</span>
        <span style={{ color: accent }} className="font-mono-tech text-xs">
          {motif}
        </span>
      </div>
      <div className="mt-2.5 text-2xl font-bold tracking-tight" style={{ color: accent }}>
        {value}
      </div>
      {sub && <div className="mt-1 font-mono-tech text-[10px] text-[#71717A]">{sub}</div>}
    </div>
  );
}
