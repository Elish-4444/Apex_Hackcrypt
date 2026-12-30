import hashlib
import json
import uuid
from datetime import datetime, timezone
from typing import Callable, Dict, Any, List, Optional
import logging
from collections.abc import Iterable

from app.services.ingestion.connectors.synthetic import SyntheticCrowdConnector
from app.services.ingestion.connectors.open_meteo import OpenMeteoConnector
from app.services.ingestion.connectors.open_meteo_air_quality import OpenMeteoAirQualityConnector
from app.services.ingestion.connectors.osm_overpass import OSMOverpassConnector
from app.services.ingestion.connectors.gtfs import GTFSConnector
from app.services.ingestion.connectors.accommodation import AccommodationConnector
from app.core.supabase_client import get_supabase_client
from app.schemas.ingestion import ConnectorDiagnostics, ConnectorResult
from app.services.ingestion.cache import ConnectorCache
from app.services.ingestion.source_catalog import SOURCE_CATALOG

logger = logging.getLogger(__name__)


class IngestionService:
    """
    Core Ingestion Orchestration Service for Vantage (FR-DAT-01..08, NFR-PRF-01).
    Manages multi-modal telemetry pipelines across Accommodation, GTFS Transit,
    Open-Meteo Weather, and Crowd Sensors.
    Provides SHA-256 payload deduplication, watermark tracking, and persistence.
    """

    def __init__(
        self,
        *,
        weather_connector: OpenMeteoConnector | None = None,
        air_quality_connector: OpenMeteoAirQualityConnector | None = None,
        osm_connector: OSMOverpassConnector | None = None,
        gtfs_connector: GTFSConnector | None = None,
        accommodation_connector: AccommodationConnector | None = None,
        clock: Callable[[], datetime] | None = None,
    ):
        self._seen_hashes = set()
        self._watermarks: Dict[str, str] = {}
        self._runs: List[Dict[str, Any]] = []
        self._accepted_records: List[Dict[str, Any]] = []
        self._weather_connector = weather_connector or OpenMeteoConnector()
        self._air_quality_connector = air_quality_connector or OpenMeteoAirQualityConnector()
        self._osm_connector = osm_connector or OSMOverpassConnector()
        self._gtfs_connector = gtfs_connector or GTFSConnector()
        self._accommodation_connector = accommodation_connector or AccommodationConnector()
        self._cache = ConnectorCache()
        self._latest_by_source: Dict[str, List[Dict[str, Any]]] = {}
        self._source_health: Dict[str, Dict[str, Any]] = {}
        self._clock = clock or (lambda: datetime.now(timezone.utc))

    async def _fetch_source(
        self,
        source_type: str,
        *,
        zone_id: Optional[str] = None,
        destination_id: Optional[str] = None,
        **kwargs: Any,
    ) -> ConnectorResult[Dict[str, Any]]:
        now = self._clock()
        destination = destination_id or "nashik-metro"
        if source_type == "open_meteo":
            return await self._weather_connector.fetch_weather(destination_id=destination)
        if source_type == "air_quality":
            return await self._air_quality_connector.fetch_air_quality(destination_id=destination)
        if source_type == "osm_overpass":
            return await self._osm_connector.fetch_zone_geometries(zone_id=zone_id)
        if source_type == "gtfs":
            return await self._gtfs_connector.fetch_feed(route_id=kwargs.get("route_id"))
        if source_type == "accommodation":
            records = self._accommodation_connector.fetch_records(
                sector_id=kwargs.get("sector_id") or zone_id
            )
            return ConnectorResult(
                status="fresh",
                provenance="simulated",
                records=records,
                observedAt=now,
                fetchedAt=now,
                lastSuccessAt=now,
            )
        if source_type == "synthetic":
            connector = SyntheticCrowdConnector(
                seed=kwargs.get("seed", 42),
                scenario=kwargs.get("scenario", "REF-A Simhastha pilgrimage surge"),
            )
            return await connector.fetch_records(
                zone_id=zone_id or "zone-ramkund",
                step=kwargs.get("step", 0),
                timestamp=kwargs.get("timestamp"),
            )
        raise ValueError(f"Unsupported source_type: {source_type}")

    def _unavailable_result(
        self, source_type: str, code: str, message: str, *, retryable: bool = True
    ) -> ConnectorResult[Dict[str, Any]]:
        classification = SOURCE_CATALOG[source_type].classification
        provenance = classification if classification != "realtime" else "observed"
        return ConnectorResult(
            status="unavailable",
            provenance=provenance,
            fetchedAt=self._clock(),
            diagnostics=ConnectorDiagnostics(
                code=code,
                message=message,
                retryable=retryable,
            ),
        )

    def _normalize_result(
        self, source_type: str, result: ConnectorResult[Dict[str, Any]]
    ) -> ConnectorResult[Dict[str, Any]]:
        classification = SOURCE_CATALOG[source_type].classification
        records = [
            {**dict(record), "sourceType": record.get("sourceType", classification)}
            for record in result.records
        ]
        return result.model_copy(update={"records": records}, deep=True)

    @staticmethod
    def _health_payload(
        source_type: str,
        result: ConnectorResult[Dict[str, Any]],
        *,
        diagnostic_code: str | None = None,
        diagnostic_message: str | None = None,
    ) -> Dict[str, Any]:
        definition = SOURCE_CATALOG[source_type]
        return {
            "sourceType": source_type,
            "provider": definition.provider,
            "classification": definition.classification,
            "status": result.status,
            "recordCount": len(result.records),
            "observedAt": result.observedAt.isoformat() if result.observedAt else None,
            "fetchedAt": result.fetchedAt.isoformat(),
            "lastSuccessAt": result.lastSuccessAt.isoformat() if result.lastSuccessAt else None,
            "diagnosticCode": diagnostic_code,
            "diagnosticMessage": diagnostic_message,
        }

    def _record_result(
        self,
        source_type: str,
        result: ConnectorResult[Dict[str, Any]],
    ) -> tuple[ConnectorResult[Dict[str, Any]], Dict[str, Any]]:
        definition = SOURCE_CATALOG[source_type]
        result = self._normalize_result(source_type, result)
        if result.status == "fresh":
            self._latest_by_source[source_type] = [dict(record) for record in result.records]
            if definition.refresh_seconds is not None and definition.stale_seconds is not None:
                self._cache.set(
                    source_type,
                    result,
                    fresh_for_seconds=definition.refresh_seconds,
                    stale_for_seconds=definition.stale_seconds,
                )
            health = self._health_payload(source_type, result)
        else:
            diagnostic = result.diagnostics
            fallback = self._cache.get(source_type, now=self._clock())
            if fallback is not None:
                result = fallback.model_copy(update={"status": "stale"}, deep=True)
                self._latest_by_source[source_type] = [dict(record) for record in result.records]
            else:
                self._latest_by_source.pop(source_type, None)
            health = self._health_payload(
                source_type,
                result,
                diagnostic_code=diagnostic.code if diagnostic else "source_unavailable",
                diagnostic_message=diagnostic.message if diagnostic else "Source unavailable",
            )
        self._source_health[source_type] = health
        return result, health

    async def _execute_source(
        self,
        source_type: str,
        *,
        force: bool,
        zone_id: str | None,
        destination_id: str,
        **kwargs: Any,
    ) -> tuple[ConnectorResult[Dict[str, Any]], Dict[str, Any]]:
        cached = self._cache.get(source_type, now=self._clock())
        previous_status = self._source_health.get(source_type, {}).get("status")
        if cached is not None and cached.status == "fresh" and not force and previous_status != "stale":
            health = self._health_payload(source_type, cached)
            self._source_health[source_type] = health
            self._latest_by_source[source_type] = [dict(record) for record in cached.records]
            return cached, health
        try:
            result = await self._fetch_source(
                source_type,
                zone_id=zone_id,
                destination_id=destination_id,
                **kwargs,
            )
        except Exception as error:
            logger.exception("Connector %s raised an unhandled exception", source_type)
            result = self._unavailable_result(
                source_type,
                "connector_exception",
                str(error),
            )
        return self._record_result(source_type, result)

    async def refresh_sources(
        self,
        source_types: Iterable[str] | None = None,
        *,
        force: bool = False,
        destination_id: str = "nashik-metro",
        zone_id: str | None = None,
    ) -> Dict[str, Any]:
        selected = list(source_types or [
            source_type
            for source_type, definition in SOURCE_CATALOG.items()
            if definition.enabled
        ])
        unknown = [source_type for source_type in selected if source_type not in SOURCE_CATALOG]
        if unknown:
            raise ValueError(f"Unsupported source types: {', '.join(sorted(unknown))}")

        outcomes: Dict[str, Dict[str, Any]] = {}
        for source_type in selected:
            definition = SOURCE_CATALOG[source_type]
            if not definition.enabled:
                outcomes[source_type] = {
                    "sourceType": source_type,
                    "provider": definition.provider,
                    "classification": definition.classification,
                    "status": "disabled",
                    "recordCount": 0,
                    "diagnosticCode": "source_disabled",
                    "diagnosticMessage": definition.limitation,
                }
                continue

            result, health = await self._execute_source(
                source_type,
                force=force,
                zone_id=zone_id,
                destination_id=destination_id,
            )
            outcomes[source_type] = health

        statuses = [outcome["status"] for outcome in outcomes.values()]
        usable = sum(status in {"fresh", "stale"} for status in statuses)
        overall_status = (
            "completed"
            if statuses and all(status == "fresh" for status in statuses)
            else "partial"
            if usable > 0
            else "failed"
        )
        return {
            "status": overall_status,
            "refreshedAt": self._clock().isoformat(),
            "sources": outcomes,
        }

    def get_latest_records(self, source_type: str) -> List[Dict[str, Any]]:
        definition = SOURCE_CATALOG.get(source_type)
        if definition and definition.refresh_seconds is not None:
            cached = self._cache.get(source_type, now=self._clock())
            if cached is None:
                if source_type in self._latest_by_source:
                    self._latest_by_source.pop(source_type, None)
                    self._source_health[source_type] = {
                        **self._source_health.get(source_type, {}),
                        "sourceType": source_type,
                        "provider": definition.provider,
                        "classification": definition.classification,
                        "status": "unavailable",
                        "recordCount": 0,
                        "diagnosticCode": "cached_data_expired",
                        "diagnosticMessage": "Last successful data exceeded its stale window",
                    }
                return []
            if cached.status == "stale" and self._source_health.get(source_type, {}).get("status") == "fresh":
                self._source_health[source_type] = self._health_payload(source_type, cached)
            self._latest_by_source[source_type] = [dict(record) for record in cached.records]
        return [dict(record) for record in self._latest_by_source.get(source_type, [])]

    def get_source_health(self) -> Dict[str, Dict[str, Any]]:
        health: Dict[str, Dict[str, Any]] = {}
        for source_type, definition in SOURCE_CATALOG.items():
            if definition.refresh_seconds is not None:
                self.get_latest_records(source_type)
            if source_type in self._source_health:
                health[source_type] = dict(self._source_health[source_type])
            else:
                health[source_type] = {
                    "sourceType": source_type,
                    "provider": definition.provider,
                    "classification": definition.classification,
                    "status": "disabled" if not definition.enabled else "not_refreshed",
                    "recordCount": 0,
                    "observedAt": None,
                    "fetchedAt": None,
                    "lastSuccessAt": None,
                    "diagnosticCode": "source_disabled" if not definition.enabled else None,
                    "diagnosticMessage": definition.limitation if not definition.enabled else None,
                }
        return health

    def compute_record_hash(self, record: Dict[str, Any]) -> str:
        """Computes deterministic SHA-256 hash over canonical JSON representation."""
        canonical_str = json.dumps(record, sort_keys=True)
        return hashlib.sha256(canonical_str.encode("utf-8")).hexdigest()

    async def trigger_run(
        self,
        source_id: str,
        source_type: str,
        provenance_kind: str = "observed",
        zone_id: Optional[str] = None,
        destination_id: Optional[str] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """Triggers an ingestion run for a specified source or 'all' sources."""
        run_id = str(uuid.uuid4())
        started_at = self._clock().isoformat()
        records: List[Dict[str, Any]] = []
        connector_result: Optional[ConnectorResult[Dict[str, Any]]] = None
        error_detail: Optional[str] = None
        run_status = "completed"
        source_outcomes: Dict[str, Dict[str, Any]] = {}

        try:
            if source_type == "all":
                batch = await self.refresh_sources(
                    destination_id=destination_id or "nashik-metro",
                    zone_id=zone_id,
                    force=True,
                )
                run_status = batch["status"]
                source_outcomes = batch["sources"]
                for selected_source in batch["sources"]:
                    records.extend(self.get_latest_records(selected_source))
                now = self._clock()
                connector_result = ConnectorResult(
                    status="fresh" if records else "unavailable",
                    provenance="derived",
                    records=records,
                    observedAt=now if records else None,
                    fetchedAt=now,
                    lastSuccessAt=now if records else None,
                )
            else:
                if source_type not in SOURCE_CATALOG:
                    raise ValueError(f"Unsupported source_type: {source_type}")
                connector_result, health = await self._execute_source(
                    source_type,
                    force=True,
                    zone_id=zone_id,
                    destination_id=destination_id or "nashik-metro",
                    **kwargs,
                )
                source_outcomes = {source_type: health}
                run_status = "completed" if connector_result.status == "fresh" else "partial"

            if connector_result.status == "unavailable":
                diagnostic = connector_result.diagnostics
                error_detail = diagnostic.message if diagnostic else "source unavailable"
                failed_run = {
                    "runId": run_id,
                    "sourceId": source_id,
                    "sourceType": source_type,
                    "provenanceKind": connector_result.provenance,
                    "status": "failed",
                    "recordsReceived": 0,
                    "recordsAccepted": 0,
                    "recordsRejected": 0,
                    "startedAt": started_at,
                    "completedAt": self._clock().isoformat(),
                    "errorDetail": error_detail,
                    "sourceOutcomes": source_outcomes,
                    "records": [],
                }
                self._runs.append(failed_run)
                return failed_run
            records = connector_result.records
            provenance_kind = connector_result.provenance

        except Exception as e:
            logger.error(f"Ingestion run {run_id} failed: {e}")
            error_detail = str(e)
            failed_run = {
                "runId": run_id,
                "sourceId": source_id,
                "sourceType": source_type,
                "provenanceKind": provenance_kind,
                "status": "failed",
                "recordsReceived": 0,
                "recordsAccepted": 0,
                "recordsRejected": 0,
                "startedAt": started_at,
                "completedAt": self._clock().isoformat(),
                "errorDetail": error_detail,
                "sourceOutcomes": source_outcomes,
                "records": []
            }
            self._runs.append(failed_run)
            return failed_run

        accepted: List[Dict[str, Any]] = []
        rejected: List[Dict[str, Any]] = []

        for rec in records:
            p_hash = self.compute_record_hash(rec)
            if p_hash in self._seen_hashes:
                rejected.append({"record": rec, "reason": "duplicate_payload_hash"})
            else:
                self._seen_hashes.add(p_hash)
                enriched = {
                    **rec,
                    "payloadHash": p_hash,
                    "runId": run_id,
                    "sourceId": source_id,
                    "provenanceKind": rec.get("sourceType", provenance_kind),
                    "ingestedAt": self._clock().isoformat(),
                }
                accepted.append(enriched)
                self._accepted_records.append(enriched)

                # Watermark tracking
                obs_ts = rec.get("observedAt")
                if obs_ts:
                    curr_wm = self._watermarks.get(source_id)
                    if curr_wm is None or obs_ts > curr_wm:
                        self._watermarks[source_id] = obs_ts

        completed_at = self._clock().isoformat()
        run_record = {
            "runId": run_id,
            "sourceId": source_id,
            "sourceType": source_type,
            "provenanceKind": provenance_kind,
            "status": run_status,
            "recordsReceived": len(records),
            "recordsAccepted": len(accepted),
            "recordsRejected": len(rejected),
            "startedAt": started_at,
            "completedAt": completed_at,
            "errorDetail": None,
            "sourceOutcomes": source_outcomes,
            "records": accepted
        }
        self._runs.append(run_record)

        # Supabase persistence if available
        client = get_supabase_client()
        if client:
            try:
                ds_res = client.table("data_sources").select("id").eq("source_type", source_type).limit(1).execute()
                ds_uuid = ds_res.data[0]["id"] if ds_res.data else None

                if ds_uuid:
                    client.table("ingestion_runs").insert({
                        "id": run_id,
                        "data_source_id": ds_uuid,
                        "status": run_status,
                        "records_received": len(records),
                        "records_accepted": len(accepted),
                        "records_rejected": len(rejected),
                        "started_at": started_at,
                        "completed_at": completed_at
                    }).execute()

                    if self._watermarks.get(source_id):
                        client.table("source_watermarks").upsert({
                            "data_source_id": ds_uuid,
                            "last_observed_at": self._watermarks[source_id]
                        }).execute()

                if source_type in ("open_meteo", "all"):
                    dest_res = client.table("destinations").select("id").limit(1).execute()
                    dest_uuid = dest_res.data[0]["id"] if dest_res.data else None
                    if dest_uuid:
                        for rec in accepted:
                            if rec.get("provenance") == "open_meteo":
                                client.table("weather_observations").insert({
                                    "destination_id": dest_uuid,
                                    "temperature_c": rec.get("temperatureC", 32.0),
                                    "apparent_temperature_c": rec.get("apparentTemperatureC", 35.0),
                                    "heat_index_c": rec.get("heatIndexC", 34.0),
                                    "precipitation_mm": rec.get("precipitationMm", 0.0),
                                    "observed_at": rec.get("observedAt")
                                }).execute()

                if source_type in ("synthetic", "all"):
                    for rec in accepted:
                        if rec.get("provenance") == "synthetic_replay":
                            zid = rec.get("zoneId", "zone-ramkund")
                            z_res = client.table("zones").select("id").eq("public_id", zid).execute()
                            z_uuid = z_res.data[0]["id"] if z_res.data else None
                            if z_uuid:
                                client.table("crowd_observations").insert({
                                    "zone_id": z_uuid,
                                    "estimated_population": rec.get("estimatedCrowd", 5000),
                                    "density_per_sqm": rec.get("density", 3.0),
                                    "flow_rate_per_min": rec.get("flowRate", 120.0),
                                    "velocity_kmh": rec.get("velocity", 1.0),
                                    "confidence": rec.get("confidence", 0.95),
                                    "observed_at": rec.get("observedAt")
                                }).execute()

                if source_type in ("gtfs", "all"):
                    for rec in accepted:
                        if rec.get("provenance") == "local_gtfs_archive":
                            zid = rec.get("assignedZoneId", "zone-tapovan")
                            z_res = client.table("zones").select("id").eq("public_id", zid).execute()
                            z_uuid = z_res.data[0]["id"] if z_res.data else None
                            if z_uuid:
                                client.table("transport_observations").insert({
                                    "zone_id": z_uuid,
                                    "route_id": rec.get("routeId", "R-101"),
                                    "vehicle_id": rec.get("vehicleId", "BUS-01"),
                                    "occupancy_percent": rec.get("occupancyPercent", 70.0),
                                    "delay_minutes": rec.get("delayMinutes", 0),
                                    "observed_at": rec.get("observedAt")
                                }).execute()

            except Exception as dbe:
                logger.error(f"Supabase ingestion persistence error: {dbe}")

        return run_record

    def get_watermark(self, source_id: str) -> Optional[str]:
        return self._watermarks.get(source_id)

    def get_all_watermarks(self) -> Dict[str, str]:
        return dict(self._watermarks)

    def get_accepted_records(self, provenance_kind: Optional[str] = None) -> List[Dict[str, Any]]:
        if provenance_kind:
            return [r for r in self._accepted_records if r.get("provenanceKind") == provenance_kind or r.get("provenance") == provenance_kind]
        return self._accepted_records

    def get_runs(self, limit: int = 50) -> List[Dict[str, Any]]:
        return self._runs[-limit:]

    def get_run_by_id(self, run_id: str) -> Optional[Dict[str, Any]]:
        for r in self._runs:
            if r["runId"] == run_id:
                return r
        return None

    def get_accommodation_summary(self) -> List[Dict[str, Any]]:
        return self._accommodation_connector.get_sector_summary()

    def get_accommodation_inventory(self, sector_id: Optional[str] = None) -> List[Dict[str, Any]]:
        return self._accommodation_connector.fetch_records(sector_id=sector_id)


ingestion_service = IngestionService()
