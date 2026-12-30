import { Building2, Camera, Cross, Layers3, Route, Siren, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DispatchLayerKey, DispatchLayerState } from "./dispatch.types";

type MapLayerControlProps = {
  layers: DispatchLayerState;
  onToggle: (layer: DispatchLayerKey) => void;
};

const items = [
  { id: "crowd" as const, label: "Density", icon: UsersRound },
  { id: "traffic" as const, label: "Traffic", icon: Route },
  { id: "cameras" as const, label: "CCTV Cameras", icon: Camera },
  { id: "hotels" as const, label: "Alt Corridors", icon: Building2 },
  { id: "hospitals" as const, label: "Hospitals", icon: Cross },
  { id: "resources" as const, label: "Emergency", icon: Siren },
];

export function MapLayerControl({ layers, onToggle }: MapLayerControlProps) {
  return (
    <div className="map-layer-control" role="group" aria-label="Map layers">
      <span className="map-layer-control-icon" title="Map layers">
        <Layers3 size={16} aria-hidden="true" />
      </span>
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = !!layers[item.id];
        return (
          <button suppressHydrationWarning
            key={item.id}
            type="button"
            className={cn("map-layer-button", isActive && "map-layer-button--active")}
            aria-pressed={isActive}
            onClick={() => onToggle(item.id)}
            title={`Toggle ${item.label} layer`}
          >
            <Icon size={15} aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}




