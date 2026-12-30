"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AttributionControl, Map as MapLibreMap, type IControl, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

if (typeof window !== "undefined") {
  try {
    (MapLibreMap as unknown as { workerUrl?: string }).workerUrl = "/maplibre-gl-worker.mjs";
  } catch {
    // Ignore in non-browser or test runner environments
  }
}

import type { Layer } from "@deck.gl/core";
import { ContourLayer, HeatmapLayer } from "@deck.gl/aggregation-layers";
import { ArcLayer, GeoJsonLayer, IconLayer, PathLayer, ScatterplotLayer, TextLayer } from "@deck.gl/layers";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { Compass, LocateFixed, Minus, Plus } from "lucide-react";
import {
  HOSPITAL_ICON_URL,
  HOTEL_ICON_URL,
  CAMERA_ICON_URL,
  EMERGENCY_ICON_URL,
} from "./map-marker-icons";
import {
  crowdClustersGeoJson,
  crowdHeatPointsData,
  trafficRoutesGeoJson,
  publicCamerasGeoJson,
  accommodationGeoJson,
  hospitalsGeoJson,
  resourcesGeoJson,
} from "@/mock";
import type {
  AccommodationProperties,
  CrowdClusterProperties,
  CrowdHeatPoint,
  HospitalProperties,
  PublicCameraProperties,
  ResponseResourceProperties,
  TrafficRouteProperties,
} from "@/contracts/vantage-entities.types";
import type {
  ActiveOtpRoute,
  AnalysisLayerVisibility,
  AnalysisMapProps,
  AnalysisRegion,
  TrafficLevel,
} from "./analysis-map.types";

export const defaultAnalysisMapStyle = {
  version: 8,
  sources: {
    openstreetmap: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors",
    },
  },
  layers: [{ id: "openstreetmap", type: "raster", source: "openstreetmap" }],
} satisfies StyleSpecification;

const trafficColors: Record<TrafficLevel, [number, number, number]> = {
  free: [34, 197, 94], // Emerald-500
  slow: [234, 179, 8], // Amber-500
  heavy: [249, 115, 22], // Orange-500
};

const congestionSeverityColors: Record<string, [number, number, number, number]> = {
  free: [34, 197, 94, 230], // #22c55e (Green)
  moderate: [234, 179, 8, 235], // #eab308 (Amber)
  heavy: [249, 115, 22, 240], // #f97316 (Orange)
  severe: [239, 68, 68, 250], // #ef4444 (Crimson)
};

const pressureColors = {
  normal: [34, 197, 94, 40],
  watch: [69, 104, 122, 48],
  warning: [232, 161, 36, 52],
  critical: [220, 38, 38, 60],
} as const;

type CapacityTransfer = {
  region: AnalysisRegion;
  sourcePosition: AnalysisRegion["center"];
  targetPosition: AnalysisRegion["center"];
};

type HoverTooltipState = {
  x: number;
  y: number;
  title: string;
  tag: string;
  items: { label: string; value: string; status?: "critical" | "warning" | "healthy" }[];
} | null;

type DeckLayerFactoryArgs = {
  regions: AnalysisRegion[];
  selectedRegionId?: string;
  onSelectRegion: (region: AnalysisRegion) => void;
  visibility: AnalysisLayerVisibility;
  geographicModel?: AnalysisMapProps["geographicModel"];
  activeOtpRoute?: ActiveOtpRoute | null;
  onHoverFeature?: (info: HoverTooltipState) => void;
  simulatedCrowd?: number;
  antiHerdingActive?: boolean;
};

export function createAnalysisDeckLayers({
  regions,
  selectedRegionId,
  onSelectRegion,
  visibility,
  geographicModel,
  activeOtpRoute,
  onHoverFeature,
  simulatedCrowd,
  antiHerdingActive,
}: DeckLayerFactoryArgs): Layer[] {
  const selectedRegion = regions.find((region) => region.id === selectedRegionId) ?? regions[0];
  const transferData: CapacityTransfer[] = selectedRegion
    ? regions
        .filter((region) => region.id !== selectedRegion.id && region.slackCapacity > 0)
        .map((region) => ({
          region,
          sourcePosition: region.center,
          targetPosition: selectedRegion.center,
        }))
    : [];

  const crowdRatio = (simulatedCrowd || 8000) / 8000;
  const effectiveRatio = antiHerdingActive ? crowdRatio * 0.65 : crowdRatio;

  const rawHeatPoints = geographicModel?.crowdHeatPoints ?? crowdHeatPointsData;
  const heatPointsData: CrowdHeatPoint[] = rawHeatPoints.map((pt) => {
    const isRamkund = Math.abs(pt.position[0] - 73.792) < 0.015 && Math.abs(pt.position[1] - 20.007) < 0.015;
    if (isRamkund) {
      return {
        ...pt,
        weight: Math.min(100, Math.max(10, Math.round(pt.weight * effectiveRatio))),
      };
    }
    const isTapovan = Math.abs(pt.position[0] - 73.815) < 0.02 && Math.abs(pt.position[1] - 20.012) < 0.02;
    if (isTapovan && antiHerdingActive) {
      return {
        ...pt,
        weight: Math.min(100, Math.max(50, Math.round(pt.weight * 1.6))),
      };
    }
    return pt;
  });

  const rawRoutes = geographicModel?.trafficRoutes ?? trafficRoutesGeoJson;
  const routesData = {
    ...rawRoutes,
    features: rawRoutes.features.map((f) => {
      const props = f.properties as TrafficRouteProperties;
      if (f.id === "route-road-12" || props.roadName.includes("Route 12") || props.roadName.includes("Panchavati")) {
        if (antiHerdingActive) {
          return {
            ...f,
            properties: {
              ...props,
              congestionPercent: 38,
              congestionLevel: "moderate" as const,
              emergencyCorridorStatus: "open" as const,
              delayedBusesCount: 4,
            },
          };
        } else if (simulatedCrowd && simulatedCrowd >= 12000) {
          return {
            ...f,
            properties: {
              ...props,
              congestionPercent: 96,
              congestionLevel: "severe" as const,
              emergencyCorridorStatus: "blocked" as const,
              delayedBusesCount: 22,
            },
          };
        }
      }
      return f;
    }),
  };

  const clustersData = geographicModel?.crowdClusters ?? crowdClustersGeoJson;
  const camerasData = geographicModel?.publicCameras ?? publicCamerasGeoJson;
  const accommodationData = geographicModel?.accommodations ?? accommodationGeoJson;
  const hospitalData = geographicModel?.hospitals ?? hospitalsGeoJson;
  const resourceData = geographicModel?.resources ?? resourcesGeoJson;

  const layers: Layer[] = [];

  // 1. BASE REGION POLYGONS (ALWAYS ACTIVE AS STRUCTURAL CONTEXT)
  layers.push(
    new GeoJsonLayer({
      id: "analysis-region-polygons",
      data: clustersData,
      pickable: true,
      stroked: true,
      filled: true,
      lineWidthMinPixels: 2,
      getFillColor: (feature) => {
        const id = (feature.properties as CrowdClusterProperties)?.id;
        const region = regions.find((item) => item.id === id);
        return id === selectedRegionId
          ? [244, 91, 19, 56]
          : pressureColors[region?.tier ?? "normal"];
      },
      getLineColor: (feature) => {
        const id = (feature.properties as CrowdClusterProperties)?.id;
        return id === selectedRegionId ? [244, 91, 19, 240] : [23, 26, 30, 200];
      },
      getLineWidth: 2.5,
      onHover: (info) => {
        if (!info.object || !onHoverFeature) {
          onHoverFeature?.(null);
          return;
        }
        const props = info.object.properties as CrowdClusterProperties;
        const pace = props.velocityKmH < 0.6 ? "Stalled / Standstill" : props.velocityKmH < 1.5 ? "Slow Walking" : "Steady Flow";
        onHoverFeature({
          x: info.x,
          y: info.y,
          title: props.name,
          tag: props.density === "critical" ? "SEVERE SURGE" : `${props.density.toUpperCase()} CONGESTION`,
          items: [
            { label: "Estimated People", value: props.estimatedPopulation.toLocaleString(), status: props.density === "critical" ? "critical" : "warning" },
            { label: "Crowd Growth", value: props.growthRate, status: props.growthRatePercent > 15 ? "critical" : "warning" },
            { label: "Movement & Pace", value: `Moving ${props.direction} (${pace})` },
            { label: "Time to Critical", value: props.timeToCriticalMinutes ? `${props.timeToCriticalMinutes} min` : "Normal", status: props.timeToCriticalMinutes && props.timeToCriticalMinutes < 15 ? "critical" : "healthy" },
          ],
        });
      },
      onClick: (info) => {
        const id = (info.object?.properties as CrowdClusterProperties)?.id;
        const region = regions.find((item) => item.id === id);
        if (region) onSelectRegion(region);
      },
    })
  );

  // 2. CROWD HEATMAP & DENSITY HOTSPOTS (Gated by visibility.crowd or visibility.heatmap)
  if (visibility.crowd || visibility.heatmap) {
    const dynamicRadius = Math.round(Math.max(38, Math.min(130, 48 * Math.sqrt(effectiveRatio))));
    const dynamicIntensity = Math.max(0.6, Math.min(3.5, 1.2 * effectiveRatio));

    layers.push(
      new HeatmapLayer<CrowdHeatPoint>({
        id: "analysis-pressure-heat",
        data: heatPointsData,
        getPosition: (d) => d.position,
        getWeight: (d) => d.weight,
        radiusPixels: dynamicRadius,
        intensity: dynamicIntensity,
        threshold: 0.04,
        colorRange: [
          [254, 240, 138], // Yellow-200
          [251, 191, 36],  // Amber-400
          [249, 115, 22],  // Orange-500
          [239, 68, 68],   // Red-500
          [185, 28, 28],   // Red-700
        ],
      })
    );

    if (visibility.contours ?? true) {
      layers.push(
        new ContourLayer<AnalysisRegion>({
          id: "analysis-pressure-contours",
          data: regions,
          getPosition: (region) => region.center,
          getWeight: (region) => region.pressureIndex,
          cellSize: 180,
          contours: [
            { threshold: 45, color: [34, 197, 94, 150], strokeWidth: 2, zIndex: 0 },
            { threshold: 65, color: [234, 179, 8, 185], strokeWidth: 3, zIndex: 1 },
            { threshold: 80, color: [220, 38, 38, 220], strokeWidth: 4, zIndex: 2 },
          ],
        })
      );
    }
  }

  // 3. TRAFFIC & ROAD NETWORK (Gated by visibility.traffic)
  if (visibility.traffic) {
    // Authentic road route casing underlay for neon visual clarity on dark/light maps
    layers.push(
      new GeoJsonLayer({
        id: "analysis-traffic-paths-casing",
        data: routesData,
        pickable: false,
        stroked: true,
        filled: false,
        getLineColor: [15, 23, 42, 220], // Deep obsidian border casing
        getLineWidth: (feature) => {
          const props = feature.properties as TrafficRouteProperties;
          if (props.isPrimaryProcessionRoute) return 11;
          if (props.emergencyCorridorStatus === "open" && props.roadName.includes("Green Corridor")) return 10;
          return props.congestionLevel === "severe" ? 10 : props.congestionLevel === "heavy" ? 8 : 6;
        },
        lineWidthMinPixels: 5,
        lineWidthUnits: "pixels",
        lineJointRounded: true,
        lineCapRounded: true,
      })
    );

    // Glowing active traffic corridor on actual asphalt road network
    layers.push(
      new GeoJsonLayer({
        id: "analysis-traffic-paths",
        data: routesData,
        pickable: true,
        stroked: true,
        filled: false,
        getLineColor: (feature) => {
          const props = feature.properties as TrafficRouteProperties;
          if (props.emergencyCorridorStatus === "open" && props.roadName.includes("Green Corridor")) {
            return [16, 185, 129, 255]; // Vibrant emerald emergency corridor
          }
          if (props.isPrimaryProcessionRoute) {
            return [239, 68, 68, 255]; // Severe crimson procession road
          }
          return congestionSeverityColors[props.congestionLevel] || [234, 179, 8, 240];
        },
        getLineWidth: (feature) => {
          const props = feature.properties as TrafficRouteProperties;
          if (props.isPrimaryProcessionRoute) return 7;
          if (props.emergencyCorridorStatus === "open" && props.roadName.includes("Green Corridor")) return 6.5;
          return props.congestionLevel === "severe" ? 6.5 : props.congestionLevel === "heavy" ? 5 : 3.5;
        },
        lineWidthMinPixels: 3,
        lineWidthUnits: "pixels",
        lineJointRounded: true,
        lineCapRounded: true,
        onHover: (info) => {
          if (!info.object || !onHoverFeature) {
            onHoverFeature?.(null);
            return;
          }
          const props = info.object.properties as TrafficRouteProperties;
          onHoverFeature({
            x: info.x,
            y: info.y,
            title: props.roadName,
            tag: `${props.congestionLevel.toUpperCase()} TRAFFIC`,
            items: [
              { label: "Congestion Index", value: `${props.congestionPercent}%`, status: props.congestionPercent > 80 ? "critical" : "warning" },
              { label: "Delayed Buses", value: `${props.delayedBusesCount} units`, status: props.delayedBusesCount > 10 ? "critical" : "healthy" },
              { label: "Emergency Access", value: props.emergencyCorridorStatus.toUpperCase().replace("_", " "), status: props.emergencyCorridorStatus === "blocked" ? "critical" : "healthy" },
              { label: "Role", value: props.isPrimaryProcessionRoute ? "Procession Spine" : props.isPedestrianOnly ? "Pedestrian Split" : "Radial Arterial" },
            ],
          });
        },
      })
    );

    // Capacity Transfers & Anti-Herding Corridor
    if (antiHerdingActive || visibility.transfers === true) {
      const transferArcData = [
        {
          source: [73.79249, 20.00726] as [number, number], // Ramkund Sacred Basin
          target: [73.81520, 20.01250] as [number, number], // Tapovan Mega Staging Grounds
          divertedCrowd: Math.round((simulatedCrowd || 22000) * 0.35),
        },
      ];

      layers.push(
        new ArcLayer({
          id: "analysis-anti-herding-arc-glow",
          data: transferArcData,
          getSourcePosition: (d: any) => d.source,
          getTargetPosition: (d: any) => d.target,
          getSourceColor: [244, 91, 19, 130],
          getTargetColor: [16, 185, 129, 160],
          getWidth: 16,
          getHeight: 0.45,
          greatCircle: true,
        }),
        new ArcLayer({
          id: "analysis-anti-herding-arc-core",
          data: transferArcData,
          getSourcePosition: (d: any) => d.source,
          getTargetPosition: (d: any) => d.target,
          getSourceColor: [244, 91, 19, 255],
          getTargetColor: [16, 185, 129, 255],
          getWidth: 8,
          getHeight: 0.45,
          greatCircle: true,
          pickable: true,
          onHover: (info) => {
            if (!info.object || !onHoverFeature) {
              onHoverFeature?.(null);
              return;
            }
            onHoverFeature({
              x: info.x,
              y: info.y,
              title: "Anti-Herding Capacity Transfer Arc",
              tag: "ACTIVE PROTOCOL",
              items: [
                { label: "Origin", value: "Ramkund Sacred Basin (-35% Inflow)" },
                { label: "Destination", value: "Tapovan Staging Grounds (15,900 Slack Beds)" },
                { label: "Diverted Volume", value: `${info.object.divertedCrowd.toLocaleString()} pilgrims`, status: "healthy" },
                { label: "Feeder Transit", value: "18 MSRTC Feeder Shuttles Staged", status: "healthy" },
              ],
            });
          },
        }),
        new ScatterplotLayer({
          id: "analysis-anti-herding-tapovan-buffer",
          data: [{ position: [73.81520, 20.01250] }],
          getPosition: (d: any) => d.position,
          getFillColor: [16, 185, 129, 140],
          getLineColor: [16, 185, 129, 255],
          stroked: true,
          lineWidthMinPixels: 3,
          radiusMinPixels: 24,
          radiusMaxPixels: 38,
          pickable: true,
        }),
        new TextLayer({
          id: "analysis-anti-herding-badges",
          data: [
            {
              position: [73.79249, 20.00726] as [number, number],
              text: "RAMKUND (-35% SURGE DIVERTED)",
              color: [220, 38, 38, 255],
              bgColor: [255, 240, 240, 240],
            },
            {
              position: [73.81520, 20.01250] as [number, number],
              text: "TAPOVAN BUFFER (15.9K BEDS READY)",
              color: [5, 150, 105, 255],
              bgColor: [236, 253, 245, 240],
            },
          ],
          getPosition: (d: any) => d.position,
          getText: (d: any) => d.text,
          getSize: 12,
          getColor: (d: any) => d.color,
          getPixelOffset: [0, -30],
          background: true,
          getBackgroundColor: (d: any) => d.bgColor,
          backgroundPadding: [8, 4],
          billboard: true,
        })
      );
    }
  }

  // 4. PUBLIC CAMERAS (Gated by visibility.cameras)
  if (visibility.cameras) {
    layers.push(
      new IconLayer({
        id: "analysis-public-cameras-icons",
        data: camerasData.features,
        pickable: true,
        getPosition: (d) => (d.geometry as { coordinates: [number, number] }).coordinates,
        getIcon: () => ({
          url: CAMERA_ICON_URL,
          width: 48,
          height: 48,
          anchorY: 24,
          anchorX: 24,
        }),
        getSize: 28,
        sizeScale: 1,
        sizeUnits: "pixels",
        onHover: (info) => {
          if (!info.object || !onHoverFeature) {
            onHoverFeature?.(null);
            return;
          }
          const props = info.object.properties as PublicCameraProperties;
          onHoverFeature({
            x: info.x,
            y: info.y,
            title: props.name,
            tag: `CCTV · ${props.status.toUpperCase()}`,
            items: [
              { label: "Camera Code", value: props.cameraCode },
              { label: "Count (Vision AI)", value: `${props.currentPedestrianCount.toLocaleString()} pax`, status: props.currentPedestrianCount > 3000 ? "critical" : "warning" },
              { label: "Crowd Flow Speed", value: `${props.crowdFlowSpeedKmh} km/h` },
              { label: "Coverage Field", value: `${props.facingDirection} (${props.coverageAngleDegrees}°)` },
            ],
          });
        },
      })
    );
  }

  // 5. ACCOMMODATION FACILITIES (Gated by visibility.hotels)
  if (visibility.hotels) {
    layers.push(
      new IconLayer({
        id: "analysis-accommodations-icons",
        data: accommodationData.features,
        pickable: true,
        getPosition: (d) => (d.geometry as { coordinates: [number, number] }).coordinates,
        getIcon: () => ({
          url: HOTEL_ICON_URL,
          width: 48,
          height: 48,
          anchorY: 24,
          anchorX: 24,
        }),
        getSize: 30,
        sizeScale: 1,
        sizeUnits: "pixels",
        onHover: (info) => {
          if (!info.object || !onHoverFeature) {
            onHoverFeature?.(null);
            return;
          }
          const props = info.object.properties as AccommodationProperties;
          onHoverFeature({
            x: info.x,
            y: info.y,
            title: props.name,
            tag: props.type.toUpperCase().replace("_", " "),
            items: [
              { label: "Available Rooms", value: `${props.usableAvailableRooms} / ${props.totalRooms}`, status: props.usableAvailableRooms === 0 ? "critical" : "healthy" },
              { label: "Bed Capacity", value: `${props.availableBeds} beds open` },
              { label: "Emergency Buffer", value: props.isEmergencyBufferActivated ? "ACTIVATED" : "Standard", status: props.isEmergencyBufferActivated ? "warning" : "healthy" },
              { label: "Contact Hotline", value: props.contactNumber },
            ],
          });
        },
      })
    );
  }

  // 6. HOSPITALS & EMERGENCY CARE (Gated by visibility.hospitals)
  if (visibility.hospitals) {
    layers.push(
      new IconLayer({
        id: "analysis-hospitals-icons",
        data: hospitalData.features,
        pickable: true,
        getPosition: (d) => (d.geometry as { coordinates: [number, number] }).coordinates,
        getIcon: () => ({
          url: HOSPITAL_ICON_URL,
          width: 48,
          height: 48,
          anchorY: 24,
          anchorX: 24,
        }),
        getSize: 32,
        sizeScale: 1,
        sizeUnits: "pixels",
        onHover: (info) => {
          if (!info.object || !onHoverFeature) {
            onHoverFeature?.(null);
            return;
          }
          const props = info.object.properties as HospitalProperties;
          onHoverFeature({
            x: info.x,
            y: info.y,
            title: props.name,
            tag: props.type.toUpperCase().replace("_", " "),
            items: [
              { label: "Emergency Beds", value: `${props.emergencyCapacityBeds - props.occupiedEmergencyBeds} available`, status: props.occupiedEmergencyBeds / props.emergencyCapacityBeds > 0.75 ? "critical" : "healthy" },
              { label: "Ambulance Units", value: `${props.availableAmbulances} units active` },
              { label: "Corridor Access", value: props.corridorAccessStatus.toUpperCase().replace("_", " "), status: props.corridorAccessStatus === "at_risk" ? "warning" : "healthy" },
              { label: "Ghat Transit Time", value: `${props.transitTimeMinutes} min (${props.distanceFromHotspotKm} km)` },
            ],
          });
        },
      })
    );
  }

  // 7. EMERGENCY RESOURCES & FIELD UNITS (Gated by visibility.resources)
  if (visibility.resources) {
    layers.push(
      new IconLayer({
        id: "analysis-resources-icons",
        data: resourceData.features,
        pickable: true,
        getPosition: (d) => (d.geometry as { coordinates: [number, number] }).coordinates,
        getIcon: () => ({
          url: EMERGENCY_ICON_URL,
          width: 48,
          height: 48,
          anchorY: 24,
          anchorX: 24,
        }),
        getSize: 32,
        sizeScale: 1,
        sizeUnits: "pixels",
        onHover: (info) => {
          if (!info.object || !onHoverFeature) {
            onHoverFeature?.(null);
            return;
          }
          const props = info.object.properties as ResponseResourceProperties;
          onHoverFeature({
            x: info.x,
            y: info.y,
            title: props.label,
            tag: `${props.type.toUpperCase()} · ${props.availability.toUpperCase()}`,
            items: [
              { label: "Deployed Force", value: `${props.quantity} personnel` },
              { label: "Status", value: props.availability.toUpperCase(), status: props.availability === "deployed" ? "warning" : "healthy" },
              { label: "Deployment Lead", value: `${props.deploymentTimeMinutes} min` },
              { label: "Command Zone", value: props.assignedZone },
            ],
          });
        },
      })
    );
  }

  // 8. REGION PRESSURE LABELS & ANCHORS
  layers.push(
    new ScatterplotLayer<AnalysisRegion>({
      id: "analysis-pressure-points",
      data: regions,
      pickable: true,
      stroked: true,
      filled: true,
      radiusUnits: "meters",
      getPosition: (region) => region.center,
      getRadius: (region) => (region.id === selectedRegionId ? 145 : 100),
      getFillColor: (region) => [...trafficColors[region.trafficLevel], 240],
      getLineColor: [17, 17, 17, 255],
      getLineWidth: 3,
      onClick: (info) => {
        if (info.object) onSelectRegion(info.object);
      },
    })
  );

  if (visibility.labels ?? true) {
    layers.push(
      new TextLayer<AnalysisRegion>({
        id: "analysis-region-labels",
        data: regions,
        getPosition: (region) => region.center,
        getText: (region) => `${region.name.split(" ")[0]}  ${region.pressureIndex}`,
        getSize: 12,
        getColor: [17, 17, 17, 255],
        getPixelOffset: [12, -18],
        background: true,
        getBackgroundColor: [255, 253, 248, 230],
        backgroundPadding: [5, 4],
        billboard: true,
      })
    );
  }

  // 9. OTP2 TACTICAL MULTIMODAL ROUTE & EVACUATION CORRIDOR
  if (activeOtpRoute && activeOtpRoute.coordinates && activeOtpRoute.coordinates.length >= 2) {
    layers.push(
      new PathLayer({
        id: "otp2-active-route-glow",
        data: [{ path: activeOtpRoute.coordinates }],
        getPath: (d: any) => d.path,
        getColor: [0, 240, 255, 120], // Glowing neon cyan halo
        getWidth: 14,
        widthMinPixels: 8,
        capRounded: true,
        jointRounded: true,
      }),
      new PathLayer({
        id: "otp2-active-route-core",
        data: [{ path: activeOtpRoute.coordinates }],
        getPath: (d: any) => d.path,
        getColor: [0, 255, 213, 255], // Radiant emerald-cyan core
        getWidth: 5,
        widthMinPixels: 4,
        capRounded: true,
        jointRounded: true,
      }),
      new ScatterplotLayer({
        id: "otp2-route-nodes",
        data: [
          {
            position: activeOtpRoute.coordinates[0],
            color: [52, 199, 89, 255], // Green origin
            radius: 12,
            label: activeOtpRoute.originLabel || "Route Origin",
          },
          {
            position: activeOtpRoute.coordinates[activeOtpRoute.coordinates.length - 1],
            color: [255, 159, 10, 255], // Amber destination
            radius: 12,
            label: activeOtpRoute.destLabel || "Safe Destination",
          },
        ],
        getPosition: (d: any) => d.position,
        getFillColor: (d: any) => d.color,
        getLineColor: [255, 255, 255, 255],
        stroked: true,
        lineWidthMinPixels: 2.5,
        radiusMinPixels: 8,
        radiusMaxPixels: 14,
        pickable: true,
        onHover: (info) => {
          if (!info.object || !onHoverFeature) {
            onHoverFeature?.(null);
            return;
          }
          onHoverFeature({
            x: info.x,
            y: info.y,
            title: info.object.label,
            tag: "OTP2 TACTICAL WAYPOINT",
            items: [
              { label: "Engine", value: activeOtpRoute.source, status: "healthy" },
              { label: "Estimated Duration", value: `${activeOtpRoute.durationMinutes} min` },
              { label: "Transit Distance", value: `${(activeOtpRoute.walkDistanceMeters / 1000).toFixed(2)} km` },
              { label: "Transit Legs", value: `${activeOtpRoute.legsCount} segment(s)` },
            ],
          });
        },
      })
    );
  }

  return layers;
}

function canRenderMap() {
  if (typeof window === "undefined") return false;
  return "WebGLRenderingContext" in window;
}

export function AnalysisMap({
  regions,
  selectedRegionId,
  onSelectRegion,
  mapStyleUrl = "",
  visibility,
  geographicModel,
  activeOtpRoute,
  simulatedCrowd,
  antiHerdingActive,
}: AnalysisMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const overlayRef = useRef<MapboxOverlay | null>(null);
  const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [hoverTooltip, setHoverTooltip] = useState<HoverTooltipState>(null);

  const selectedRegion = selectedRegionId ? regions.find((region) => region.id === selectedRegionId) : undefined;

  const selectRegion = useCallback(
    (region: AnalysisRegion) => {
      onSelectRegion(region);
      mapRef.current?.flyTo({ center: region.center, zoom: 13.9, duration: 700 });
    },
    [onSelectRegion]
  );

  useEffect(() => {
    if (!mapContainerRef.current || !canRenderMap()) {
      setMapStatus("unavailable");
      return;
    }

    let map: MapLibreMap | null = null;
    let overlay: MapboxOverlay | null = null;

    try {
      map = new MapLibreMap({
        container: mapContainerRef.current,
        style: mapStyleUrl || defaultAnalysisMapStyle,
        center: [73.792, 20.006],
        zoom: 12.8,
        attributionControl: false,
      });
      map.addControl(new AttributionControl({ compact: true }), "bottom-right");
      overlay = new MapboxOverlay({ interleaved: false, layers: [] });
      map.addControl(overlay as unknown as IControl);
      map.on("load", () => setMapStatus("ready"));
      map.on("error", () => setMapStatus("unavailable"));
      mapRef.current = map;
      overlayRef.current = overlay;
    } catch {
      window.setTimeout(() => setMapStatus("unavailable"), 0);
    }

    return () => {
      overlay?.finalize();
      map?.remove();
      mapRef.current = null;
      overlayRef.current = null;
    };
  }, [mapStyleUrl]);

  useEffect(() => {
    if (selectedRegion && mapRef.current) {
      mapRef.current.flyTo({ center: selectedRegion.center, zoom: 13.9, duration: 700 });
    }
  }, [selectedRegion]);

  useEffect(() => {
    if (!overlayRef.current || regions.length === 0) return;
    overlayRef.current.setProps({
      layers: createAnalysisDeckLayers({
        regions,
        selectedRegionId,
        onSelectRegion: selectRegion,
        visibility,
        geographicModel,
        activeOtpRoute,
        onHoverFeature: setHoverTooltip,
        simulatedCrowd,
        antiHerdingActive,
      }),
    });
  }, [regions, selectedRegionId, selectRegion, visibility, geographicModel, activeOtpRoute, simulatedCrowd, antiHerdingActive]);

  useEffect(() => {
    if (activeOtpRoute && activeOtpRoute.coordinates && activeOtpRoute.coordinates.length >= 2 && mapRef.current) {
      const midIdx = Math.floor(activeOtpRoute.coordinates.length / 2);
      mapRef.current.flyTo({ center: activeOtpRoute.coordinates[midIdx], zoom: 14.1, duration: 900 });
    }
  }, [activeOtpRoute]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleResetNorth = () => mapRef.current?.resetNorthPitch();
  const handleLocateHotspot = () => {
    if (selectedRegion && mapRef.current) {
      mapRef.current.flyTo({ center: selectedRegion.center, zoom: 14.5, duration: 700 });
    }
  };

  return (
    <div className="analysis-map-shell" data-testid="analysis-map-surface">
      <div
        className="analysis-map-canvas"
        ref={mapContainerRef}
        aria-label="Interactive event traffic and pressure map"
      >
        {mapStatus === "unavailable" && (
          <div className="map-status-message" role="status">
            <strong>Map tiles unavailable</strong>
            <span>The incident briefing and zone controls are still available.</span>
          </div>
        )}
        {mapStatus === "loading" && (
          <div className="map-loading-message" role="status">
            <span className="live-beacon" aria-hidden="true" />
            Loading city map
          </div>
        )}

        {/* PRD § 7 Interactive Inspection Tooltip */}
        {hoverTooltip && (
          <div
            className="map-feature-tooltip"
            style={{ left: `${hoverTooltip.x}px`, top: `${hoverTooltip.y}px` }}
            role="tooltip"
          >
            <div className="tooltip-title">
              <span>{hoverTooltip.title}</span>
              <span className="tooltip-type-tag">{hoverTooltip.tag}</span>
            </div>
            <div className="tooltip-grid">
              {hoverTooltip.items.map((item) => (
                <div key={item.label} className="tooltip-item">
                  <span className="tooltip-item-label">{item.label}</span>
                  <span
                    className={`tooltip-item-val ${
                      item.status ? `tooltip-item-val--${item.status}` : ""
                    }`}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="map-bottom-controls" aria-label="Map controls and scale">
          <div className="map-nav-stack" aria-label="Map zoom and navigation">
            <button suppressHydrationWarning
              type="button"
              className="map-nav-btn"
              onClick={handleZoomIn}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
            <button suppressHydrationWarning
              type="button"
              className="map-nav-btn"
              onClick={handleZoomOut}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Minus size={16} aria-hidden="true" />
            </button>
            <button suppressHydrationWarning
              type="button"
              className="map-nav-btn"
              onClick={handleResetNorth}
              aria-label="Reset orientation"
              title="Reset orientation"
            >
              <Compass size={16} aria-hidden="true" />
            </button>
            <button suppressHydrationWarning
              type="button"
              className="map-nav-btn"
              onClick={handleLocateHotspot}
              aria-label="Locate active incident"
              title="Locate active incident"
            >
              <LocateFixed size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="map-scale-meter" aria-label="Geographic scale">
            <div className="scale-readings">
              <span>0</span>
              <span>500 m</span>
              <span>1 km</span>
            </div>
            <div className="scale-ruler">
              <span className="scale-segment scale-segment--fill" />
              <span className="scale-segment" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}







