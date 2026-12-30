from dataclasses import asdict, dataclass
from typing import Literal


SourceClassification = Literal[
    "realtime",
    "near_realtime",
    "static",
    "derived",
    "predicted",
    "simulated",
]


@dataclass(frozen=True, slots=True)
class SourceDefinition:
    source_type: str
    provider: str
    data_provided: str
    classification: SourceClassification
    refresh_seconds: int | None
    stale_seconds: int | None
    authentication: str
    coverage: str
    limitation: str
    enabled: bool = True

    def to_api(self) -> dict[str, object]:
        payload = asdict(self)
        return {
            "sourceType": payload["source_type"],
            "provider": payload["provider"],
            "dataProvided": payload["data_provided"],
            "classification": payload["classification"],
            "refreshSeconds": payload["refresh_seconds"],
            "staleSeconds": payload["stale_seconds"],
            "authentication": payload["authentication"],
            "coverage": payload["coverage"],
            "limitation": payload["limitation"],
            "enabled": payload["enabled"],
        }


SOURCE_CATALOG: dict[str, SourceDefinition] = {
    "open_meteo": SourceDefinition(
        source_type="open_meteo",
        provider="Open-Meteo Forecast API",
        data_provided="Temperature, humidity, apparent temperature, precipitation, wind and weather code",
        classification="near_realtime",
        refresh_seconds=600,
        stale_seconds=3600,
        authentication="None for the non-commercial free API",
        coverage="Global; configured for Nashik, Maharashtra",
        limitation="Model-derived current conditions; attribution required; free service has no uptime SLA",
    ),
    "air_quality": SourceDefinition(
        source_type="air_quality",
        provider="Open-Meteo Air Quality API",
        data_provided="PM2.5, PM10, carbon monoxide, nitrogen dioxide, ozone and US AQI",
        classification="near_realtime",
        refresh_seconds=3600,
        stale_seconds=10800,
        authentication="None for the non-commercial free API",
        coverage="Global model data; configured for Nashik, Maharashtra",
        limitation="Model-derived air quality, not a calibrated Nashik station observation",
    ),
    "osm_overpass": SourceDefinition(
        source_type="osm_overpass",
        provider="OpenStreetMap Overpass API",
        data_provided="Administrative geometry and infrastructure points of interest",
        classification="static",
        refresh_seconds=86400,
        stale_seconds=604800,
        authentication="None",
        coverage="Nashik area selected by configured Overpass query",
        limitation="Community-maintained data and a shared public endpoint without an SLA",
    ),
    "gtfs": SourceDefinition(
        source_type="gtfs",
        provider="Local GTFS archive / seeded Nashik route catalog",
        data_provided="Transit routes, schedules and configured capacity",
        classification="static",
        refresh_seconds=None,
        stale_seconds=None,
        authentication="None",
        coverage="Configured Nashik demonstration corridors",
        limitation="No verified GTFS-Realtime vehicle feed is bundled",
    ),
    "accommodation": SourceDefinition(
        source_type="accommodation",
        provider="Vantage seeded accommodation inventory",
        data_provided="Demonstration bed capacity, occupancy and price constraints",
        classification="simulated",
        refresh_seconds=None,
        stale_seconds=None,
        authentication="None",
        coverage="Configured Nashik demonstration sectors",
        limitation="Not connected to hotel or dharamshala property-management systems",
    ),
    "synthetic": SourceDefinition(
        source_type="synthetic",
        provider="Vantage deterministic crowd replay",
        data_provided="Crowd count, density, movement and flow",
        classification="simulated",
        refresh_seconds=None,
        stale_seconds=None,
        authentication="None",
        coverage="Configured Vantage zones",
        limitation="Scenario input, not a camera or physical crowd-sensor observation",
    ),
    "gate_counter": SourceDefinition(
        source_type="gate_counter",
        provider="Vantage deterministic gate-counter simulator",
        data_provided="Gate entries, exits, net inflow and turnstile state",
        classification="simulated",
        refresh_seconds=None,
        stale_seconds=None,
        authentication="None",
        coverage="Ramkund Steps 3/4 and Nashik Road Station concourse",
        limitation="Demonstration data; not connected to physical turnstiles",
    ),
    "camera_telemetry": SourceDefinition(
        source_type="camera_telemetry",
        provider="Vantage deterministic camera-health simulator",
        data_provided="Camera health, frame freshness and optical-flow speed",
        classification="simulated",
        refresh_seconds=None,
        stale_seconds=None,
        authentication="None",
        coverage="Configured outdoor and Apollo facility cameras",
        limitation="Health and optical-flow records are simulated; no video is streamed",
    ),
    "hospital_telemetry": SourceDefinition(
        source_type="hospital_telemetry",
        provider="Vantage deterministic hospital-capacity simulator",
        data_provided="Emergency beds, ambulances, corridor access and triage wait",
        classification="simulated",
        refresh_seconds=None,
        stale_seconds=None,
        authentication="None",
        coverage="Apollo Super Specialty Campus demonstration facility",
        limitation="Not connected to a hospital information system",
    ),
    "imd_warnings": SourceDefinition(
        source_type="imd_warnings",
        provider="India Meteorological Department district APIs",
        data_provided="Official district nowcasts and warnings",
        classification="near_realtime",
        refresh_seconds=900,
        stale_seconds=3600,
        authentication="Source IP must be whitelisted by IMD",
        coverage="India districts including Nashik when access is approved",
        limitation="Disabled because the current host is not whitelisted",
        enabled=False,
    ),
    "ndma_cap": SourceDefinition(
        source_type="ndma_cap",
        provider="NDMA SACHET CAP feed",
        data_provided="Official geo-targeted disaster alerts",
        classification="near_realtime",
        refresh_seconds=300,
        stale_seconds=1800,
        authentication="Public/agency feed access subject to NDMA endpoint policy",
        coverage="India",
        limitation="Disabled because the current host receives HTTP 403 from the feed portal",
        enabled=False,
    ),
}
