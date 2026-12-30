import { describe, expect, it, vi } from "vitest";

import { createVantageDataSource } from "./data-source";

describe("data source selection", () => {
  it("never calls mock data after a live request fails", async () => {
    const live = { getSnapshot: vi.fn().mockRejectedValue(new Error("offline")) };
    const mock = { getSnapshot: vi.fn() };
    const source = createVantageDataSource({ useMockData: false, live, mock });

    await expect(source.getSnapshot()).rejects.toThrow("offline");
    expect(mock.getSnapshot).not.toHaveBeenCalled();
  });

  it("selects mock data only in explicit mock mode", async () => {
    const live = { getSnapshot: vi.fn() };
    const mock = { getSnapshot: vi.fn().mockResolvedValue({ zones: [] }) };
    const source = createVantageDataSource({ useMockData: true, live, mock });

    await source.getSnapshot();

    expect(mock.getSnapshot).toHaveBeenCalledOnce();
    expect(live.getSnapshot).not.toHaveBeenCalled();
  });

  it("does not call mock alerts when live alerts fail", async () => {
    const live = {
      getSnapshot: vi.fn(),
      getAlerts: vi.fn().mockRejectedValue(new Error("503 persistence unavailable")),
    };
    const mock = {
      getSnapshot: vi.fn(),
      getAlerts: vi.fn().mockResolvedValue([]),
    };
    const source = createVantageDataSource({ useMockData: false, live, mock });

    await expect(source.getAlerts!()).rejects.toThrow("503 persistence unavailable");
    expect(mock.getAlerts).not.toHaveBeenCalled();
  });

  it("does not call mock incidents when live incidents fail", async () => {
    const live = {
      getSnapshot: vi.fn(),
      getIncidents: vi.fn().mockRejectedValue(new Error("500 internal server error")),
    };
    const mock = {
      getSnapshot: vi.fn(),
      getIncidents: vi.fn().mockResolvedValue([]),
    };
    const source = createVantageDataSource({ useMockData: false, live, mock });

    await expect(source.getIncidents!()).rejects.toThrow("500 internal server error");
    expect(mock.getIncidents).not.toHaveBeenCalled();
  });
});
