from datetime import datetime, timezone
from typing import Any

import httpx

from app.config import Settings, settings
from app.schemas.ingestion import ConnectorDiagnostics, ConnectorResult


class OpenMeteoAirQualityConnector:
    """Normalize Open-Meteo model-derived current air-quality conditions."""

    def __init__(
        self,
        config: Settings = settings,
        latitude: float = 19.9975,
        longitude: float = 73.7898,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.config = config
        self.latitude = latitude
        self.longitude = longitude
        self.transport = transport

    @staticmethod
    def _category(us_aqi: int) -> str:
        if us_aqi <= 50:
            return "good"
        if us_aqi <= 100:
            return "moderate"
        if us_aqi <= 150:
            return "unhealthy_for_sensitive_groups"
        if us_aqi <= 200:
            return "unhealthy"
        if us_aqi <= 300:
            return "very_unhealthy"
        return "hazardous"

    async def fetch_air_quality(
        self, destination_id: str = "nashik-metro"
    ) -> ConnectorResult[dict[str, Any]]:
        fetched_at = datetime.now(timezone.utc)
        try:
            params = {
                "latitude": self.latitude,
                "longitude": self.longitude,
                "current": [
                    "pm10",
                    "pm2_5",
                    "carbon_monoxide",
                    "nitrogen_dioxide",
                    "ozone",
                    "us_aqi",
                ],
                "timezone": self.config.VANTAGE_TIMEZONE,
            }
            async with httpx.AsyncClient(
                timeout=self.config.OPEN_METEO_AIR_QUALITY_TIMEOUT_SECONDS,
                transport=self.transport,
            ) as client:
                response = await client.get(
                    str(self.config.OPEN_METEO_AIR_QUALITY_URL), params=params
                )
                response.raise_for_status()
                payload = response.json()
                if not isinstance(payload, dict):
                    raise ValueError("air-quality response must be a JSON object")
                current = payload.get("current", {})
            required = (
                "pm10",
                "pm2_5",
                "carbon_monoxide",
                "nitrogen_dioxide",
                "ozone",
                "us_aqi",
            )
            if any(key not in current for key in required):
                raise ValueError("air-quality response is missing required current measurements")
            observed_value = current.get("time")
            observed_at = (
                datetime.fromisoformat(observed_value) if observed_value else fetched_at
            )
            us_aqi = int(round(float(current["us_aqi"])))
            record = {
                "destinationId": destination_id,
                "provenance": "open_meteo_air_quality",
                "sourceType": "near_realtime",
                "pm10UgM3": float(current["pm10"]),
                "pm25UgM3": float(current["pm2_5"]),
                "carbonMonoxideUgM3": float(current["carbon_monoxide"]),
                "nitrogenDioxideUgM3": float(current["nitrogen_dioxide"]),
                "ozoneUgM3": float(current["ozone"]),
                "usAqi": us_aqi,
                "category": self._category(us_aqi),
                "observedAt": observed_at.isoformat(),
            }
            return ConnectorResult(
                status="fresh",
                provenance="near_realtime",
                records=[record],
                observedAt=observed_at,
                fetchedAt=fetched_at,
                lastSuccessAt=fetched_at,
            )
        except (httpx.HTTPError, ValueError, TypeError, KeyError) as error:
            return ConnectorResult(
                status="unavailable",
                provenance="near_realtime",
                fetchedAt=fetched_at,
                diagnostics=ConnectorDiagnostics(
                    code="open_meteo_air_quality_unavailable",
                    message=str(error),
                    retryable=isinstance(error, httpx.HTTPError),
                ),
            )
