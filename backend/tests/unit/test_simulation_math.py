import pytest
from app.schemas.simulation import (
    AntiHerdingOptimizationRequest,
    SimulationRequest,
)
from app.services.simulation.service import SimulationService


BASELINE_HOTSPOT = {
    "weather": {"heatIndexC": 32.5},
    "trafficCongestionPercent": 25.0,
    "zones": [
        {
            "id": "zone-ramkund",
            "name": "Ramkund Sacred Basin",
            "estimatedCrowd": 12_000,
            "safeCapacity": 12_000,
            "surgeCapacity": 18_000,
            "density": 4.44,
            "flowRate": 120.0,
        },
        {
            "id": "zone-panchavati",
            "name": "Panchavati Karanja",
            "estimatedCrowd": 4_000,
            "safeCapacity": 5_000,
            "surgeCapacity": 8_000,
            "density": 2.2,
            "flowRate": 50.0,
        },
    ],
}

ACCOMMODATION_BASELINE = [
    {
        "sectorId": "zone-ramkund",
        "sectorName": "Ramkund Ghats",
        "totalBeds": 1_320,
        "occupiedBeds": 1_320,
        "availableSlackBeds": 0,
    },
    {
        "sectorId": "zone-panchavati",
        "sectorName": "Panchavati",
        "totalBeds": 1_480,
        "occupiedBeds": 1_472,
        "availableSlackBeds": 8,
    },
    {
        "sectorId": "zone-tapovan",
        "sectorName": "Tapovan Mega Staging Grounds",
        "totalBeds": 18_500,
        "occupiedBeds": 2_600,
        "availableSlackBeds": 15_900,
    },
]


def create_test_service() -> SimulationService:
    return SimulationService(
        snapshot_provider=lambda: BASELINE_HOTSPOT,
        accommodation_provider=lambda: ACCOMMODATION_BASELINE,
        air_quality_provider=lambda: [{"usAqi": 48}],
    )


def test_scenario_1_low_footfall_1000_people():
    """Scenario 1: 1,000 visitors (Low footfall, free flow, zero bed shortage, normal tier)."""
    service = create_test_service()
    req = SimulationRequest(
        scenarioName="Low Footfall Morning",
        zoneId="zone-ramkund",
        targetZoneCrowd=1_000,
        horizonMinutes=0,
        trafficCongestionPercent=18,
    )
    res = service.run(req)
    proj = res.projected

    # 1. Crowd & Fruin Density
    assert proj.crowd == 1_000
    assert proj.densityPeoplePerSqM < 1.0  # low density

    # 2. Weidmann Pedestrian Flow Velocity
    assert proj.walkingVelocityKmH >= 4.2  # brisk walking pace (~4.5 km/h)

    # 3. Utilization & TTB
    assert proj.utilizationPercent < 15.0  # safe
    assert proj.timeToBreachMinutes is None  # no breach expected

    # 4. Mobility & Transit
    assert proj.trafficCongestionPercent <= 25
    assert proj.delayedBusesCount == 0

    # 5. Hospitality
    assert proj.bedShortageCount == 0

    # 6. Overall Risk Tier
    assert proj.overallRiskTier == "normal"
    assert len([a for a in res.alerts if a.severity == "critical"]) == 0


def test_scenario_2_warning_surge_10000_people():
    """Scenario 2: 10,000 visitors (Approaching safe capacity, walking speed slows, warning tier)."""
    service = create_test_service()
    req = SimulationRequest(
        scenarioName="Pre-Ritual Gathering",
        zoneId="zone-ramkund",
        targetZoneCrowd=10_000,
        horizonMinutes=15,
        inflowMultiplier=1.1,
    )
    res = service.run(req)
    proj = res.projected

    # Density & Speed
    assert proj.densityPeoplePerSqM >= 3.0
    assert 1.5 <= proj.walkingVelocityKmH <= 3.5  # slowed walking pace

    # Utilization approaching threshold
    assert proj.utilizationPercent >= 80.0

    # Finite Time to Breach calculated
    assert proj.timeToBreachMinutes is not None
    assert proj.timeToBreachMinutes > 0

    # Alert generation
    alert_codes = {a.code for a in res.alerts}
    assert "crowd_near_capacity" in alert_codes or "crowd_capacity_exceeded" in alert_codes


def test_scenario_3_auspicious_peak_surge_22000_people():
    """Scenario 3: 22,000 visitors (Peak Snan, severe crush, standstill velocity, gridlock, bed shortage)."""
    service = create_test_service()
    req = SimulationRequest(
        scenarioName="Auspicious Shahi Snan Peak Surge",
        zoneId="zone-ramkund",
        targetZoneCrowd=22_000,
        horizonMinutes=0,
        trafficCongestionPercent=96,
        accommodationCapacityBeds=2_800,  # Core Ramkund + Panchavati capacity
    )
    res = service.run(req)
    proj = res.projected

    # 1. Severe Density & Standstill Speed
    assert proj.densityPeoplePerSqM >= 7.0
    assert proj.walkingVelocityKmH <= 0.6  # Standstill / crawling crush pace

    # 2. Critical Utilization & Immediate Breach
    assert proj.utilizationPercent >= 180.0
    assert proj.timeToBreachMinutes == 0  # BREACHED

    # 3. Severe Traffic & Delayed Transit Fleet
    assert proj.trafficCongestionPercent >= 90
    assert proj.delayedBusesCount >= 18  # At least 18 buses halted

    # 4. Critical Hospitality Shortage in Core Sector
    assert proj.accommodationDemandBeds >= 8_000
    assert proj.bedShortageCount >= 5_000  # Over 5,000 beds shortage beyond 2,800 core beds

    # 5. Critical Alerts
    assert proj.overallRiskTier == "critical"
    alert_codes = {a.code for a in res.alerts}
    assert "crowd_capacity_exceeded" in alert_codes
    assert "mobility_gridlock_risk" in alert_codes
    assert "bed_shortage_crisis" in alert_codes


def test_scenario_4_anti_herding_mitigation_active():
    """Scenario 4: 22,000 visitors with Anti-Herding Rebalancer ACTIVE (Tapovan absorbs demand)."""
    service = create_test_service()
    req = SimulationRequest(
        scenarioName="Auspicious Peak Surge with Vantage Rebalance",
        zoneId="zone-ramkund",
        targetZoneCrowd=22_000,
        horizonMinutes=0,
        antiHerdingActive=True,  # Operator executes Anti-Herding Rebalancer!
        accommodationCapacityBeds=2_800,
    )
    res = service.run(req)
    proj = res.projected

    # 1. Anti-Herding Active Flags
    assert proj.antiHerdingRebalanceActive is True
    assert proj.antiHerdingTargetSector == "zone-tapovan"

    # 2. Crowd Volume in Sacred Basin Reduced by ~35%
    assert proj.crowd < 22_000
    assert proj.densityPeoplePerSqM < 6.0  # Safe from trample hazard

    # 3. Bed Shortage Drops to ZERO (Tapovan Mega Tent City absorbs demand)
    assert proj.bedShortageCount == 0

    # 4. MSRTC Feeder Shuttles Staged
    assert proj.antiHerdingShuttlesNeeded >= 18

    # 5. Time-To-Breach Extended by Buffer (+45 mins)
    assert proj.timeToBreachMinutes is not None
    assert proj.timeToBreachMinutes >= 45

    # 6. Anti-herding Alert and Recommendation Active
    alert_codes = {a.code for a in res.alerts}
    assert "anti_herding_mitigation_active" in alert_codes
    assert any("Tapovan" in r.action or "Tapovan" in r.reason for r in res.recommendations)


def test_scenario_5_anti_herding_optimization_endpoint():
    """Scenario 5: Direct Cross-Sector Anti-Herding Optimization Calculation."""
    service = create_test_service()
    opt_req = AntiHerdingOptimizationRequest(
        sourceZoneId="zone-ramkund",
        targetSectorId="zone-tapovan",
        simulatedCrowd=22_000,
    )
    opt_res = service.optimize_anti_herding(opt_req)

    # 35% crowd diversion
    assert opt_res.divertedCrowdCount == 7_700
    assert opt_res.sourceCrowdAfter == 14_300

    # Feeder shuttles allocated
    assert opt_res.feederShuttlesRequired >= 18

    # Bed shortages resolved
    assert opt_res.coreBedShortageBefore > 0
    assert opt_res.coreBedShortageAfter < opt_res.coreBedShortageBefore

    # Slack beds utilized in Tapovan
    assert opt_res.slackBedsUtilized > 0
    assert opt_res.remainingSlackBedsInTarget > 10_000  # Plenty of beds remain in Tapovan

    # Transfer arc geo-coordinates (Origin: Ramkund, Target: Tapovan)
    assert len(opt_res.transferArcCoordinates) == 2
    assert opt_res.transferArcCoordinates[0] == [73.79249, 20.00726]
    assert opt_res.transferArcCoordinates[1] == [73.81520, 20.01250]
    assert opt_res.mitigationStatus == "OPTIMIZED_ACTIVE"


def test_scenario_6_contextual_protest_high_criticality():
    """Scenario 6: High-criticality protest near Old Bridge (perimeter cordon, low compliance, road block)."""
    service = create_test_service()
    req = SimulationRequest(
        scenarioName="Demonstration at Old Bridge",
        zoneId="zone-ramkund",
        targetZoneCrowd=8_000,
        horizonMinutes=10,
        eventType="protest",
        eventIntensity=0.85,
        movementFlow="stationary_congregation",
        contextConstraints=["perimeter_cordon_required", "non_redirectable"],
    )
    res = service.run(req)
    proj = res.projected

    # Velocity slowed significantly due to stationary sit-in and protest tension
    assert proj.walkingVelocityKmH <= 1.2
    # Public compliance drops
    assert proj.complianceRate <= 0.40
    # Mitigation mode enforces perimeter cordon
    assert proj.activeMitigationMode == "perimeter_cordon_emergency_isolation"
    # Alerts include protest perimeter containment
    alert_codes = {a.code for a in res.alerts}
    assert "protest_perimeter_containment_active" in alert_codes
    # Recommendations include police barriers
    assert any("mobile police barriers" in r.action or "perimeter" in r.action for r in res.recommendations)


def test_scenario_7_cultural_festival_multigenerational():
    """Scenario 7: Regional cultural festival with families and elderly demographics."""
    service = create_test_service()
    req = SimulationRequest(
        scenarioName="Godavari Cultural Festival",
        zoneId="zone-panchavati",
        targetZoneCrowd=4_500,
        horizonMinutes=0,
        eventType="cultural_festival",
        eventIntensity=0.3,
        movementFlow="unidirectional_procession",
    )
    res = service.run(req)
    proj = res.projected

    # Cultural festival has lower baseline free-flow velocity (~3.6 km/h max)
    assert proj.walkingVelocityKmH < 3.6
    # Mitigation mode focuses on shaded corridors
    assert proj.activeMitigationMode == "shaded_corridor_feeder_shuttles"
    assert proj.complianceRate >= 0.85

