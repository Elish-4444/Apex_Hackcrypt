import { describe, expect, it } from "vitest";
import { rankRegions } from "./region-search";
import type { AnalysisRegion } from "./analysis-map.types";

const regions: AnalysisRegion[] = [
  {
    id: "ramkund",
    name: "Ramkund-Panchavati ghats",
    aliases: ["ramkund", "panchavati", "bathing core"],
    center: [73.792, 20.006],
    polygon: [[73.79, 20], [73.794, 20], [73.794, 20.009], [73.79, 20.009]],
    pressureIndex: 92,
    tier: "critical",
    timeToBreachMinutes: 39,
    trafficPath: [[73.778, 20.021], [73.792, 20.006]],
    trafficLevel: "heavy",
    slackCapacity: 0,
  },
  {
    id: "rail",
    name: "Nashik Road rail precinct",
    aliases: ["nashik road", "rail", "transit hub"],
    center: [73.842, 19.956],
    polygon: [[73.84, 19.95], [73.846, 19.95], [73.846, 19.96], [73.84, 19.96]],
    pressureIndex: 81,
    tier: "warning",
    timeToBreachMinutes: 54,
    trafficPath: [[73.813, 19.94], [73.842, 19.956]],
    trafficLevel: "slow",
    slackCapacity: 1200,
  },
];

describe("rankRegions", () => {
  it("ranks an exact alias match ahead of weaker name matches", () => {
    expect(rankRegions("rail", regions).map((region) => region.id)).toEqual(["rail"]);
  });

  it("returns an empty list for blank or unknown search terms", () => {
    expect(rankRegions("", regions)).toEqual([]);
    expect(rankRegions("airport", regions)).toEqual([]);
  });
});
