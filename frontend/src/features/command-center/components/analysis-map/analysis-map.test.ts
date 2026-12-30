import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AnalysisMap, defaultAnalysisMapStyle } from "./analysis-map";

describe("defaultAnalysisMapStyle", () => {
  it("provides a real geographic raster source when no provider style is configured", () => {
    expect(defaultAnalysisMapStyle.sources.openstreetmap).toMatchObject({ type: "raster" });
    expect(defaultAnalysisMapStyle.layers).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: "raster", source: "openstreetmap" })]),
    );
  });
});

describe("AnalysisMap", () => {
  it("renders only the controlled geospatial surface", () => {
    render(
      React.createElement(AnalysisMap, {
        regions: [],
        selectedRegionId: undefined,
        onSelectRegion: vi.fn(),
        visibility: {
          crowd: true,
          cameras: true,
          hotels: false,
          hospitals: false,
          resources: false,
          contours: true,
          heatmap: true,
          traffic: false,
          transfers: false,
          labels: true,
        },
      }),
    );

    expect(screen.getByTestId("analysis-map-surface")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: /search analysis area/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /analytical layers/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /analysis areas/i })).not.toBeInTheDocument();
  });
});
