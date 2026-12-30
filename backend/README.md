# Vantage backend

Vantage is a FastAPI command-centre backend for monitoring and simulating crowd, mobility, environmental, accommodation, and response pressure during a large public gathering. It keeps observed, static, derived, and simulated values distinguishable so an operator can understand what is known and what is only a scenario.

## Run locally

From `backend/` on Windows PowerShell:

```powershell
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe run.py
```

The configured example port is `8006`:

- API: `http://127.0.0.1:8006/api/v1`
- OpenAPI: `http://127.0.0.1:8006/docs`
- Health: `http://127.0.0.1:8006/health`

Run tests:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

Live Supabase/OpenAI checks are marked and excluded by the default pytest configuration. Run them only when credentials are intentionally configured.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `VANTAGE_ENVIRONMENT` | no | `development`, `test`, or `production` |
| `HOST`, `PORT` | no | Uvicorn bind address and port |
| `CORS_ORIGINS` | no | JSON list of allowed browser origins |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_DB_URL` | no | Optional persistent store |
| `OPENAI_API_KEY`, `OPENAI_CHAT_MODEL` | no | Optional semantic planning; deterministic operations work without it |
| `AUTHORIZATION_HMAC_SECRET` | yes for consequential actions | HMAC-SHA256 verification for dispatch, closure, and premises publication |
| `OPERATIONAL_STATE_DB_PATH` | no | Durable SQLite authorization, closure, draft, and publication state |
| `OPEN_METEO_URL` | no | Weather forecast/current-conditions endpoint |
| `OPEN_METEO_AIR_QUALITY_URL` | no | Air-quality endpoint |
| `OPEN_METEO_TIMEOUT_SECONDS`, `OPEN_METEO_AIR_QUALITY_TIMEOUT_SECONDS` | no | Provider timeouts |
| `OVERPASS_URL`, `OVERPASS_TIMEOUT_SECONDS`, `OVERPASS_AREA_NAME` | no | OpenStreetMap geographic source |
| `VANTAGE_ORGANIZATION_PUBLIC_ID`, `VANTAGE_EVENT_PUBLIC_ID`, `VANTAGE_TIMEZONE` | no | Default command context |

Do not put real credentials in `.env.example` or commit `.env`.

## Data-source coverage

The catalog is available from `GET /api/v1/ingestion/source-catalog`. Health is available from `GET /api/v1/ingestion/sources`.

### Near real time

- Open-Meteo Forecast API: temperature, humidity, apparent temperature, precipitation, wind, and weather code. Current fields are based on 15-minute model data. The free non-commercial service is rate limited and has no uptime SLA.
- Open-Meteo Air Quality API: PM2.5, PM10, selected gases, and US AQI. This is model-derived regional data, not a calibrated CPCB station measurement.

### Static

- OpenStreetMap Overpass: Nashik geometry and infrastructure. Cache for 24 hours because public instances are shared and can be overloaded.
- Local GTFS archive/route catalog: schedules and configured capacity. No GTFS-Realtime feed is bundled.

### Simulated/manual

- Deterministic crowd replay: estimated crowd, density, flow, and speed for demo scenarios.
- Seed accommodation inventory: operator-managed demonstration capacity and occupancy.
- Configured hospitals, cameras, resources, and traffic baselines in the spatial model.
- Gate counters, camera feed health, and Apollo hospital capacity exposed as deterministic simulations.

### Configured but unavailable from this host

- IMD district warnings/nowcast: official documented endpoints require source-IP whitelisting and returned a whitelist error during verification.
- NDMA SACHET CAP/RSS: the public portal returned HTTP 403 from this host. It is listed as disabled rather than silently substituted.

No verified public Nashik live crowd sensor, traffic, GTFS-Realtime, hospital occupancy, accommodation PMS, or emergency-resource feed is claimed.

## Ingestion and fallback behavior

`POST /api/v1/ingestion/refresh` refreshes enabled sources. Provider results use a shared normalized envelope with `status`, `provenance`, `observedAt`, `fetchedAt`, `lastSuccessAt`, records, and stable diagnostics.

Weather is fresh for 10 minutes and may be served as stale for up to 60 minutes after a failed refresh. Air quality is fresh for 60 minutes and may be served stale for up to three hours. Overpass is fresh for 24 hours and may be served stale for seven days. Expired data is not presented as current. A batch reports `partial` when one provider fails while other inputs remain usable.

Static and simulated sources retain their true classification even when refreshed successfully. `fresh` means the connector result is current for that source; it does not mean the source represents a physical live sensor.

## Orchestration and derived metrics

The current operations endpoints retain the frontend contracts and add `sourceContext`:

- `GET /api/v1/operations/snapshot`
- `GET /api/v1/operations/zones`
- `GET /api/v1/operations/zones/{zone_id}`
- `GET /api/v1/operations/timeline-horizons`
- `GET /api/v1/operations/geographic-model`
- `GET /api/v1/operations/intelligence`
- `GET /api/v1/alerts/derived`

The backend derives:

- utilization = crowd / safe capacity;
- net flow = inflow per minute - outflow per minute;
- time to breach = remaining surge capacity / positive net flow;
- projected crowd = scenario starting crowd + net flow per minute × simulation horizon;
- environmental stress from heat index, precipitation, and air quality;
- accommodation pressure = projected demand / configured available slack;
- emergency response delay from congestion, heat, and available resources;
- overall risk from crowd utilization, mobility, environment, accommodation, and resource pressure.

Threshold crossings create evidence-bearing alerts and advisory recommendations. Recommendations never confirm a route as safe; route-related actions require human verification.

## Operational telemetry

These endpoints accept a bounded `step` query parameter. Identical steps produce the same scenario values; every record is labelled `simulated`:

```powershell
curl.exe -sS "http://127.0.0.1:8006/api/v1/ingestion/gates/telemetry?step=4"
curl.exe -sS "http://127.0.0.1:8006/api/v1/ingestion/cameras/telemetry?step=4"
curl.exe -sS "http://127.0.0.1:8006/api/v1/ingestion/hospitals/telemetry?step=4"
```

## Signed human authorization

Directive dispatch, incident closure, and premises publication use 64-character hexadecimal HMAC-SHA256 signatures. The signer serializes this canonical JSON with UTF-8, sorted keys, and compact separators before signing:

```json
{"action":"dispatch","fields":["<incidentId>","<directiveId>","<idempotentOrderId>","<operatorBadgeId>"]}
{"action":"close","fields":["<incidentId>","<closureReason>","<closureNote>","<operatorBadgeId>"]}
{"action":"publish","fields":["<siteId>","<draftId>","<revision>","<operatorBadgeId>"]}
```

Endpoints:

- `POST /api/v1/incidents/{incidentId}/directives/{directiveId}/dispatch`
- `POST /api/v1/incidents/{incidentId}/close`
- `POST /api/v1/premises/draft`
- `GET /api/v1/premises/drafts/{draftId}`
- `POST /api/v1/premises/{siteId}/publish`

The generic directive patch endpoint rejects unauthorised execution transitions. A recognized Vantage badge, valid signature, and globally unique durable idempotency key are required. Premises publication additionally requires explicit duty-officer confirmation and a verified open exit for every area. Authorization, closure, draft, and publication records are kept in the configured operational-state database across process restarts.

## Deterministic simulation

`POST /api/v1/simulations/run` accepts explicit changes to crowd, flows, traffic, transit capacity, accommodation, heat, precipitation, and resource availability. Identical inputs produce identical projected metrics, alerts, and recommendations.

Example:

```powershell
curl.exe -sS -X POST "http://127.0.0.1:8006/api/v1/simulations/run" `
  -H "Content-Type: application/json" `
  -d '{"scenarioName":"Ritual egress surge","zoneId":"zone-ramkund","horizonMinutes":30,"crowdMultiplier":1.8,"inflowMultiplier":1.6,"outflowMultiplier":0.7,"trafficCongestionPercent":92,"transitCapacityMultiplier":0.7,"accommodationDemandBeds":4500,"availableResourcePercent":45}'
```

The response contains baseline and projected states, deltas, risk tier, evidence-bearing alerts, explainable recommendations, model assumptions, and input-source classifications. It is always labelled `simulated`.

## Useful API calls

```powershell
curl.exe -sS "http://127.0.0.1:8006/health"
curl.exe -sS "http://127.0.0.1:8006/api/v1/ingestion/source-catalog"
curl.exe -sS -X POST "http://127.0.0.1:8006/api/v1/ingestion/refresh" -H "Content-Type: application/json" -d '{"source_types":["open_meteo","air_quality"],"force":true}'
curl.exe -sS "http://127.0.0.1:8006/api/v1/ingestion/sources"
curl.exe -sS "http://127.0.0.1:8006/api/v1/operations/snapshot"
curl.exe -sS "http://127.0.0.1:8006/api/v1/operations/intelligence"
```

## Known limitations and next steps

- The in-process cache is appropriate for a single hackathon instance; use Redis for horizontally scaled deployments.
- Refresh is explicit through the API. A deployment scheduler should call it every 10 minutes, or a durable worker should own polling.
- Overpass data quality depends on OpenStreetMap contributors and public-instance availability.
- The current environmental sources are model-derived. Prefer approved IMD/CPCB feeds or calibrated on-site sensors when access becomes available.
- Replace seeded crowd, traffic, accommodation, hospitals, and resources only when a real agency feed exists; keep the adapters and provenance contract unchanged.
- Persist simulation runs and approvals in Supabase for multi-operator audit history.
- Add agency-authenticated IMD and NDMA connectors after allowlisting instead of screen-scraping their portals.

## Research references

- Open-Meteo forecast documentation: <https://open-meteo.com/en/docs>
- Open-Meteo terms and free-tier limits: <https://open-meteo.com/en/terms>
- OpenStreetMap Overpass API guidance: <https://wiki.openstreetmap.org/wiki/Overpass_API>
- IMD API documentation: <https://mausam.imd.gov.in/imd_latest/contents/api.pdf>
- NDMA SACHET portal: <https://sachet.ndma.gov.in/>
