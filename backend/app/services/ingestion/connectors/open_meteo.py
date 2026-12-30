from datetime import datetime, timezone
from typing import Any, Dict
import httpx

from app.config import Settings, settings
from app.schemas.ingestion import ConnectorDiagnostics, ConnectorResult

class OpenMeteoConnector:
    """
    Weather & Environmental Telemetry Connector using Open-Meteo API.
    Computes Steadman/NOAA Heat Index for crowd thermal comfort and heat-exhaustion monitoring.
    Defaults to Nashik pilgrimage coordinates: 19.9975° N, 73.7898° E.
    """

    def __init__(
        self,
        config: Settings = settings,
        latitude: float = 19.9975,
        longitude: float = 73.7898,
        transport: httpx.AsyncBaseTransport | None = None,
    ):
        self.config = config
        self.latitude = latitude
        self.longitude = longitude
        self.transport = transport

    @staticmethod
    def compute_heat_index(temp_c: float, relative_humidity: float) -> float:
        """
        NOAA Heat Index approximation in Celsius.
        """
        temp_f = (temp_c * 9.0 / 5.0) + 32.0
        # Rothfusz regression equation
        hi_f = (
            -42.379
            + 2.04901523 * temp_f
            + 10.14333127 * relative_humidity
            - 0.22475541 * temp_f * relative_humidity
            - 0.00683783 * temp_f * temp_f
            - 0.05481717 * relative_humidity * relative_humidity
            + 0.00122874 * temp_f * temp_f * relative_humidity
            + 0.00085282 * temp_f * relative_humidity * relative_humidity
            - 0.00000199 * temp_f * temp_f * relative_humidity * relative_humidity
        )
        hi_c = (hi_f - 32.0) * 5.0 / 9.0
        return round(hi_c, 2)

    async def fetch_weather(
        self, destination_id: str = "nashik-metro"
    ) -> ConnectorResult[Dict[str, Any]]:
        fetched_at = datetime.now(timezone.utc)
        try:
            params = {
                "latitude": self.latitude,
                "longitude": self.longitude,
                "current": [
                    "temperature_2m",
                    "relative_humidity_2m",
                    "apparent_temperature",
                    "precipitation",
                    "weather_code",
                    "wind_speed_10m",
                ],
                "timezone": self.config.VANTAGE_TIMEZONE,
            }
            async with httpx.AsyncClient(
                timeout=self.config.OPEN_METEO_TIMEOUT_SECONDS,
                transport=self.transport,
            ) as client:
                resp = await client.get(str(self.config.OPEN_METEO_URL), params=params)
                resp.raise_for_status()
                data = resp.json()
                if not isinstance(data, dict):
                    raise ValueError("weather response must be a JSON object")
                current = data.get("current", {})
                if "temperature_2m" not in current or "relative_humidity_2m" not in current:
                    raise ValueError("weather response is missing required current measurements")
                temp = float(current["temperature_2m"])
                rh = float(current["relative_humidity_2m"])
                apparent = float(current.get("apparent_temperature", temp))
                precip = float(current.get("precipitation", 0.0))
                weather_code = int(current["weather_code"]) if current.get("weather_code") is not None else None
                wind_speed = float(current["wind_speed_10m"]) if current.get("wind_speed_10m") is not None else None
                heat_idx = self.compute_heat_index(temp, rh)
                observed_at = current.get("time")
                observed_dt = (
                    datetime.fromisoformat(observed_at)
                    if observed_at
                    else fetched_at
                )
        except (httpx.HTTPError, ValueError, TypeError, KeyError) as error:
            return ConnectorResult(
                status="unavailable",
                provenance="near_realtime",
                fetchedAt=fetched_at,
                diagnostics=ConnectorDiagnostics(
                    code="open_meteo_unavailable",
                    message=str(error),
                    retryable=isinstance(error, httpx.HTTPError),
                ),
            )

        record = {
            "destinationId": destination_id,
            "provenance": "open_meteo",
            "sourceType": "near_realtime",
            "temperatureC": temp,
            "relativeHumidity": rh,
            "apparentTemperatureC": apparent,
            "heatIndexC": heat_idx,
            "precipitationMm": precip,
            "weatherCode": weather_code,
            "windSpeedKmh": wind_speed,
            "observedAt": observed_dt.isoformat(),
        }
        return ConnectorResult(
            status="fresh",
            provenance="near_realtime",
            records=[record],
            observedAt=observed_dt,
            fetchedAt=fetched_at,
            lastSuccessAt=fetched_at,
        )
