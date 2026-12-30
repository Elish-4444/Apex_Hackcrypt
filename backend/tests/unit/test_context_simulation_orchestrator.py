import pytest
from app.schemas.simulation import ContextualSimulationRequest
from app.services.orchestration.context_simulation_agent import context_simulation_orchestrator


@pytest.mark.asyncio
async def test_orchestrator_cultural_event_scenario():
    """Verify context extraction, tool execution, and synthesis for a cultural event."""
    req = ContextualSimulationRequest(
        query="People are gathering near Location X for a large regional cultural event, and congestion is increasing.",
        zoneId="zone-panchavati",
        overrideCrowd=12_000,
    )
    result = await context_simulation_orchestrator.run(req)

    # 1. Context Extraction Verification
    assert result.context.eventType == "cultural_festival"
    assert result.context.crowdSize == 12_000
    assert result.context.movementFlow in ["unidirectional_procession", "stationary_congregation"]

    # 2. Mathematical Models Output in Metrics
    assert "densityPeoplePerSqM" in result.metrics
    assert "walkingVelocityKmH" in result.metrics
    assert "trafficCongestionPercent" in result.metrics
    assert result.metrics["walkingVelocityKmH"] > 0

    # 3. GeoJSON Structure
    assert result.geoJson.get("type") == "FeatureCollection"
    assert len(result.geoJson.get("features", [])) >= 2

    # 4. Left Panel Content
    assert result.leftPanel.title != ""
    assert len(result.leftPanel.whyItMatters) >= 2
    assert result.leftPanel.causeIntelligence.confidence >= 0.80
    assert result.leftPanel.forecast.projectedPeakCrowd > 12_000
    assert len(result.leftPanel.forecast.timeSeries) == 5
    assert len(result.leftPanel.recommendedActions) >= 1

    # 5. Tools Invoked
    assert len(result.toolsInvoked) >= 3


@pytest.mark.asyncio
async def test_orchestrator_protest_scenario():
    """Verify protest context extraction and perimeter cordon action."""
    req = ContextualSimulationRequest(
        query="High-intensity protest demonstration reported blocking arterial routes near Old Bridge.",
        zoneId="zone-ramkund",
        overrideCrowd=7_500,
    )
    result = await context_simulation_orchestrator.run(req)

    assert result.context.eventType == "protest"
    assert "perimeter" in result.leftPanel.recommendedActions[0].action.lower()
    assert result.metrics["trafficCongestionPercent"] >= 75
