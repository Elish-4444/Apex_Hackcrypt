"use client";

import { useEffect, useState } from "react";
import { Database, Save, ShieldCheck } from "lucide-react";
import type {
  SafetyConstraintsConfig,
  TrafficDashboardSnapshot,
} from "@/features/traffic/types";
import { trafficApi } from "@/lib/traffic-api";
import { ProvenanceTag } from "../ui-helpers";

export function SettingsView({
  snapshot,
  onRefresh,
}: {
  snapshot: TrafficDashboardSnapshot;
  onRefresh: () => Promise<void>;
}) {
  const [cfg, setCfg] = useState<SafetyConstraintsConfig>({
    minGreenSec: 15,
    maxGreenSec: 90,
    yellowSec: 4,
    allRedSec: 2,
    downstreamSpilloverCapPct: 85,
  });
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    trafficApi.getSafetyConstraints().then(setCfg).catch(() => {});
  }, []);

  const handleSave = async () => {
    const updated = await trafficApi.updateSafetyConstraints(cfg);
    setCfg(updated);
    setSavedMsg("Safety constraints saved and logged to SHA-256 audit ledger.");
    await onRefresh();
    setTimeout(() => setSavedMsg(null), 3500);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Database className="h-5 w-5 text-[#10B981]" />
            Settings, Data Source Health &amp; MVP Scope
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Transparent integration health across all 10 PS-03 traffic data source categories. Simulated feeds are never labeled as live.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-1 font-mono-tech text-[10px] font-bold text-[#FBBF24]">
          SIMULATION MODE: ON
        </span>
      </div>

      {/* Data Source Health Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {snapshot.sourceHealth.map((src) => {
          const statusColor =
            src.status === "healthy"
              ? "#10B981"
              : src.status === "simulated_active"
                ? "#F59E0B"
                : "#71717A";
          return (
            <div
              key={src.sourceId}
              className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono-tech text-[10px] uppercase text-[#71717A]">
                    {src.category}
                  </div>
                  <h3 className="text-xs font-bold text-white mt-0.5">{src.provider}</h3>
                </div>
                <ProvenanceTag kind={src.classification} />
              </div>
              <div className="flex items-center justify-between font-mono-tech text-[10px]">
                <span style={{ color: statusColor }} className="uppercase font-bold">
                  ● {src.status.replace("_", " ")}
                </span>
                <span className="text-[#A1A1AA]">{src.freshnessLabel}</span>
              </div>
              <div className="text-[11px] text-[#A1A1AA]">
                {src.coverage} · {src.recordsPerMin} rec/min
              </div>
              <div className="rounded bg-[#09090B] border border-[#27272A] px-2.5 py-1.5 text-[10px] text-[#71717A]">
                {src.limitation}
              </div>
            </div>
          );
        })}
      </div>

      {/* Safety Constraints Config */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            Deterministic Signal Safety Constraints
          </h3>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#10B981] px-4 py-1.5 text-xs font-bold text-[#052e16] hover:bg-[#34D399]"
          >
            <Save className="h-3.5 w-3.5" /> Save Constraints
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { key: "minGreenSec", label: "Min Green (s)", min: 10, max: 45 },
            { key: "maxGreenSec", label: "Max Green (s)", min: 45, max: 120 },
            { key: "yellowSec", label: "Yellow (s)", min: 3, max: 6 },
            { key: "allRedSec", label: "All-Red (s)", min: 1, max: 5 },
            { key: "downstreamSpilloverCapPct", label: "Spillover Cap (%)", min: 60, max: 98 },
          ].map((f) => (
            <label key={f.key} className="block space-y-1">
              <span className="font-mono-tech text-[10px] uppercase text-[#71717A]">
                {f.label}
              </span>
              <input
                type="number"
                min={f.min}
                max={f.max}
                value={cfg[f.key as keyof SafetyConstraintsConfig]}
                onChange={(e) =>
                  setCfg((prev) => ({
                    ...prev,
                    [f.key]: Number(e.target.value),
                  }))
                }
                className="w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 font-mono-tech text-xs text-white"
              />
            </label>
          ))}
        </div>
        {savedMsg && (
          <div className="font-mono-tech text-[11px] text-[#34D399]">{savedMsg}</div>
        )}
      </div>

      {/* MVP vs Production Table */}
      <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
        <h3 className="text-sm font-semibold text-white mb-3">
          24-Hour Hackathon MVP vs Production-Scale Architecture
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#27272A] font-mono-tech text-[10px] uppercase text-[#71717A]">
              <tr>
                <th className="py-2 pr-4">Layer</th>
                <th className="py-2 pr-4">Hackathon MVP (Active Here)</th>
                <th className="py-2">Production-Scale Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A]/60 text-[#E4E4E7]">
              <tr>
                <td className="py-2 pr-4 font-medium">Data Bus</td>
                <td className="py-2 pr-4 text-[#10B981]">FastAPI REST + Normalised Connectors</td>
                <td className="py-2 text-[#A1A1AA]">Apache Kafka / Redpanda Streaming</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Storage</td>
                <td className="py-2 pr-4 text-[#10B981]">Runtime State / SQLite (+ optional Supabase)</td>
                <td className="py-2 text-[#A1A1AA]">PostgreSQL + TimescaleDB Hypertables</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">CV / Sensors</td>
                <td className="py-2 pr-4 text-[#10B981]">Simulated CCTV/GPS/SUMO + Open-Meteo</td>
                <td className="py-2 text-[#A1A1AA]">Live RTSP + YOLOv8 GPU + V2X RSU</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Optimiser</td>
                <td className="py-2 pr-4 text-[#10B981]">Deterministic BPR, Webster &amp; Anti-Herding</td>
                <td className="py-2 text-[#A1A1AA]">Google OR-Tools MILP + Constrained RL</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 font-medium">Actuation</td>
                <td className="py-2 pr-4 text-[#10B981]">Human-Approved Simulated + SHA-256 Audit</td>
                <td className="py-2 text-[#A1A1AA]">Authenticated ATCS / NTCIP Controllers</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
