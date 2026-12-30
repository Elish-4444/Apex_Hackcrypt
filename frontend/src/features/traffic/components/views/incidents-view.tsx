"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Plus, ShieldCheck } from "lucide-react";
import type {
  IncidentCategory,
  Severity,
  TrafficDashboardSnapshot,
} from "@/features/traffic/types";
import { trafficApi } from "@/lib/traffic-api";
import { ProvenanceTag, SeverityBadge } from "../ui-helpers";

export function IncidentsView({
  snapshot,
  onRefresh,
}: {
  snapshot: TrafficDashboardSnapshot;
  onRefresh: () => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState<IncidentCategory>("accident");
  const [severity, setSeverity] = useState<Severity>("warning");
  const [intersectionId, setIntersectionId] = useState(snapshot.intersections[0]?.id ?? "");

  const filtered = snapshot.incidents.filter((inc) => {
    if (statusFilter !== "all" && inc.status !== statusFilter) return false;
    if (severityFilter !== "all" && inc.severity !== severityFilter) return false;
    return true;
  });

  const handleAction = async (
    id: string,
    action: "acknowledge" | "mitigate" | "resolve"
  ) => {
    setBusyId(id);
    try {
      await trafficApi.updateIncident(id, action, "Insp. A. Deshmukh", `Updated via Console`);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    setBusyId("create");
    try {
      await trafficApi.createIncident({
        title: title.trim(),
        location: location.trim(),
        category,
        severity,
        intersectionId: intersectionId || undefined,
      });
      setTitle("");
      setLocation("");
      setShowCreate(false);
      await onRefresh();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-[#FF244F]" />
            Central Incident Management
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Review detected accidents, stoppages, closures, and congestion spikes. All actions are logged to the SHA-256 audit chain.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ProvenanceTag kind="simulated" />
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF244F] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#e11d48]"
          >
            <Plus className="h-3.5 w-3.5" />
            Report Incident
          </button>
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-[#3F3F46] bg-[#111114] p-4 grid grid-cols-1 md:grid-cols-5 gap-3"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Incident title (e.g. Stalled bus blocking left lane)"
            required
            className="md:col-span-2 rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-white outline-none focus:border-[#FF244F]"
          />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location description"
            required
            className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-white outline-none focus:border-[#FF244F]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as IncidentCategory)}
            className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-white"
          >
            <option value="accident">Accident</option>
            <option value="sudden_stoppage">Sudden Stoppage</option>
            <option value="blocked_road">Blocked Road</option>
            <option value="road_closure">Road Closure</option>
            <option value="construction">Construction</option>
            <option value="congestion_spike">Congestion Spike</option>
            <option value="abnormal_density">Abnormal Density</option>
          </select>
          <div className="flex gap-2">
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as Severity)}
              className="flex-1 rounded-lg border border-[#27272A] bg-[#18181B] px-2 py-2 text-xs text-white"
            >
              <option value="critical">Critical</option>
              <option value="warning">Warning</option>
              <option value="watch">Watch</option>
            </select>
            <button
              type="submit"
              disabled={busyId === "create"}
              className="rounded-lg bg-[#10B981] px-4 py-2 text-xs font-bold text-[#052e16] hover:bg-[#34D399]"
            >
              Save
            </button>
          </div>
          <div className="md:col-span-5 flex items-center gap-2 text-[11px] text-[#A1A1AA]">
            <span>Nearest intersection:</span>
            <select
              value={intersectionId}
              onChange={(e) => setIntersectionId(e.target.value)}
              className="rounded border border-[#27272A] bg-[#18181B] px-2 py-1 text-xs text-white"
            >
              {snapshot.intersections.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.code} — {n.name}
                </option>
              ))}
            </select>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        {["all", "detected", "acknowledged", "mitigating", "resolved"].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className={`rounded-md border px-3 py-1 font-mono-tech text-[10px] uppercase transition ${
              statusFilter === s
                ? "border-[#10B981] bg-[#10B981]/15 text-[#34D399]"
                : "border-[#27272A] bg-[#111114] text-[#A1A1AA] hover:text-white"
            }`}
          >
            {s}
          </button>
        ))}
        <div className="mx-2 h-4 w-px bg-[#27272A]" />
        {["all", "critical", "warning", "watch"].map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => setSeverityFilter(sev)}
            className={`rounded-md border px-3 py-1 font-mono-tech text-[10px] uppercase transition ${
              severityFilter === sev
                ? "border-[#FF244F] bg-[#FF244F]/15 text-[#FF6B86]"
                : "border-[#27272A] bg-[#111114] text-[#A1A1AA] hover:text-white"
            }`}
          >
            {sev}
          </button>
        ))}
      </div>

      {/* Incident List */}
      <div className="space-y-3">
        {filtered.map((inc) => (
          <div
            key={inc.id}
            className="rounded-xl border border-[#27272A] bg-[#111114] p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
          >
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-tech text-[11px] font-bold text-[#10B981]">
                  {inc.id}
                </span>
                <SeverityBadge severity={inc.severity} />
                <span className="rounded border border-[#27272A] bg-[#18181B] px-2 py-0.5 font-mono-tech text-[9px] uppercase text-[#A1A1AA]">
                  {inc.category.replace("_", " ")}
                </span>
                <span className="rounded border border-[#3F3F46] px-2 py-0.5 font-mono-tech text-[9px] uppercase text-white">
                  {inc.status}
                </span>
                <span className="font-mono-tech text-[10px] text-[#71717A]">
                  conf {Math.round(inc.confidence * 100)}%
                </span>
              </div>
              <h3 className="text-sm font-semibold text-white">{inc.title}</h3>
              <p className="text-xs text-[#A1A1AA]">
                {inc.location} · Detected {new Date(inc.detectedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })} IST
              </p>
              <div className="rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-[11px] text-[#E4E4E7]">
                <span className="font-mono-tech text-[10px] uppercase text-[#10B981] mr-2">
                  Recommended:
                </span>
                {inc.recommendedResponse}
              </div>
            </div>

            <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
              {inc.status === "detected" && (
                <button
                  type="button"
                  disabled={busyId === inc.id}
                  onClick={() => handleAction(inc.id, "acknowledge")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#F59E0B]/50 bg-[#F59E0B]/15 px-3 py-1.5 text-xs font-semibold text-[#FBBF24] hover:bg-[#F59E0B]/25"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Acknowledge
                </button>
              )}
              {(inc.status === "detected" || inc.status === "acknowledged") && (
                <button
                  type="button"
                  disabled={busyId === inc.id}
                  onClick={() => handleAction(inc.id, "mitigate")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#60A5FA]/50 bg-[#60A5FA]/15 px-3 py-1.5 text-xs font-semibold text-[#93C5FD] hover:bg-[#60A5FA]/25"
                >
                  Mark Mitigating
                </button>
              )}
              {inc.status !== "resolved" && (
                <button
                  type="button"
                  disabled={busyId === inc.id}
                  onClick={() => handleAction(inc.id, "resolve")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#10B981]/50 bg-[#10B981]/15 px-3 py-1.5 text-xs font-semibold text-[#34D399] hover:bg-[#10B981]/25"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                </button>
              )}
              {inc.acknowledgedBy && (
                <span className="text-center font-mono-tech text-[9px] text-[#71717A]">
                  by {inc.acknowledgedBy}
                </span>
              )}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="rounded-xl border border-[#27272A] bg-[#111114] p-8 text-center text-xs text-[#71717A]">
            No incidents match the selected filters.
          </div>
        )}
      </div>
    </div>
  );
}
