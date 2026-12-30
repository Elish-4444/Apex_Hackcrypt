import json
from datetime import datetime, timezone
from typing import Any, Dict, Optional

import httpx

from app.config import Settings, settings
from app.schemas.ingestion import ConnectorDiagnostics, ConnectorResult


class OSMOverpassConnector:
    """Fetch administrative and landmark geometry from the configured Overpass API."""

    def __init__(
        self,
        config: Settings = settings,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.config = config
        self.transport = transport

    async def fetch_zone_geometries(
        self, zone_id: Optional[str] = None
    ) -> ConnectorResult[Dict[str, Any]]:
        fetched_at = datetime.now(timezone.utc)
        bbox = "19.95, 73.73, 20.05, 73.85"
        query = f"""
        [out:json][timeout:{int(self.config.OVERPASS_TIMEOUT_SECONDS)}];
        (
          node["place"~"suburb|quarter|neighbourhood"]({bbox});
        );
        out body;
        """
        headers = {
            "User-Agent": f"Vantage-Tactical-Command/1.0 ({self.config.VANTAGE_ENVIRONMENT}; contact@vantage.local)"
        }
        try:
            async with httpx.AsyncClient(
                transport=self.transport,
                timeout=self.config.OVERPASS_TIMEOUT_SECONDS,
                headers=headers,
            ) as client:
                response = await client.post(
                    str(self.config.OVERPASS_URL), data={"data": query}
                )
                response.raise_for_status()
                elements = response.json().get("elements", [])
                if not elements:
                    raise ValueError("Overpass returned no zone geometries")
                records = []
                for element in elements:
                    tags = element.get("tags", {})
                    name = tags.get("name") or tags.get("name:en") or "OSM Boundary"
                    el_id = element.get("id")
                    lat = element.get("lat")
                    lon = element.get("lon")
                    geometry = None
                    if "geometry" in element:
                        coords = [[pt["lon"], pt["lat"]] for pt in element["geometry"]]
                        is_closed = len(coords) >= 4 and coords[0] == coords[-1]
                        geometry = {
                            "type": "Polygon" if is_closed else "LineString",
                            "coordinates": [coords] if is_closed else coords,
                        }
                    elif lat is not None and lon is not None:
                        geometry = {
                            "type": "Point",
                            "coordinates": [lon, lat],
                        }
                    records.append(
                        {
                            "zoneId": f"osm-{el_id}",
                            "name": name,
                            "placeType": tags.get("place", "suburb"),
                            "provenance": "static",
                            "sourceType": "static",
                            "boundary": geometry,
                            "raw": element,
                        }
                    )
                if zone_id:
                    records = [record for record in records if record["zoneId"] == zone_id]
        except (httpx.HTTPError, ValueError, TypeError, KeyError) as error:
            return ConnectorResult(
                status="unavailable",
                provenance="static",
                fetchedAt=fetched_at,
                diagnostics=ConnectorDiagnostics(
                    code="overpass_unavailable",
                    message=str(error),
                    retryable=isinstance(error, httpx.HTTPError),
                ),
            )

        return ConnectorResult(
            status="fresh",
            provenance="static",
            records=records,
            observedAt=fetched_at,
            fetchedAt=fetched_at,
            lastSuccessAt=fetched_at,
        )
