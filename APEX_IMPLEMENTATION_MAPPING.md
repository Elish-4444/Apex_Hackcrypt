# APEX_IMPLEMENTATION_MAPPING — Hack Celestial 3 → Apex HackCrypt PS-03

This document maps every relevant module from the original **Hack Celestial 3 VANTAGE** repository (kept completely untouched at `D:\Hackcrypt\hackcelestial3`) into **Apex HackCrypt VANTAGE (PS-03)** at `D:\Hackcrypt\Apex_Hackcrypt`.

Classification legend:
- **Retained**: Reused as-is with full compatibility.
- **Modified**: Adapted structurally/domain-wise from crowd management to urban traffic intelligence.
- **Replaced**: Replaced with a PS-03 traffic-specific equivalent.
- **Removed**: Excluded because it conflicted with PS-03 or contained obsolete large binary assets.
- **Newly Implemented**: Built specifically to deliver PS-03 requirements.

---

## Backend Modules

| Module | Classification | Rationale |
| --- | --- | --- |
| `backend/app/core/audit.py` | **Retained** | Cryptographic SHA-256 hash-chained audit ledger directly fulfills PS-03 human approval & accountability requirements. |
| `backend/app/core/errors.py`, `llm_client.py`, `supabase_client.py` | **Retained** | Reusable error handling, optional LLM client wrapper (for Dual-Cognition), and optional Supabase persistence. |
| `backend/app/services/auth_service.py`, `authorization.py` | **Retained** | Existing auth and RBAC/HMAC authorization primitives. |
| `backend/app/services/operations/math/pressure_index.py` | **Retained** | Deterministic multi-factor pressure calculation pattern reused alongside new traffic physics math. |
| `backend/app/services/operations/math/time_to_breach.py` | **Retained** | Deterministic time-to-threshold utility reused alongside Time-to-Gridlock. |
| `backend/app/services/operations/math/traffic_math.py` | **Newly Implemented** | Deterministic BPR travel-time model, Greenshields speed-density-flow, Webster optimal signal cycle, green-wave offsets, queue estimation, and TCPI. |
| `backend/app/schemas/traffic.py` | **Newly Implemented** | Strict Pydantic v2 contracts for intersections, corridors, signal plans, emergency units, priority corridors, anti-herding routes, counterfactual scenarios, approval items, and data source health. |
| `backend/app/services/traffic/network_data.py` | **Newly Implemented** | Seeded Mumbai arterial digital twin (10 real-coordinate intersections: Bandra, Mahim, Dadar TT, Sion, BKC, Kurla, Santacruz, Matunga, Dharavi, Sea Link; 14 directional corridors; emergency units; incidents; hospital hubs) explicitly tagged `provenance: "simulated"`. |
| `backend/app/services/traffic/service.py` | **Newly Implemented** | Core PS-03 Traffic Intelligence Engine: unified snapshot, +15/+30/+45/+60m congestion prediction, incident CRUD & acknowledge/resolve, adaptive signal optimization with spillover guards, multi-intersection green-wave coordination, emergency corridor planning, anti-herding route distributor, counterfactual simulator, human-in-the-loop approval queue wired to `audit_ledger`. |
| `backend/app/routes/traffic_routes.py` | **Newly Implemented** | REST API v1 endpoints under `/api/v1/traffic/*` covering dashboard snapshot, map GeoJSON, predictions, incidents, signal optimisation, green-wave coordination, emergency corridors, anti-herding routing, counterfactual simulation, approvals, audit trail, safety constraints, and ingestion source health. |
| `backend/app/services/planning/graph.py` | **Retained** | LangGraph Dual-Cognition workflow with L2 Autonomy Gate (`await_authorization`) preserved intact. |
| `backend/app/services/ingestion/` | **Retained + Extended** | Existing source catalog, Open-Meteo weather/AQI connectors, and caching retained; extended via unified traffic ingestion status/health endpoints covering CCTV/CV, GPS, V2X, SUMO, closures, accidents, construction, emergency vehicles, density observations. |
| `backend/app/services/knowledge_graph/service.py` | **Retained** | Causal lineage graph service retained alongside traffic dependency topology. |
| `backend/app/main.py` | **Modified** | Rebranded title/description to Apex HackCrypt PS-03 VANTAGE and mounted `traffic_routes` at `/api/v1/traffic`. |
| `backend/app/config.py` | **Modified** | Updated default context IDs from `SIMHASTHA-KUMBH-2026` / `MH-POLICE-NASHIK` to `APEX-MUMBAI-TRAFFIC-2026` / `APEX-TRAFFIC-OPS`. |
| `backend/data/otp/` (20+ MB Portland GTFS/graph.obj) | **Removed** | Unrelated Portland transit binary graph (~20 MB); excluded to keep Apex_Hackcrypt clean and fast. |
| `backend/db/sql.db`, `sql1.db` | **Removed** | Legacy local SQLite snapshots from Hack Celestial 3 crowd scenario. |
| `scratch/audio.wav` (9 MB) | **Removed** | Temporary test recording unrelated to PS-03. |

---

## Frontend Modules

| Module | Classification | Rationale |
| --- | --- | --- |
| `frontend/package.json` | **Retained** | Keeps Next.js 16, React 19, TypeScript, MapLibre GL 6, Deck.gl 9.4, Zod 4, Framer Motion, Lucide Icons, Tailwind 4, Vitest. |
| `frontend/src/app/layout.tsx` | **Modified** | Switches typography to **Space Grotesk** (`--font-display` / `--font-body`) and **Space Mono** (`--font-mono`) with PS-03 metadata branding. |
| `frontend/src/app/globals.css` | **Modified** | Applies **HackCrypt 2.0** obsidian command-center theme (`#09090B`, `#FF244F`, `#10B981`, dark charcoal surfaces, subtle scanlines, geometric motif styling). |
| `frontend/src/app/page.tsx` | **Replaced** | Replaces Simhastha crowd landing page with a crisp HackCrypt 2.0 VANTAGE PS-03 urban traffic command landing page routing directly into `/dashboard`. |
| `frontend/src/app/dashboard/page.tsx` | **Modified** | Mounts the new unified PS-03 `TrafficCommandShell` with dark loading state and `ChunkErrorBoundary`. |
| `frontend/src/lib/traffic-api.ts` | **Newly Implemented** | Typed API client connecting to FastAPI `/api/v1/traffic/*` with resilient offline-first local fallback if the backend server is starting/unreachable (always clearly flagging connection & provenance status). |
| `frontend/src/features/traffic/types.ts` | **Newly Implemented** | Frontend TypeScript contracts matching `backend/app/schemas/traffic.py`. |
| `frontend/src/features/traffic/components/traffic-map.tsx` | **Newly Implemented** | Dark-matter MapLibre GL + Deck.gl interactive operational map with road congestion layers, signal status markers, incidents, closures, emergency vehicles, primary & anti-herding alternate routes, green-wave corridor highlights, horizon switcher (Now / +15m / +30m / +45m / +60m), layer toggles, and selectable intersection inspector. |
| `frontend/src/features/traffic/components/command-shell.tsx` | **Newly Implemented** | Unified obsidian shell with geometric `○ △ □` status motifs, sidebar navigation across all 9 PS-03 screens, topbar search/status/provenance indicator, and live backend refresh controls. |
| `frontend/src/features/traffic/components/views/overview-view.tsx` | **Newly Implemented** | Screen 1: VANTAGE Command Console (KPIs, active incidents, emergency units, priority corridors, prediction summary, alerts, embedded map). |
| `frontend/src/features/traffic/components/views/incidents-view.tsx` | **Newly Implemented** | Screen 3: Incident Management (filterable table, severity/status controls, create incident modal/form, acknowledge & resolve actions). |
| `frontend/src/features/traffic/components/views/signals-view.tsx` | **Newly Implemented** | Screen 4: Signal Optimisation (intersection timing matrix, Webster optimal vs current cycle, downstream spillover guard, green-wave corridor planner, human approval gate). |
| `frontend/src/features/traffic/components/views/corridors-view.tsx` | **Newly Implemented** | Screen 5: Emergency Corridor Management (active ambulances/fire units, route evaluation, multi-intersection pre-emption plan, explicit Approve/Reject/Verify workflow, audit ledger feed). |
| `frontend/src/features/traffic/components/views/simulation-view.tsx` | **Newly Implemented** | Screen 6: Counterfactual Simulation Lab (baseline vs proposed comparison for signal change, road closure, emergency priority, anti-herding reroute, green-wave sync). |
| `frontend/src/features/traffic/components/views/routing-view.tsx` | **Newly Implemented** | Screen 7: Anti-Herding Alternative Routing (parallel corridor splits, capacity/predicted congestion bars, emergency exclusion flags, rationale cards). |
| `frontend/src/features/traffic/components/views/analytics-view.tsx` | **Newly Implemented** | Screen 8: Analytics & Reports (Current vs Predicted vs Historical SVG chart, incident breakdown, TomTom 2025 benchmark reference cleanly separated, SHA-256 chain integrity verification). |
| `frontend/src/features/traffic/components/views/settings-view.tsx` | **Newly Implemented** | Screen 9: Settings & Data Sources (10 ingestion source health cards, freshness indicators, Simulation Mode flag, safety constraint editor, MVP vs Production architecture table). |
| `frontend/src/components/ui/*`, `frontend/src/lib/utils.ts` | **Retained** | Shared Shadcn/Radix UI primitives and Tailwind helper utilities. |
| `frontend/public/maplibre*` | **Retained** | Local MapLibre worker assets for fast, reliable map rendering. |
