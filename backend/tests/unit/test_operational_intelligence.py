from app.services.operations.intelligence import OperationalIntelligenceService


def test_derives_crowd_and_mobility_alerts_with_stable_ids() -> None:
    snapshot = {
        "zones": [
            {
                "id": "zone-ramkund",
                "name": "Ramkund",
                "utilizationPercent": 112.0,
                "timeToBreachMinutes": 8,
            },
            {
                "id": "zone-tapovan",
                "name": "Tapovan",
                "utilizationPercent": 87.0,
                "timeToBreachMinutes": None,
            },
        ]
    }
    geographic_model = {
        "trafficRoutes": {
            "features": [
                {
                    "id": "route-road-12",
                    "properties": {
                        "roadName": "Road 12",
                        "congestionPercent": 91,
                    },
                }
            ]
        }
    }

    first = OperationalIntelligenceService().derive(snapshot, geographic_model)
    second = OperationalIntelligenceService().derive(snapshot, geographic_model)

    assert first["alerts"] == second["alerts"]
    assert first["recommendations"] == second["recommendations"]
    assert {item["code"] for item in first["alerts"]} == {
        "crowd_capacity_exceeded",
        "crowd_near_capacity",
        "mobility_gridlock_risk",
    }
    critical = next(item for item in first["alerts"] if item["code"] == "crowd_capacity_exceeded")
    assert critical["severity"] == "critical"
    assert critical["message"] == "Very crowded. Above the safe limit. About 8 min left (estimate)."
    assert critical["sourceType"] == "derived"
    assert len({item["id"] for item in first["alerts"]}) == 3
    assert any(item["routeVerificationRequired"] for item in first["recommendations"])


def test_unknown_time_to_breach_is_not_described_as_imminent() -> None:
    result = OperationalIntelligenceService().derive(
        {
            "zones": [
                {
                    "id": "zone-a",
                    "name": "Area A",
                    "utilizationPercent": 40.0,
                    "timeToBreachMinutes": None,
                }
            ]
        },
        {"trafficRoutes": {"features": []}},
    )

    assert result["alerts"] == []
    assert result["recommendations"][0]["priority"] == "watch"


def test_imminent_breach_is_not_described_as_already_above_capacity() -> None:
    result = OperationalIntelligenceService().derive(
        {
            "zones": [
                {
                    "id": "zone-a",
                    "name": "Area A",
                    "utilizationPercent": 40.0,
                    "timeToBreachMinutes": 8,
                }
            ]
        },
        {"trafficRoutes": {"features": []}},
    )

    assert result["alerts"][0]["code"] == "crowd_breach_imminent"
    assert "Above the safe limit" not in result["alerts"][0]["message"]
    assert "About 8 min left" in result["alerts"][0]["message"]
