from datetime import datetime, timezone

import httpx
import pytest

from app.config import Settings
from app.services.ingestion.connectors.open_meteo_air_quality import (
    OpenMeteoAirQualityConnector,
)
from app.services.ingestion.connectors.open_meteo import OpenMeteoConnector
from app.services.ingestion.connectors.osm_overpass import OSMOverpassConnector


@pytest.mark.asyncio
async def test_weather_connector_keeps_operational_wind_and_weather_code() -> None:
    connector = OpenMeteoConnector(
        config=Settings(_env_file=None),
        transport=httpx.MockTransport(
            lambda request: httpx.Response(
                200,
                json={
                    "current": {
                        "time": "2026-09-26T14:15",
                        "temperature_2m": 28.0,
                        "relative_humidity_2m": 62,
                        "apparent_temperature": 29.7,
                        "precipitation": 0.0,
                        "weather_code": 3,
                        "wind_speed_10m": 20.4,
                    }
                },
            )
        ),
    )

    result = await connector.fetch_weather("nashik-metro")

    assert result.records[0]["weatherCode"] == 3
    assert result.records[0]["windSpeedKmh"] == 20.4


@pytest.mark.asyncio
async def test_weather_connector_rejects_non_object_payload() -> None:
    connector = OpenMeteoConnector(
        config=Settings(_env_file=None),
        transport=httpx.MockTransport(lambda request: httpx.Response(200, json=[])),
    )

    result = await connector.fetch_weather("nashik-metro")

    assert result.status == "unavailable"
    assert result.diagnostics is not None
    assert result.diagnostics.code == "open_meteo_unavailable"


@pytest.mark.asyncio
async def test_air_quality_connector_normalizes_current_measurements() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "current": {
                    "time": "2026-09-26T13:30",
                    "interval": 3600,
                    "pm10": 14.1,
                    "pm2_5": 9.8,
                    "carbon_monoxide": 140.0,
                    "nitrogen_dioxide": 0.9,
                    "ozone": 85.0,
                    "us_aqi": 65,
                }
            },
        )

    connector = OpenMeteoAirQualityConnector(
        config=Settings(_env_file=None),
        transport=httpx.MockTransport(handler),
    )

    result = await connector.fetch_air_quality("nashik-metro")

    assert result.status == "fresh"
    assert result.provenance == "near_realtime"
    assert result.records == [
        {
            "destinationId": "nashik-metro",
            "provenance": "open_meteo_air_quality",
            "sourceType": "near_realtime",
            "pm10UgM3": 14.1,
            "pm25UgM3": 9.8,
            "carbonMonoxideUgM3": 140.0,
            "nitrogenDioxideUgM3": 0.9,
            "ozoneUgM3": 85.0,
            "usAqi": 65,
            "category": "moderate",
            "observedAt": datetime(2026, 9, 26, 13, 30).isoformat(),
        }
    ]


@pytest.mark.asyncio
async def test_air_quality_connector_rejects_malformed_provider_payload() -> None:
    connector = OpenMeteoAirQualityConnector(
        config=Settings(_env_file=None),
        transport=httpx.MockTransport(
            lambda request: httpx.Response(200, json={"current": {"time": "2026-09-26T13:30"}})
        ),
    )

    result = await connector.fetch_air_quality("nashik-metro")

    assert result.status == "unavailable"
    assert result.records == []
    assert result.diagnostics is not None
    assert result.diagnostics.code == "open_meteo_air_quality_unavailable"


@pytest.mark.asyncio
async def test_overpass_connector_normalizes_elements_with_mock_transport() -> None:
    mock_payload = {
        "elements": [
            {
                "type": "node",
                "id": 12345,
                "lat": 20.005,
                "lon": 73.791,
                "tags": {"name": "Panchavati Sector", "place": "suburb"},
            },
            {
                "type": "way",
                "id": 67890,
                "tags": {"name": "Ramkund Buffer", "leisure": "park"},
                "geometry": [
                    {"lat": 20.001, "lon": 73.790},
                    {"lat": 20.002, "lon": 73.791},
                    {"lat": 20.001, "lon": 73.792},
                    {"lat": 20.001, "lon": 73.790},
                ],
            },
        ]
    }
    connector = OSMOverpassConnector(
        config=Settings(_env_file=None),
        transport=httpx.MockTransport(lambda request: httpx.Response(200, json=mock_payload)),
    )

    result = await connector.fetch_zone_geometries()

    assert result.status == "fresh"
    assert result.provenance == "static"
    assert len(result.records) == 2
    assert result.records[0]["zoneId"] == "osm-12345"
    assert result.records[0]["boundary"] == {"type": "Point", "coordinates": [73.791, 20.005]}
    assert result.records[1]["zoneId"] == "osm-67890"
    assert result.records[1]["boundary"]["type"] == "Polygon"
