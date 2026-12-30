from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import Dict, Any, List, Optional
import logging

from app.services.ingestion.service import ingestion_service
from app.services.ingestion.source_catalog import SOURCE_CATALOG
from app.services.ingestion.connectors.camera_telemetry import CameraFeedConnector
from app.services.ingestion.connectors.gate_counter import GateCounterConnector
from app.services.ingestion.connectors.hospital_telemetry import HospitalTelemetryConnector
from app.services.routing.otp_adapter import get_otp_adapter

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Data Ingestion & Multimodal Routing"])
gate_counter_connector = GateCounterConnector()
camera_feed_connector = CameraFeedConnector()
hospital_telemetry_connector = HospitalTelemetryConnector()


class IngestionRunRequest(BaseModel):
    source_id: str = Field(default="src-orchestrator", description="Identifier of the ingestion source")
    source_type: str = Field(default="all", description="Source type: synthetic, open_meteo, air_quality, osm_overpass, gtfs, accommodation, all")
    provenance_kind: str = Field(default="observed", description="Provenance classification: observed, simulated, historical, imputed")
    zone_id: Optional[str] = Field(default=None, description="Optional target zone ID (e.g. zone-ramkund)")
    destination_id: Optional[str] = Field(default="nashik-metro", description="Destination ID for regional weather")
    seed: int = Field(default=42, description="Random seed for deterministic replay")
    step: int = Field(default=0, description="Simulation step tick")


class RoutingPlanRequest(BaseModel):
    origin_lat: float = Field(..., description="Origin latitude coordinate")
    origin_lon: float = Field(..., description="Origin longitude coordinate")
    dest_lat: float = Field(..., description="Destination latitude coordinate")
    dest_lon: float = Field(..., description="Destination longitude coordinate")
    modes: str = Field(default="WALK,TRANSIT", description="Travel modes: WALK, TRANSIT, or WALK,TRANSIT")


class RefreshSourcesRequest(BaseModel):
    source_types: Optional[List[str]] = Field(default=None)
    force: bool = False
    destination_id: str = "nashik-metro"
    zone_id: Optional[str] = None


# --------------------------------------------------------------------------
# Ingestion Orchestration Endpoints
# --------------------------------------------------------------------------

@router.post("/ingestion/runs", summary="Trigger Ingestion Run")
async def trigger_ingestion_run(req: IngestionRunRequest):
    """
    Executes a multi-modal telemetry ingestion cycle (FR-DAT-01..08).
    Computes SHA-256 payload deduplication, updates watermarks, and persists data.
    """
    valid_types = {"synthetic", "open_meteo", "air_quality", "osm_overpass", "gtfs", "accommodation", "all"}
    if req.source_type not in valid_types:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid source_type '{req.source_type}'. Allowed types: {sorted(list(valid_types))}"
        )

    run_result = await ingestion_service.trigger_run(
        source_id=req.source_id,
        source_type=req.source_type,
        provenance_kind=req.provenance_kind,
        zone_id=req.zone_id,
        destination_id=req.destination_id,
        seed=req.seed,
        step=req.step
    )

    if run_result.get("status") == "failed":
        raise HTTPException(status_code=500, detail=run_result.get("errorDetail", "Ingestion run failed"))

    return run_result


@router.get("/ingestion/runs", summary="List Ingestion Runs")
async def list_ingestion_runs(limit: int = Query(default=20, ge=1, le=100)):
    """Returns historical list of executed ingestion runs with record counts and statuses."""
    runs = ingestion_service.get_runs(limit=limit)
    return {
        "totalRuns": len(runs),
        "runs": runs
    }


@router.get("/ingestion/runs/{run_id}", summary="Get Ingestion Run Details")
async def get_ingestion_run_details(run_id: str):
    """Returns detailed telemetry records and payload hashes for a specific ingestion run."""
    run = ingestion_service.get_run_by_id(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f"Ingestion run '{run_id}' not found")
    return run


@router.get("/ingestion/sources", summary="Connector Status and Watermarks")
async def get_ingestion_sources():
    """Returns measured connector health without upgrading seeded data to live."""
    otp = get_otp_adapter()
    otp_health = await otp.check_health()
    watermarks = ingestion_service.get_all_watermarks()
    connectors = ingestion_service.get_source_health()
    connectors["gtfs_transit"] = connectors.pop("gtfs")
    connectors["open_meteo"]["watermark"] = watermarks.get("src-weather")
    connectors["accommodation"]["watermark"] = watermarks.get("src-accommodation")
    connectors["synthetic"]["watermark"] = watermarks.get("src-crowd")
    connectors["otp2_multimodal_router"] = otp_health
    return {
        "system": "vantage-ingestion-orchestrator",
        "connectors": connectors,
        "allWatermarks": watermarks
    }


@router.get("/ingestion/source-catalog", summary="Data Source Catalog")
async def get_source_catalog():
    return {"sources": [definition.to_api() for definition in SOURCE_CATALOG.values()]}


@router.get("/ingestion/gates/telemetry", summary="Simulated Gate Counter Telemetry")
async def get_gate_telemetry(step: int = Query(default=0, ge=0, le=10_000)):
    result = await gate_counter_connector.fetch_records(step=step)
    return result.model_dump(mode="json")


@router.get("/ingestion/cameras/telemetry", summary="Simulated Camera Health Telemetry")
async def get_camera_telemetry(step: int = Query(default=0, ge=0, le=10_000)):
    result = await camera_feed_connector.fetch_records(step=step)
    return result.model_dump(mode="json")


@router.get("/ingestion/hospitals/telemetry", summary="Simulated Hospital Telemetry")
async def get_hospital_telemetry(step: int = Query(default=0, ge=0, le=10_000)):
    result = await hospital_telemetry_connector.fetch_records(step=step)
    return result.model_dump(mode="json")


@router.post("/ingestion/refresh", summary="Refresh Enabled Data Sources")
async def refresh_ingestion_sources(req: RefreshSourcesRequest):
    try:
        return await ingestion_service.refresh_sources(
            req.source_types,
            force=req.force,
            destination_id=req.destination_id,
            zone_id=req.zone_id,
        )
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error


# --------------------------------------------------------------------------
# Accommodation Inventory & Slack Endpoints
# --------------------------------------------------------------------------

@router.get("/ingestion/accommodation/summary", summary="Sector Lodging Slack Summary")
async def get_accommodation_slack_summary():
    """
    Returns aggregated capacity, occupied beds, and available slack per sector (FR-HOS-01, FR-DAT-01).
    Used by Command Center and Anti-Herding Allocator to route excess crowds to unoccupied facilities.
    """
    summary = ingestion_service.get_accommodation_summary()
    total_beds = sum(s["totalBeds"] for s in summary)
    occupied_beds = sum(s["occupiedBeds"] for s in summary)
    slack_beds = sum(s["availableSlackBeds"] for s in summary)
    overall_occupancy = round((occupied_beds / max(1, total_beds)) * 100.0, 1)

    return {
        "event": "Simhastha Kumbh Nashik 2026",
        "totalEventBeds": total_beds,
        "totalOccupiedBeds": occupied_beds,
        "totalAvailableSlackBeds": slack_beds,
        "overallOccupancyPercent": overall_occupancy,
        "sectors": summary
    }


@router.get("/ingestion/accommodation/inventory", summary="Detailed Property Inventory")
async def get_accommodation_inventory(sector_id: Optional[str] = None):
    """Returns detailed lodging property inventory, with pricing and surge cap flags."""
    records = ingestion_service.get_accommodation_inventory(sector_id=sector_id)
    return {
        "count": len(records),
        "sectorFilter": sector_id,
        "properties": records
    }


# --------------------------------------------------------------------------
# Multimodal Routing (OTP 2.x) Endpoints
# --------------------------------------------------------------------------

@router.post("/routing/plan", summary="Plan Multimodal Trip Itinerary")
async def plan_trip_itinerary(req: RoutingPlanRequest):
    """
    Plans pedestrian and transit itinerary between two coordinates (OSS-01, FR-OPT-02, FR-ATT-03).
    Queries OpenTripPlanner 2.x GraphQL planConnection. Falls back gracefully to spatial estimation if OTP2 is restarting.
    """
    otp = get_otp_adapter()
    plan = await otp.plan_itinerary(
        from_lat=req.origin_lat,
        from_lon=req.origin_lon,
        to_lat=req.dest_lat,
        to_lon=req.dest_lon,
        modes=req.modes
    )
    return plan


@router.get("/routing/health", summary="OTP2 Router Service Health")
async def get_routing_service_health():
    """Checks OpenTripPlanner 2.x Docker service availability and connection latency."""
    otp = get_otp_adapter()
    return await otp.check_health()
