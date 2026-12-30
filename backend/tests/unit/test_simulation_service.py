from app.schemas.simulation import SimulationRequest
from app.services.simulation.service import SimulationService


BASELINE = {
    "weather": {"heatIndexC": 31.0},
    "zones": [
        {
            "id": "zone-ramkund",
            "name": "Ramkund",
            "estimatedCrowd": 8_000,
            "safeCapacity": 10_000,
            "surgeCapacity": 12_000,
            "density": 3.2,
            "flowRate": 100.0,
        },
        {
            "id": "zone-tapovan",
            "name": "Tapovan",
            "estimatedCrowd": 4_000,
            "safeCapacity": 12_000,
            "surgeCapacity": 15_000,
            "density": 1.4,
            "flowRate": 60.0,
        },
    ],
}


def service() -> SimulationService:
    return SimulationService(
        snapshot_provider=lambda: BASELINE,
        accommodation_provider=lambda: [
            {"totalBeds": 10_000, "occupiedBeds": 7_000, "availableSlackBeds": 3_000}
        ],
        air_quality_provider=lambda: [{"usAqi": 65}],
    )


def test_same_scenario_produces_the_same_projected_state() -> None:
    request = SimulationRequest(
        scenarioName="Repeatable surge",
        zoneId="zone-ramkund",
        crowdMultiplier=1.5,
        inflowMultiplier=1.4,
        trafficCongestionPercent=85,
        availableResourcePercent=60,
    )

    first = service().run(request)
    second = service().run(request)

    assert first.projected == second.projected
    assert first.deltas == second.deltas
    assert first.alerts == second.alerts
    assert first.recommendations == second.recommendations


def test_crowd_and_traffic_surge_changes_multiple_downstream_metrics() -> None:
    result = service().run(
        SimulationRequest(
            scenarioName="Ritual egress surge",
            zoneId="zone-ramkund",
            crowdMultiplier=2.0,
            inflowMultiplier=1.8,
            outflowMultiplier=0.7,
            trafficCongestionPercent=92,
            accommodationDemandBeds=4_500,
            availableResourcePercent=45,
        )
    )

    assert result.projected.crowd > result.baseline.crowd
    assert result.projected.densityPeoplePerSqM > result.baseline.densityPeoplePerSqM
    assert result.projected.trafficCongestionPercent > result.baseline.trafficCongestionPercent
    assert result.projected.emergencyResponseMinutes > result.baseline.emergencyResponseMinutes
    assert result.projected.accommodationPressurePercent > result.baseline.accommodationPressurePercent
    assert result.projected.overallRiskScore > result.baseline.overallRiskScore
    assert result.projected.overallRiskTier == "critical"
    assert {alert.code for alert in result.alerts} >= {
        "crowd_capacity_exceeded",
        "mobility_gridlock_risk",
    }
    assert any(item.action == "Verify and open crowd dispersal routes" for item in result.recommendations)


def test_added_transit_and_resources_reduce_mobility_and_response_pressure() -> None:
    constrained = service().run(
        SimulationRequest(
            scenarioName="Constrained response",
            zoneId="zone-ramkund",
            crowdMultiplier=1.6,
            transitCapacityMultiplier=0.5,
            availableResourcePercent=40,
        )
    )
    reinforced = service().run(
        SimulationRequest(
            scenarioName="Reinforced response",
            zoneId="zone-ramkund",
            crowdMultiplier=1.6,
            transitCapacityMultiplier=2.0,
            availableResourcePercent=100,
        )
    )

    assert reinforced.projected.trafficCongestionPercent < constrained.projected.trafficCongestionPercent
    assert reinforced.projected.emergencyResponseMinutes < constrained.projected.emergencyResponseMinutes
    assert reinforced.projected.overallRiskScore < constrained.projected.overallRiskScore


def test_horizon_accumulates_net_flow_into_projected_crowd() -> None:
    immediate = service().run(
        SimulationRequest(
            scenarioName="Immediate state",
            zoneId="zone-ramkund",
            horizonMinutes=0,
            inflowMultiplier=3.0,
            outflowMultiplier=0.0,
        )
    )
    later = service().run(
        SimulationRequest(
            scenarioName="Three hour state",
            zoneId="zone-ramkund",
            horizonMinutes=180,
            inflowMultiplier=3.0,
            outflowMultiplier=0.0,
        )
    )

    assert immediate.projected.crowd == 8_000
    assert later.projected.crowd == 62_000
    assert later.projected.timeToBreachMinutes == 0


def test_emergency_delay_gets_actionable_resource_recommendation() -> None:
    result = service().run(
        SimulationRequest(
            scenarioName="No field resources",
            zoneId="zone-ramkund",
            availableResourcePercent=0,
        )
    )

    assert "emergency_response_delay" in {alert.code for alert in result.alerts}
    assert any(
        recommendation.action == "Stage additional emergency response resources"
        for recommendation in result.recommendations
    )
    assert all(
        recommendation.action != "Continue monitoring source freshness and zone flow"
        for recommendation in result.recommendations
    )


def test_simulation_reports_actual_weather_source_state() -> None:
    cold_snapshot = {**BASELINE, "sourceContext": {"open_meteo": {"status": "not_refreshed", "classification": "near_realtime"}}}
    cold_service = SimulationService(
        snapshot_provider=lambda: cold_snapshot,
        accommodation_provider=lambda: [],
        air_quality_provider=lambda: [],
    )

    result = cold_service.run(SimulationRequest(scenarioName="Cold start"))

    weather_source = next(
        item for item in result.inputSources if item["metric"] == "weather"
    )
    assert weather_source["sourceType"] == "configured_or_simulated:not_refreshed"


def test_traffic_is_clamped_before_response_and_risk_calculation() -> None:
    result = service().run(
        SimulationRequest(
            scenarioName="Extreme rain",
            zoneId="zone-ramkund",
            precipitationMm=500,
        )
    )

    assert result.projected.trafficCongestionPercent == 100
    assert result.projected.emergencyResponseMinutes == 17.0
