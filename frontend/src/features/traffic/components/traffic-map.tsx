"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Map as MapLibreMap, NavigationControl, type StyleSpecification } from "maplibre-gl";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { PathLayer, ScatterplotLayer, TextLayer } from "@deck.gl/layers";
import { Layers, X, AlertTriangle, ShieldAlert, Clock, Gauge, ArrowRight } from "lucide-react";
import type {
  AntiHerdingPlanResponse,
  CorridorSegment,
  EmergencyUnit,
  IntersectionState,
  TrafficIncident,
} from "@/features/traffic/types";
import { ProvenanceTag, SeverityBadge } from "./ui-helpers";

if (typeof window !== "undefined") {
  try {
    (MapLibreMap as unknown as { workerUrl?: string }).workerUrl = "/maplibre-gl-worker.mjs";
  } catch {
    // Ignore in non-browser environments
  }
}

const DARK_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    cartoDark: {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
        "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png",
      ],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors © CARTO",
    },
  },
  layers: [
    {
      id: "carto-dark-base",
      type: "raster",
      source: "cartoDark",
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

function congestionColor(pct: number, closed = false): [number, number, number, number] {
  if (closed || pct >= 85) return [255, 36, 79, 235]; // Crimson #FF244F
  if (pct >= 68) return [245, 158, 11, 225]; // Amber #F59E0B
  if (pct >= 48) return [96, 165, 250, 210]; // Watch Blue
  return [16, 185, 129, 225]; // Emerald #10B981
}

export function TrafficOperationalMap({
  intersections,
  corridors,
  incidents,
  emergencyUnits,
  antiHerdingPlan,
  selectedIntersectionId,
  onSelectIntersection,
  compact = false,
  onOpenFullMap,
}: {
  intersections: IntersectionState[];
  corridors: CorridorSegment[];
  incidents: TrafficIncident[];
  emergencyUnits: EmergencyUnit[];
  antiHerdingPlan?: AntiHerdingPlanResponse | null;
  selectedIntersectionId?: string | null;
  onSelectIntersection?: (id: string | null) => void;
  compact?: boolean;
  onOpenFullMap?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const overlayRef = useRef<MapboxOverlay | null>(null);

  const [horizon, setHorizon] = useState<0 | 15 | 30 | 60>(0);
  const [showCorridors, setShowCorridors] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);
  const [showEmergency, setShowEmergency] = useState(true);
  const [showAltRoutes, setShowAltRoutes] = useState(false);
  const [showGreenWave, setShowGreenWave] = useState(false);
  const [internalSelected, setInternalSelected] = useState<string | null>(null);

  const activeSelectedId =
    selectedIntersectionId !== undefined ? selectedIntersectionId : internalSelected;
  const setActiveSelected = (id: string | null) => {
    if (onSelectIntersection) onSelectIntersection(id);
    else setInternalSelected(id);
  };

  const selectedIntersection = useMemo(
    () => intersections.find((i) => i.id === activeSelectedId) ?? null,
    [intersections, activeSelectedId]
  );

  // Initialize MapLibre once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = new MapLibreMap({
      container: containerRef.current,
      style: DARK_MAP_STYLE,
      center: [72.862, 19.048],
      zoom: compact ? 12.1 : 12.6,
      pitch: compact ? 0 : 28,
      bearing: 0,
      attributionControl: { compact: true },
    });

    map.addControl(new NavigationControl({ showCompass: !compact }), "bottom-left");

    const overlay = new MapboxOverlay({ interleaved: false, layers: [] });
    map.addControl(overlay);

    mapRef.current = map;
    overlayRef.current = overlay;

    return () => {
      overlay.finalize();
      map.remove();
      mapRef.current = null;
      overlayRef.current = null;
    };
  }, [compact]);

  // Update Deck.gl layers whenever data, horizon, or toggles change
  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    const getCong = (obj: {
      congestionPct: number;
      predicted15mPct: number;
      predicted30mPct: number;
      predicted60mPct: number;
    }) => {
      if (horizon === 0) return obj.congestionPct;
      if (horizon === 15) return obj.predicted15mPct;
      if (horizon === 30) return obj.predicted30mPct;
      return obj.predicted60mPct;
    };

    const layers = [];

    if (showCorridors) {
      layers.push(
        new PathLayer<CorridorSegment>({
          id: "corridors-layer",
          data: corridors,
          pickable: true,
          widthUnits: "pixels",
          widthMinPixels: 4,
          widthMaxPixels: 10,
          capRounded: true,
          jointRounded: true,
          getPath: (d) => d.coordinates,
          getWidth: (d) => (showGreenWave && d.greenWaveGroup ? 8 : d.lanes * 1.45),
          getColor: (d) => {
            if (showGreenWave && d.greenWaveGroup) return [16, 185, 129, 240];
            return congestionColor(getCong(d), d.isClosed);
          },
          updateTriggers: {
            getColor: [horizon, showGreenWave],
            getWidth: [showGreenWave],
          },
        })
      );
    }

    if (showAltRoutes && antiHerdingPlan) {
      layers.push(
        new PathLayer({
          id: "anti-herding-routes",
          data: antiHerdingPlan.alternatives,
          pickable: true,
          widthUnits: "pixels",
          widthMinPixels: 5,
          getPath: (d) => d.coordinates,
          getWidth: (d) => Math.max(4, d.recommendedSplitPct / 6),
          getColor: (d) =>
            d.role === "primary_balanced"
              ? [16, 185, 129, 230]
              : d.role === "secondary_alternate"
                ? [96, 165, 250, 215]
                : [245, 158, 11, 200],
        })
      );
    }

    if (showEmergency) {
      layers.push(
        new PathLayer<EmergencyUnit>({
          id: "emergency-corridors",
          data: emergencyUnits,
          widthUnits: "pixels",
          widthMinPixels: 4,
          getPath: (d) => d.routeCoordinates,
          getWidth: 4,
          getColor: (d) =>
            d.approvalStatus === "approved" || d.approvalStatus === "executed_simulated"
              ? [16, 185, 129, 245]
              : [255, 255, 255, 185],
        })
      );
      layers.push(
        new ScatterplotLayer<EmergencyUnit>({
          id: "emergency-units",
          data: emergencyUnits,
          pickable: true,
          radiusUnits: "pixels",
          getPosition: (d) => d.currentCoordinates,
          getRadius: 11,
          getFillColor: (d) =>
            d.vehicleType === "ambulance" ? [16, 185, 129, 255] : [245, 158, 11, 255],
          getLineColor: [255, 255, 255, 255],
          lineWidthMinPixels: 2.5,
          stroked: true,
        })
      );
    }

    // Intersections (always rendered so operators can inspect signals)
    layers.push(
      new ScatterplotLayer<IntersectionState>({
        id: "intersections-layer",
        data: intersections,
        pickable: true,
        radiusUnits: "pixels",
        getPosition: (d) => d.coordinates,
        getRadius: (d) => (d.id === activeSelectedId ? 13 : 9),
        getFillColor: (d) => congestionColor(getCong(d)),
        getLineColor: (d) =>
          d.id === activeSelectedId
            ? [255, 255, 255, 255]
            : d.emergencyPriorityActive
              ? [16, 185, 129, 255]
              : [9, 9, 11, 255],
        lineWidthMinPixels: 2,
        stroked: true,
        onClick: (info) => {
          if (info.object) {
            setActiveSelected((info.object as IntersectionState).id);
          }
        },
        updateTriggers: {
          getFillColor: [horizon],
          getRadius: [activeSelectedId],
          getLineColor: [activeSelectedId],
        },
      })
    );

    layers.push(
      new TextLayer<IntersectionState>({
        id: "intersection-labels",
        data: intersections,
        getPosition: (d) => d.coordinates,
        getText: (d) => `${d.code} · ${getCong(d)}%`,
        getSize: 10,
        getColor: [244, 244, 245, 235],
        getBackgroundColor: [9, 9, 11, 210],
        background: true,
        backgroundPadding: [4, 2, 4, 2],
        getPixelOffset: [0, -22],
        fontFamily: "Space Mono, monospace",
        fontWeight: 700,
        updateTriggers: {
          getText: [horizon],
        },
      })
    );

    if (showIncidents) {
      const openInc = incidents.filter((i) => i.status !== "resolved");
      layers.push(
        new ScatterplotLayer<TrafficIncident>({
          id: "incidents-halo",
          data: openInc,
          radiusUnits: "pixels",
          getPosition: (d) => d.coordinates,
          getRadius: 18,
          getFillColor: (d) =>
            d.severity === "critical" ? [255, 36, 79, 65] : [245, 158, 11, 55],
          getLineColor: (d) =>
            d.severity === "critical" ? [255, 36, 79, 220] : [245, 158, 11, 200],
          lineWidthMinPixels: 1.5,
          stroked: true,
        })
      );
    }

    overlay.setProps({ layers });
  }, [
    intersections,
    corridors,
    incidents,
    emergencyUnits,
    antiHerdingPlan,
    horizon,
    showCorridors,
    showIncidents,
    showEmergency,
    showAltRoutes,
    showGreenWave,
    activeSelectedId,
  ]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-[#27272A] bg-[#09090B] ${
        compact ? "h-[410px]" : "h-[calc(100dvh-132px)] min-h-[540px]"
      }`}
    >
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Top-left Horizon Switcher */}
      <div className="absolute left-3 top-3 z-10 flex flex-wrap items-center gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B]/90 p-1 backdrop-blur">
        <span className="px-2 font-mono-tech text-[9px] uppercase tracking-widest text-[#71717A]">
          Horizon
        </span>
        {([0, 15, 30, 60] as const).map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => setHorizon(h)}
            className={`rounded-md px-2.5 py-1 font-mono-tech text-[10px] font-bold transition ${
              horizon === h
                ? h === 0
                  ? "bg-[#10B981] text-[#052e16]"
                  : "bg-[#FF244F] text-white"
                : "text-[#A1A1AA] hover:bg-[#18181B] hover:text-white"
            }`}
          >
            {h === 0 ? "NOW" : `+${h}m`}
          </button>
        ))}
      </div>

      {/* Top-right Layer Controls */}
      <div className="absolute right-3 top-3 z-10 flex flex-wrap items-center gap-1 rounded-lg border border-[#27272A] bg-[#09090B]/90 p-1 backdrop-blur">
        <Layers className="mx-1.5 h-3.5 w-3.5 text-[#71717A]" />
        {[
          { label: "Traffic", active: showCorridors, set: setShowCorridors },
          { label: "Incidents", active: showIncidents, set: setShowIncidents },
          { label: "Emergency", active: showEmergency, set: setShowEmergency },
          { label: "Green Wave", active: showGreenWave, set: setShowGreenWave },
          ...(antiHerdingPlan
            ? [{ label: "Alt Routes", active: showAltRoutes, set: setShowAltRoutes }]
            : []),
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={() => btn.set(!btn.active)}
            className={`rounded-md px-2 py-1 font-mono-tech text-[10px] transition ${
              btn.active
                ? "bg-[#27272A] text-white"
                : "text-[#71717A] hover:text-[#E4E4E7]"
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Bottom Legend + Optional Full Map Button */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-3 rounded-lg border border-[#27272A] bg-[#09090B]/90 px-3 py-1.5 font-mono-tech text-[9px] text-[#A1A1AA] backdrop-blur">
        <span className="flex items-center gap-1">
          <i className="h-2 w-2 rounded-full bg-[#10B981]" /> Clear &lt;48%
        </span>
        <span className="flex items-center gap-1">
          <i className="h-2 w-2 rounded-full bg-[#60A5FA]" /> Watch
        </span>
        <span className="flex items-center gap-1">
          <i className="h-2 w-2 rounded-full bg-[#F59E0B]" /> Warning
        </span>
        <span className="flex items-center gap-1">
          <i className="h-2 w-2 rounded-full bg-[#FF244F]" /> Critical ≥85%
        </span>
        <ProvenanceTag kind="simulated" />
        {compact && onOpenFullMap && (
          <button
            type="button"
            onClick={onOpenFullMap}
            className="inline-flex items-center gap-1 rounded border border-[#3F3F46] bg-[#18181B] px-2 py-0.5 text-white hover:border-[#10B981]"
          >
            Expand <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>

      {/* Intersection Inspector Drawer */}
      {selectedIntersection && (
        <div className="absolute bottom-14 left-3 z-20 w-[320px] max-w-[calc(100%-24px)] rounded-xl border border-[#3F3F46] bg-[#111114]/95 p-4 shadow-2xl backdrop-blur">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[10px] font-bold text-[#10B981]">
                  {selectedIntersection.code}
                </span>
                <SeverityBadge severity={selectedIntersection.tier} />
              </div>
              <h3 className="mt-1 text-sm font-bold text-white">{selectedIntersection.name}</h3>
              <p className="text-[11px] text-[#71717A]">{selectedIntersection.corridor}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSelected(null)}
              className="rounded p-1 text-[#71717A] hover:bg-[#1F1F24] hover:text-white"
              aria-label="Close inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-y border-[#27272A] py-2.5 text-center">
            <div>
              <div className="font-mono-tech text-[9px] text-[#71717A]">LOAD</div>
              <div className="text-sm font-bold text-white">
                {selectedIntersection.congestionPct}%
              </div>
            </div>
            <div>
              <div className="font-mono-tech text-[9px] text-[#71717A]">+30m PRED</div>
              <div className="text-sm font-bold text-[#FF244F]">
                {selectedIntersection.predicted30mPct}%
              </div>
            </div>
            <div>
              <div className="font-mono-tech text-[9px] text-[#71717A]">QUEUE</div>
              <div className="text-sm font-bold text-white">
                {selectedIntersection.queueLengthMeters}m
              </div>
            </div>
          </div>

          <div className="mt-2.5 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#A1A1AA]">
                <Gauge className="h-3.5 w-3.5" /> Webster Cycle
              </span>
              <span className="font-mono-tech font-bold text-white">
                {selectedIntersection.signalPlan.currentCycleSec}s →{" "}
                <span className="text-[#10B981]">
                  {selectedIntersection.signalPlan.recommendedCycleSec}s
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[#A1A1AA]">
                <Clock className="h-3.5 w-3.5" /> N-S Green Split
              </span>
              <span className="font-mono-tech font-bold text-white">
                {selectedIntersection.signalPlan.currentNsGreenSec}s →{" "}
                <span className="text-[#10B981]">
                  {selectedIntersection.signalPlan.recommendedNsGreenSec}s
                </span>
              </span>
            </div>
            {selectedIntersection.signalPlan.spilloverGuardTriggered && (
              <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-2 text-[10px] text-[#FBBF24]">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>Downstream spillover guard throttled mainline green.</span>
              </div>
            )}
            {selectedIntersection.hasIncident && (
              <div className="flex items-center gap-1.5 rounded-lg border border-[#FF244F]/40 bg-[#FF244F]/10 p-2 text-[10px] text-[#FF6B86]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Active incident detected near this intersection.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
