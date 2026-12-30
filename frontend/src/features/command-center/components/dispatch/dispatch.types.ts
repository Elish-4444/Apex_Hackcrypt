import type { AnalysisLayerVisibility } from "@/features/command-center/components/analysis-map/analysis-map.types";

export type DispatchNavItem =
  | "dashboard"
  | "monitor"
  | "incidents"
  | "premises"
  | "assets"
  | "reports"
  | "history"
  | "alerts"
  | "resources"
  | "settings";

export type DispatchLayerKey = "crowd" | "traffic" | "cameras" | "hotels" | "hospitals" | "resources";

export type DispatchLayerState = Record<DispatchLayerKey, boolean>;

export function toAnalysisLayerVisibility(layers: DispatchLayerState): AnalysisLayerVisibility {
  return {
    crowd: layers.crowd,
    traffic: layers.traffic,
    cameras: layers.cameras,
    hotels: layers.hotels,
    hospitals: layers.hospitals,
    resources: layers.resources,
    // Keep internal sub-flags tied to category visibility
    heatmap: layers.crowd,
    contours: layers.crowd,
    transfers: false, // Arcs are synthetic capacity transfer lines; do not float over real road networks
    labels: true,
  };
}
