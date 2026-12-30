import { describe, expect, it } from "vitest";
import { vantageDataService } from "./vantage-data-service";

describe("vantageDataService", () => {
  it("returns all 5 simulation horizons defined in PRD", async () => {
    const horizons = await vantageDataService.getSimulationHorizons();
    expect(horizons).toHaveLength(5);
    expect(horizons.map((h) => h.horizonMinutes)).toEqual([0, 15, 30, 45, 60]);
  });

  it("resolves dynamic geographic model with high-accuracy GeoJSON features", async () => {
    const geo = await vantageDataService.getGeographicModel(0);
    expect(geo.crowdClusters.features.length).toBeGreaterThanOrEqual(4);
    expect(geo.trafficRoutes.features.length).toBeGreaterThanOrEqual(5);
    expect(geo.publicCameras.features.length).toBeGreaterThanOrEqual(5);
    expect(geo.accommodations.features.length).toBeGreaterThanOrEqual(4);
    expect(geo.hospitals.features.length).toBeGreaterThanOrEqual(3);
    expect(geo.resources.features.length).toBeGreaterThanOrEqual(4);

    // Verify Route 12 properties match PRD § 26
    const road12 = geo.trafficRoutes.features.find((f) => f.id === "route-road-12");
    expect(road12).toBeDefined();
    expect(road12?.properties.congestionPercent).toBe(86);
    expect(road12?.properties.delayedBusesCount).toBe(17);
  });

  it("updates bottleneck congestion and heatpoint weights over timeline horizons", async () => {
    const geoNow = await vantageDataService.getGeographicModel(0);
    const geo15 = await vantageDataService.getGeographicModel(15);
    const geo60 = await vantageDataService.getGeographicModel(60);

    const road12Now = geoNow.trafficRoutes.features.find((f) => f.id === "route-road-12");
    const road1215 = geo15.trafficRoutes.features.find((f) => f.id === "route-road-12");
    const road1260 = geo60.trafficRoutes.features.find((f) => f.id === "route-road-12");

    expect(road12Now?.properties.congestionPercent).toBe(86);
    expect(road1215?.properties.congestionPercent).toBe(94); // Escalated
    expect(road1260?.properties.congestionPercent).toBeLessThan(50); // Dispersed
  });

  it("provides evidentiary cause intelligence with supporting signals", async () => {
    const causeInfo = await vantageDataService.getCauseIntelligence("zone-ramkund");
    expect(causeInfo.inferredCause).toBe("religious_pilgrimage");
    expect(causeInfo.confidencePercent).toBe(88);
    expect(causeInfo.supportingSignals.length).toBeGreaterThanOrEqual(3);
    expect(causeInfo.supportingSignals[0].signalType).toBe("cctv_flow");
  });

  it("synthesizes 3 actionable strategies with trade-off scorecards based on officer context", async () => {
    const strategies = await vantageDataService.synthesizeStrategies({
      zoneId: "zone-ramkund",
      zoneName: "Ramkund Sacred Ghats",
      cause: "religious_pilgrimage",
      expectedDurationMinutes: 90,
      availablePersonnel: {
        policeOfficers: 45,
        trafficMarshals: 16,
        paramedicsAmbulances: 8,
        volunteers: 30,
      },
      operationalConstraints: {
        allowVehicularRestriction: true,
        requireHospitalGreenCorridor: true,
        allowFootbridgeClosure: false,
        activateEmergencyBufferBeds: true,
      },
    });

    expect(strategies).toHaveLength(3);
    expect(strategies[0].strategyNumber).toBe(1);
    expect(strategies[0].impactScorecard.peakDensityReductionPercent).toBe(-31);
    expect(strategies[1].category).toBe("traffic_reroute");
    expect(strategies[1].impactScorecard.criticalZonesDelta).toEqual({ from: 3, to: 2 });
  });

  it("generates multi-agency execution directives for authorized strategy", async () => {
    const strategies = await vantageDataService.synthesizeStrategies({
      zoneId: "zone-ramkund",
      zoneName: "Ramkund Sacred Ghats",
      cause: "religious_pilgrimage",
      expectedDurationMinutes: 90,
      availablePersonnel: {
        policeOfficers: 40,
        trafficMarshals: 12,
        paramedicsAmbulances: 6,
        volunteers: 20,
      },
      operationalConstraints: {
        allowVehicularRestriction: true,
        requireHospitalGreenCorridor: true,
        allowFootbridgeClosure: false,
        activateEmergencyBufferBeds: true,
      },
    });

    const directives = await vantageDataService.generateAgencyDirectives(strategies[0], {
      zoneId: "zone-ramkund",
      zoneName: "Ramkund Sacred Ghats",
      cause: "religious_pilgrimage",
      expectedDurationMinutes: 90,
      availablePersonnel: {
        policeOfficers: 40,
        trafficMarshals: 12,
        paramedicsAmbulances: 6,
        volunteers: 20,
      },
      operationalConstraints: {
        allowVehicularRestriction: true,
        requireHospitalGreenCorridor: true,
        allowFootbridgeClosure: false,
        activateEmergencyBufferBeds: true,
      },
    });

    expect(directives.length).toBeGreaterThanOrEqual(4);
    const departments = directives.map((d) => d.department);
    expect(departments).toContain("police");
    expect(departments).toContain("traffic");
    expect(departments).toContain("medical");
    expect(departments).toContain("transit");
  });
});
