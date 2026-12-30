"use client";

import { useState } from "react";
import { FlaskConical, Play, ShieldAlert, ShieldCheck } from "lucide-react";
import type {
  InterventionType,
  SimulationRunResponse,
  TrafficDashboardSnapshot,
} from "@/features/traffic/types";
import { trafficApi } from "@/lib/traffic-api";
import { ProvenanceTag } from "../ui-helpers";

export function SimulationView({
  snapshot,
}: {
  snapshot: TrafficDashboardSnapshot;
}) {
  const [interventionType, setInterventionType] =
    useState<InterventionType>("anti_herding_reroute");
  const [targetIntersectionId, setTargetIntersectionId] = useState(
    snapshot.intersections[0]?.id ?? ""
  );
  const [targetCorridorId, setTargetCorridorId] = useState(
    snapshot.corridors[1]?.id ?? ""
  );
  const [greenDeltaSec, setGreenDeltaSec] = useState(12);
  const [demandMultiplier, setDemandMultiplier] = useState(1.0);
  const [rerouteSplitPct, setRerouteSplitPct] = useState(35);
  const [weatherFrictionPct, setWeatherFrictionPct] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SimulationRunResponse | null>(null);
  const [history, setHistory] = useState<SimulationRunResponse[]>([]);

  const handleRun = async () => {
    setLoading(true);
    try {
      const res = await trafficApi.runSimulation({
        scenarioName: `${interventionType.replace("_", " ").toUpperCase()} Test`,
        interventionType,
        targetIntersectionId,
        targetCorridorId,
        greenDeltaSec,
        demandMultiplier,
        rerouteSplitPct,
        weatherFrictionPct,
        emergencyPriorityEnabled: interventionType === "emergency_priority",
        greenWaveEnabled: interventionType === "green_wave_sync",
        roadClosed: interventionType === "road_closure",
      });
      setResult(res);
      setHistory((prev) => [res, ...prev].slice(0, 6));
    } finally {
      setLoading(false);
    }
  };

  const metricRows = result
    ? [
        {
          label: "Avg Travel Time",
          base: `${result.baseline.avgTravelTimeMin} min`,
          prop: `${result.proposed.avgTravelTimeMin} min`,
          delta: result.deltas.avgTravelTimeMin,
          unit: "min",
          lowerBetter: true,
        },
        {
          label: "Est. Queue Length",
          base: `${result.baseline.estimatedQueueVeh} veh (${result.baseline.estimatedQueueMeters}m)`,
          prop: `${result.proposed.estimatedQueueVeh} veh (${result.proposed.estimatedQueueMeters}m)`,
          delta: result.deltas.estimatedQueueVeh,
          unit: "veh",
          lowerBetter: true,
        },
        {
          label: "Total Traffic Delay",
          base: `${result.baseline.totalDelayVehMin} veh-min`,
          prop: `${result.proposed.totalDelayVehMin} veh-min`,
          delta: result.deltas.totalDelayVehMin,
          unit: "veh-min",
          lowerBetter: true,
        },
        {
          label: "Throughput",
          base: `${result.baseline.throughputVehPerHr} veh/hr`,
          prop: `${result.proposed.throughputVehPerHr} veh/hr`,
          delta: result.deltas.throughputVehPerHr,
          unit: "veh/hr",
          lowerBetter: false,
        },
        {
          label: "Emergency Route ETA",
          base: `${result.baseline.emergencyEtaMin} min`,
          prop: `${result.proposed.emergencyEtaMin} min`,
          delta: result.deltas.emergencyEtaMin,
          unit: "min",
          lowerBetter: true,
        },
        {
          label: "Downstream Congestion",
          base: `${result.baseline.downstreamCongestionPct}%`,
          prop: `${result.proposed.downstreamCongestionPct}%`,
          delta: result.deltas.downstreamCongestionPct,
          unit: "%",
          lowerBetter: true,
        },
      ]
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-[#10B981]" />
            Counterfactual Traffic Simulation Lab
          </h2>
          <p className="text-xs text-[#A1A1AA]">
            Test interventions before human approval. Compares deterministic baseline vs proposed outcomes with safety-bound validation.
          </p>
        </div>
        <ProvenanceTag kind="simulated" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Controls */}
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-4">
          <div>
            <label className="block font-mono-tech text-[10px] uppercase text-[#71717A] mb-1.5">
              Intervention Scenario
            </label>
            <select
              value={interventionType}
              onChange={(e) => setInterventionType(e.target.value as InterventionType)}
              className="w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-white"
            >
              <option value="anti_herding_reroute">Anti-Herding Route Split</option>
              <option value="signal_adjustment">Signal Green-Time Adjustment</option>
              <option value="green_wave_sync">Multi-Intersection Green-Wave Sync</option>
              <option value="emergency_priority">Emergency Corridor Pre-emption</option>
              <option value="road_closure">Road Closure Stress Test</option>
            </select>
          </div>

          {interventionType === "road_closure" ? (
            <div>
              <label className="block font-mono-tech text-[10px] uppercase text-[#71717A] mb-1.5">
                Target Corridor
              </label>
              <select
                value={targetCorridorId}
                onChange={(e) => setTargetCorridorId(e.target.value)}
                className="w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-white"
              >
                {snapshot.corridors.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className="block font-mono-tech text-[10px] uppercase text-[#71717A] mb-1.5">
                Target Intersection
              </label>
              <select
                value={targetIntersectionId}
                onChange={(e) => setTargetIntersectionId(e.target.value)}
                className="w-full rounded-lg border border-[#27272A] bg-[#18181B] px-3 py-2 text-xs text-white"
              >
                {snapshot.intersections.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.code} — {n.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {interventionType === "signal_adjustment" && (
            <div>
              <div className="flex justify-between font-mono-tech text-[10px] text-[#A1A1AA] mb-1">
                <span>Green Time Delta</span>
                <span className="text-white">{greenDeltaSec >= 0 ? `+${greenDeltaSec}` : greenDeltaSec}s</span>
              </div>
              <input
                type="range"
                min={-25}
                max={35}
                value={greenDeltaSec}
                onChange={(e) => setGreenDeltaSec(Number(e.target.value))}
                className="w-full accent-[#10B981]"
              />
            </div>
          )}

          {interventionType === "anti_herding_reroute" && (
            <div>
              <div className="flex justify-between font-mono-tech text-[10px] text-[#A1A1AA] mb-1">
                <span>Diverted Traffic Split</span>
                <span className="text-[#10B981]">{rerouteSplitPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={60}
                value={rerouteSplitPct}
                onChange={(e) => setRerouteSplitPct(Number(e.target.value))}
                className="w-full accent-[#10B981]"
              />
            </div>
          )}

          <div>
            <div className="flex justify-between font-mono-tech text-[10px] text-[#A1A1AA] mb-1">
              <span>Demand Multiplier</span>
              <span className="text-white">{demandMultiplier.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.6}
              step={0.05}
              value={demandMultiplier}
              onChange={(e) => setDemandMultiplier(Number(e.target.value))}
              className="w-full accent-[#FF244F]"
            />
          </div>

          <div>
            <div className="flex justify-between font-mono-tech text-[10px] text-[#A1A1AA] mb-1">
              <span>Rain / Weather Friction</span>
              <span className="text-white">{weatherFrictionPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              value={weatherFrictionPct}
              onChange={(e) => setWeatherFrictionPct(Number(e.target.value))}
              className="w-full accent-[#F59E0B]"
            />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleRun}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#10B981] py-2.5 text-xs font-bold text-[#052e16] transition hover:bg-[#34D399]"
          >
            <Play className="h-3.5 w-3.5" />
            {loading ? "Running Simulation…" : "Run Counterfactual"}
          </button>
        </div>

        {/* Comparison Output */}
        <div className="xl:col-span-2 rounded-xl border border-[#27272A] bg-[#111114] p-4 space-y-4">
          {!result ? (
            <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center text-[#71717A] gap-2">
              <FlaskConical className="h-8 w-8 text-[#3F3F46]" />
              <p className="text-sm font-medium text-[#A1A1AA]">
                Select an intervention and run a counterfactual simulation
              </p>
              <p className="text-xs max-w-md">
                Results are computed live by the FastAPI BPR/Greenshields/Webster engine — comparing current baseline against proposed impact.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#27272A] pb-3">
                <div>
                  <div className="font-mono-tech text-[10px] text-[#71717A]">
                    {result.scenarioId} · {result.targetLabel}
                  </div>
                  <h3 className="text-base font-bold text-white">{result.scenarioName}</h3>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono-tech text-[10px] font-bold uppercase ${
                    result.safetyCheckPassed
                      ? "border-[#10B981]/50 bg-[#10B981]/15 text-[#34D399]"
                      : "border-[#FF244F]/50 bg-[#FF244F]/15 text-[#FF6B86]"
                  }`}
                >
                  {result.safetyCheckPassed ? (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" /> Safety Bounds Passed
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-3.5 w-3.5" /> Safety Breach Flagged
                    </>
                  )}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#27272A] font-mono-tech text-[10px] uppercase text-[#71717A]">
                    <tr>
                      <th className="py-2 pr-3">Metric</th>
                      <th className="py-2 pr-3">Baseline</th>
                      <th className="py-2 pr-3">Proposed</th>
                      <th className="py-2">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#27272A]/60">
                    {metricRows.map((row) => {
                      const improved = row.lowerBetter ? row.delta < 0 : row.delta > 0;
                      const neutral = row.delta === 0;
                      return (
                        <tr key={row.label}>
                          <td className="py-2.5 pr-3 text-[#E4E4E7] font-medium">
                            {row.label}
                          </td>
                          <td className="py-2.5 pr-3 font-mono-tech text-[#A1A1AA]">
                            {row.base}
                          </td>
                          <td className="py-2.5 pr-3 font-mono-tech text-white font-bold">
                            {row.prop}
                          </td>
                          <td
                            className={`py-2.5 font-mono-tech font-bold ${
                              neutral
                                ? "text-[#71717A]"
                                : improved
                                  ? "text-[#10B981]"
                                  : "text-[#FF244F]"
                            }`}
                          >
                            {row.delta > 0 ? `+${row.delta}` : row.delta} {row.unit}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center font-mono-tech">
                <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-2.5">
                  <div className="text-[9px] text-[#71717A]">MODEL-DERIVED FUEL EST.</div>
                  <div
                    className={`text-sm font-bold ${
                      result.proposed.estimatedFuelDeltaPct <= 0
                        ? "text-[#10B981]"
                        : "text-[#FF244F]"
                    }`}
                  >
                    {result.proposed.estimatedFuelDeltaPct > 0 ? "+" : ""}
                    {result.proposed.estimatedFuelDeltaPct}%
                  </div>
                </div>
                <div className="rounded-lg border border-[#27272A] bg-[#18181B] p-2.5">
                  <div className="text-[9px] text-[#71717A]">MODEL-DERIVED CO₂ EST.</div>
                  <div
                    className={`text-sm font-bold ${
                      result.proposed.estimatedCo2DeltaPct <= 0
                        ? "text-[#10B981]"
                        : "text-[#FF244F]"
                    }`}
                  >
                    {result.proposed.estimatedCo2DeltaPct > 0 ? "+" : ""}
                    {result.proposed.estimatedCo2DeltaPct}%
                  </div>
                </div>
              </div>

              {result.warnings.length > 0 && (
                <div className="space-y-1.5">
                  {result.warnings.map((w) => (
                    <div
                      key={w}
                      className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3 py-2 text-[11px] text-[#FBBF24]"
                    >
                      △ {w}
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2.5 text-xs text-white">
                <span className="font-mono-tech text-[10px] uppercase text-[#10B981] mr-2">
                  Decision Advisory:
                </span>
                {result.recommendation}
              </div>

              <div className="text-[10px] text-[#71717A] space-y-0.5">
                {result.assumptions.map((a) => (
                  <div key={a}>• {a}</div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {history.length > 1 && (
        <div className="rounded-xl border border-[#27272A] bg-[#111114] p-4">
          <h3 className="text-xs font-mono-tech uppercase text-[#A1A1AA] mb-2">
            Recent Scenario Runs
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {history.map((h) => (
              <button
                key={h.scenarioId}
                type="button"
                onClick={() => setResult(h)}
                className="rounded-lg border border-[#27272A] bg-[#18181B] p-2.5 text-left hover:border-[#3F3F46]"
              >
                <div className="font-mono-tech text-[10px] text-[#10B981]">{h.scenarioId}</div>
                <div className="text-xs font-medium text-white truncate">{h.scenarioName}</div>
                <div className="font-mono-tech text-[10px] text-[#71717A]">
                  Delay Δ {h.deltas.totalDelayVehMin} veh-min
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
