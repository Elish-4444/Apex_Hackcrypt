import uuid
import logging
from datetime import datetime, timezone
from app.config import settings
from app.core.supabase_client import get_supabase_client
from app.schemas.runtime_config import RuntimeOperationalConfig

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("seed_supabase")

def seed_supabase_database():
    sb = get_supabase_client()
    if not sb:
        logger.error("Supabase client could not be initialized.")
        return False

    logger.info("Seeding Supabase database...")

    # 1. Organization
    org_res = sb.table("organizations").upsert({
        "slug": "mh-police-nashik",
        "name": "Maharashtra Police - Nashik Kumbh Taskforce",
        "organization_type": "government"
    }, on_conflict="slug").execute()
    org_id = org_res.data[0]["id"]
    logger.info(f"Organization seeded: {org_id}")

    # 2. Destination
    dest_res = sb.table("destinations").select("*").eq("name", "Nashik Simhastha Precinct").execute()
    if not dest_res.data:
        dest_res = sb.table("destinations").insert({
            "organization_id": org_id,
            "name": "Nashik Simhastha Precinct",
            "timezone": "Asia/Kolkata"
        }).execute()
    dest_id = dest_res.data[0]["id"]
    logger.info(f"Destination seeded: {dest_id}")

    # 3. Event
    event_res = sb.table("events").select("*").eq("name", "Simhastha Kumbh Mela 2026").execute()
    if not event_res.data:
        event_res = sb.table("events").insert({
            "destination_id": dest_id,
            "name": "Simhastha Kumbh Mela 2026",
            "archetype": "mass_pilgrimage",
            "start_time": "2026-10-01T00:00:00Z",
            "end_time": "2026-11-15T23:59:59Z",
            "status": "active"
        }).execute()
    event_id = event_res.data[0]["id"]
    logger.info(f"Event seeded: {event_id}")

    runtime_config = {
        "profileId": "vantage-simhastha-demo-v1",
        "timezone": settings.VANTAGE_TIMEZONE,
        "thresholds": {"watch": 50, "warning": 70, "critical": 85},
        "alertThresholds": {
            "criticalDensityThreshold": 4.5,
            "dwellTimeMinutes": 12,
            "soundDecibelLimit": 95,
        },
        "pressureWeights": {
            "utilization": 0.5,
            "trend": 0.2,
            "forecast": 0.2,
            "dependencyStress": 0.1,
        },
        "sourcePolicies": {
            "open_meteo": {"freshForSeconds": 900, "staleForSeconds": 3600},
            "osm_overpass": {"freshForSeconds": 86400, "staleForSeconds": 604800},
            "gtfs": {"freshForSeconds": 90, "staleForSeconds": 300},
        },
        "forecastHorizons": [
            {"label": "T+15m", "minutesOffset": 15},
            {"label": "T+30m", "minutesOffset": 30},
            {"label": "T+60m", "minutesOffset": 60},
        ],
        "playbooks": [
            {
                "id": "OPT-ALPHA",
                "title": "Dynamic radial surge dispersal",
                "directives": [
                    {
                        "agency": "police",
                        "callsign": "RAF-Platoon-Delta",
                        "action": "Establish the approved Tapovan egress cordon",
                    },
                    {
                        "agency": "traffic",
                        "callsign": "Traffic-Sector-North",
                        "action": "Hold inward Panchavati traffic signals",
                    },
                ],
            }
        ],
    }
    validated_runtime_config = RuntimeOperationalConfig.model_validate(
        {**runtime_config, "version": 1}
    )
    sb.table("system_settings").upsert(
        {
            "organization_id": org_id,
            "key": f"runtime_config:{settings.VANTAGE_EVENT_PUBLIC_ID}",
            "value": validated_runtime_config.model_dump(
                exclude={"version"}, mode="json"
            ),
            "version": 1,
        },
        on_conflict="organization_id,key",
    ).execute()
    logger.info("Runtime configuration profile seeded.")

    # 4. Zones
    zones = [
        {
            "public_id": "zone-ramkund",
            "destination_id": dest_id,
            "name": "Ram Kund Sacred Basin",
            "zone_type": "Ritual Bathing Precinct",
            "nominal_capacity": 10000,
            "safe_capacity": 8000,
            "surge_capacity": 14000
        },
        {
            "public_id": "zone-tapovan",
            "destination_id": dest_id,
            "name": "Tapovan Holding Perimeter",
            "zone_type": "Transit Hub",
            "nominal_capacity": 25000,
            "safe_capacity": 20000,
            "surge_capacity": 30000
        },
        {
            "public_id": "zone-panchavati",
            "destination_id": dest_id,
            "name": "Panchavati Access Corridor",
            "zone_type": "Arterial Corridor",
            "nominal_capacity": 15000,
            "safe_capacity": 11000,
            "surge_capacity": 18000
        },
        {
            "public_id": "zone-ghat-route-1",
            "destination_id": dest_id,
            "name": "Godavari Ghat Approach Route 1",
            "zone_type": "Arterial Corridor",
            "nominal_capacity": 8000,
            "safe_capacity": 6000,
            "surge_capacity": 10000
        }
    ]
    zone_id_map = {}
    for z in zones:
        res = sb.table("zones").upsert(z, on_conflict="public_id").execute()
        zone_id_map[z["public_id"]] = res.data[0]["id"]
    logger.info("Zones seeded.")

    # 5. Data Sources
    data_sources = [
        {
            "organization_id": org_id,
            "name": "Open-Meteo Live Weather & Heat Index",
            "source_type": "open_meteo",
            "provenance_kind": "observed",
            "endpoint_config": {"url": str(settings.OPEN_METEO_URL), "latitude": 20.00, "longitude": 73.78},
            "is_active": True,
            "cadence_seconds": 300
        },
        {
            "organization_id": org_id,
            "name": "OpenStreetMap Nashik Precinct Boundaries",
            "source_type": "osm_overpass",
            "provenance_kind": "observed",
            "endpoint_config": {"url": str(settings.OVERPASS_URL)},
            "is_active": True,
            "cadence_seconds": 3600
        },
        {
            "organization_id": org_id,
            "name": "Citilinc City Transit Headways",
            "source_type": "gtfs",
            "provenance_kind": "observed",
            "endpoint_config": {"agency": "Citilinc Nashik"},
            "is_active": True,
            "cadence_seconds": 60
        },
        {
            "organization_id": org_id,
            "name": "Simhastha Kumbh High-Density Surge Scenario (REF-A)",
            "source_type": "synthetic",
            "provenance_kind": "synthetic",
            "endpoint_config": {"scenario": "REF-A Simhastha pilgrimage surge", "seed": 42},
            "is_active": True,
            "cadence_seconds": 30
        }
    ]
    for ds in data_sources:
        chk = sb.table("data_sources").select("*").eq("name", ds["name"]).execute()
        if not chk.data:
            sb.table("data_sources").insert(ds).execute()
    logger.info("Data sources seeded.")

    # 6. Resources
    resources = [
        {
            "public_id": "RES-POL-01",
            "organization_id": org_id,
            "callsign": "QRT Platoon Alpha",
            "resource_type": "Quick Response Team",
            "agency": "police",
            "personnel_count": 24,
            "status": "active",
            "assigned_zone_id": zone_id_map.get("zone-ramkund")
        },
        {
            "public_id": "RES-POL-02",
            "organization_id": org_id,
            "callsign": "RAF Cordon Bravo",
            "resource_type": "Rapid Action Force",
            "agency": "police",
            "personnel_count": 40,
            "status": "staged",
            "assigned_zone_id": zone_id_map.get("zone-tapovan")
        },
        {
            "public_id": "RES-TRF-01",
            "organization_id": org_id,
            "callsign": "Traffic Sector Patrol 3",
            "resource_type": "Traffic Interceptor Unit",
            "agency": "traffic",
            "personnel_count": 12,
            "status": "active",
            "assigned_zone_id": zone_id_map.get("zone-panchavati")
        },
        {
            "public_id": "RES-BUS-01",
            "organization_id": org_id,
            "callsign": "Citilinc Evac Shuttles (Fleet 1)",
            "resource_type": "Transit Surge Fleet",
            "agency": "transit",
            "personnel_count": 15,
            "status": "en_route",
            "assigned_zone_id": zone_id_map.get("zone-tapovan")
        },
        {
            "public_id": "RES-MED-01",
            "organization_id": org_id,
            "callsign": "Apollo ALS Mobile Bay 1",
            "resource_type": "Advanced Life Support Ambulance",
            "agency": "medical",
            "personnel_count": 8,
            "status": "staged",
            "assigned_zone_id": zone_id_map.get("zone-ramkund")
        }
    ]
    for r in resources:
        sb.table("resources").upsert(r, on_conflict="public_id").execute()
    logger.info("Resources seeded.")

    # 7. Initial Alert & Incident
    alerts_data = [
        {
            "public_id": "ALT-2026-0001",
            "zone_id": zone_id_map.get("zone-ramkund"),
            "title": "Severe Bottleneck Congestion at Ramkund East Ghat",
            "severity": "critical",
            "status": "open",
            "metric_current": 6.8,
            "metric_threshold": 4.5,
            "metric_unit": "ppl/m2"
        },
        {
            "public_id": "ALT-2026-0002",
            "zone_id": zone_id_map.get("zone-panchavati"),
            "title": "Panchavati Arterial Corridor Constrained Flow",
            "severity": "warning",
            "status": "acknowledged",
            "metric_current": 3.9,
            "metric_threshold": 3.5,
            "metric_unit": "ppl/m2"
        }
    ]
    for a in alerts_data:
        sb.table("alerts").upsert(a, on_conflict="public_id").execute()
    logger.info("Alerts seeded.")

    incidents_data = [
        {
            "public_id": "INC-2026-0001",
            "zone_id": zone_id_map.get("zone-ramkund"),
            "title": "Ramkund Sacred Basin Surge Containment Operation",
            "severity": "critical",
            "status": "active",
            "selected_strategy": "STRAT-ALPHA"
        }
    ]
    for inc in incidents_data:
        sb.table("incidents").upsert(inc, on_conflict="public_id").execute()
    logger.info("Incidents seeded.")

    # Directives for INC-2026-0001
    inc_db = sb.table("incidents").select("id").eq("public_id", "INC-2026-0001").execute()
    if inc_db.data:
        inc_uuid = inc_db.data[0]["id"]
        directives_data = [
            {
                "public_id": "DIR-0001-01",
                "incident_id": inc_uuid,
                "agency": "police",
                "action": "Deploy 4-tier barricade cordon at Ramkund Ghat stairs; enforce radial one-way counter-clockwise dispersal",
                "status": "executing",
                "milestone_checked": False
            },
            {
                "public_id": "DIR-0001-02",
                "incident_id": inc_uuid,
                "agency": "traffic",
                "action": "Hold arterial signals at Panchavati Junction for 90s; route incoming buses to Tapovan holding bay",
                "status": "dispatched",
                "milestone_checked": False
            },
            {
                "public_id": "DIR-0001-03",
                "incident_id": inc_uuid,
                "agency": "medical",
                "action": "Clear Godavari Green Corridor for Apollo ALS ambulance emergency egress route",
                "status": "acknowledged",
                "milestone_checked": True
            }
        ]
        for d in directives_data:
            sb.table("directives").upsert(d, on_conflict="public_id").execute()
        logger.info("Directives seeded.")

    logger.info("Supabase database successfully initialized with live master records.")
    return True

if __name__ == "__main__":
    seed_supabase_database()
