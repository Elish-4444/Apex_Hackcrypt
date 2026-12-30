import { describe, expect, it, vi } from "vitest";
import { createAnalysisDeckLayers } from "./analysis-map";
import type { AnalysisRegion } from "./analysis-map.types";
const regions: AnalysisRegion[] = [
  {
    id: "ramkund",
    name: "Ramkund-Panchavati ghats",
    aliases: ["ramkund", "panchavati", "bathing core"],
    center: [73.792, 20.006],
    polygon: [
      [73.79, 20],
      [73.794, 20],
      [73.794, 20.009],
      [73.79, 20.009],
    ],
    pressureIndex: 92,
    tier: "critical",
    timeToBreachMinutes: 39,
    trafficPath: [
      [73.778, 20.021],
      [73.792, 20.006],
    ],
    trafficLevel: "heavy",
    slackCapacity: 0,
  },
  {
    id: "rail",
    name: "Nashik Road rail precinct",
    aliases: ["nashik road", "rail", "transit hub"],
    center: [73.842, 19.956],
    polygon: [
      [73.84, 19.95],
      [73.846, 19.95],
      [73.846, 19.96],
      [73.84, 19.96],
    ],
    pressureIndex: 81,
    tier: "warning",
    timeToBreachMinutes: 52,
    trafficPath: [
      [73.83, 19.94],
      [73.842, 19.956],
    ],
    trafficLevel: "slow",
    slackCapacity: 1200,
  },
];

describe("createAnalysisDeckLayers", () => {
  it("composes a full analytical layer stack when all channels are enabled", () => {
    const layers = createAnalysisDeckLayers({
      regions,
      selectedRegionId: "ramkund",
      onSelectRegion: vi.fn(),
      visibility: { crowd: true, cameras: true, hotels: true, hospitals: true, resources: true, contours: true, heatmap: true, traffic: true, transfers: true, labels: true },
    });

    expect(layers.map((layer) => layer.id)).toEqual(expect.arrayContaining([
      "analysis-region-polygons",
      "analysis-pressure-heat",
      "analysis-pressure-contours",
      "analysis-traffic-paths",
      "analysis-capacity-transfers",
      "analysis-pressure-points",
      "analysis-region-labels",
    ]));
  });

  it("uses the Dispatch Instrument orange for the selected crowd area", () => {
    const layers = createAnalysisDeckLayers({
      regions,
      selectedRegionId: "ramkund",
      onSelectRegion: vi.fn(),
      visibility: { crowd: true, cameras: true, hotels: true, hospitals: true, resources: true, contours: true, heatmap: true, traffic: true, transfers: true, labels: true },
    });
    const polygonLayer = layers.find((layer) => layer.id === "analysis-region-polygons");
    const getFillColor = (polygonLayer?.props as Record<string, unknown>).getFillColor as (feature: { properties: { id: string } }) => number[];

    expect(getFillColor({ properties: { id: "ramkund" } })).toEqual([244, 91, 19, 56]);
  });
});
