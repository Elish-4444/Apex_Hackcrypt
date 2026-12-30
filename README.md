# VANTAGE — Autonomous Urban Traffic Intelligence & Emergency Corridor Engine

**Hackathon:** Apex HackCrypt · **Team:** Apex · **Problem Statement:** PS-03  
**GitHub:** https://github.com/Elish-4444/Apex_Hackcrypt

VANTAGE is a connected, predictive, simulation-verified, and human-approved urban traffic intelligence platform built by adapting the reusable Dual-Cognition, Counterfactual Simulator, Anti-Herding, and SHA-256 Audit Ledger architecture from Hack Celestial 3 into the **PS-03 Autonomous Urban Traffic Intelligence** domain.

---

## Key Capabilities

1. **Unified Traffic Data Ingestion & Provenance Tracking** — Normalises 10 source categories (CCTV/CV, GPS probe, V2X, SUMO, traffic density, road closures, accidents, construction diversions, emergency vehicle locations, and weather/AQI). Simulated feeds are explicitly tagged `provenance: "simulated"`.
2. **Deterministic Traffic Physics & Congestion Prediction** — Pure Python BPR link travel-time, Greenshields speed-density-flow, TCPI (0–100), Time-to-Gridlock, and +15m / +30m / +60m congestion forecasts.
3. **Adaptive Signal Optimisation & Green-Wave Coordination** — Webster optimal cycle/split calculator with configurable `minGreenSec`/`maxGreenSec` safety bounds, downstream spillover guards, and multi-intersection progression offsets.
4. **Emergency Vehicle Priority Corridors** — Multi-intersection pre-emption planning for ambulances and fire units with baseline vs priority ETA comparison.
5. **Anti-Herding Alternative Routing** — Capacity-weighted route distribution across parallel corridors to stop diverted drivers from overloading a single alternate road while preserving emergency corridors.
6. **Counterfactual Simulation Lab** — Tests signal changes, road closures, green-wave sync, emergency priority, and anti-herding splits before any human approval.
7. **Human-in-the-Loop L2 Autonomy Gate & SHA-256 Audit Ledger** — Enforces explicit operator Approve / Reject / Verify decisions chained with SHA-256 hashes.
8. **HackCrypt 2.0 Obsidian Command Console** — 9 interactive screens with Space Grotesk + Space Mono typography, neon crimson `#FF244F`, emerald `#10B981`, and a dark MapLibre GL + Deck.gl operational map of Mumbai's WEH / BKC / Dadar / Sion / Kurla arterial network.

---

## Local Setup & Startup

### 1. Backend (FastAPI · Python 3.13)
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
API docs: `http://localhost:8000/docs`  
Key PS-03 endpoints:
- `GET  /api/v1/traffic/snapshot`
- `GET  /api/v1/traffic/map-geojson?horizon=0|15|30|60`
- `POST /api/v1/traffic/incidents`
- `POST /api/v1/traffic/incidents/{id}/{acknowledge|mitigate|resolve}`
- `GET  /api/v1/traffic/anti-herding-routes`
- `POST /api/v1/traffic/simulations/counterfactual`
- `POST /api/v1/traffic/approvals/{id}/decide`
- `GET  /api/v1/traffic/audit-trail`
- `GET/PUT /api/v1/traffic/settings/safety-constraints`

### 2. Frontend (Next.js 16 · React 19 · MapLibre + Deck.gl)
```bash
cd frontend
pnpm install
pnpm dev
```
Open `http://localhost:3000` (landing) or `http://localhost:3000/dashboard` (command console).

---

## Verification & Testing

```bash
# Backend PS-03 unit & API integration tests
cd backend
python -m pytest tests/unit/test_traffic_math.py tests/api/test_traffic_api.py -v

# Frontend production build
cd frontend
pnpm build
```

---

## Documentation Index

- [APEX_PROBLEM_STATEMENT_ANALYSIS.md](./APEX_PROBLEM_STATEMENT_ANALYSIS.md) — PS-03 framing, external TomTom benchmark verification, MVP vs production scope.
- [APEX_IMPLEMENTATION_MAPPING.md](./APEX_IMPLEMENTATION_MAPPING.md) — Full module-by-module classification (Retained / Modified / Replaced / Removed / Newly Implemented).
- [ARCHITECTURE.md](./ARCHITECTURE.md) — 5-tier system architecture, deterministic traffic physics formulas, and L2 Autonomy governance.

---

## Credibility & Data Disclaimer

- External benchmark cited for Mumbai context (TomTom Traffic Index, **not** a VANTAGE result): 63.2% average congestion level, 126 hours/year peak rush-hour delay, 16.9 km/h evening rush-hour speed.
- All dynamic vehicle counts, CCTV/CV detections, emergency beacons, and counterfactual deltas in the MVP are **simulated** and clearly labeled in both the API and UI.
- Physical traffic-signal actuation is **never** performed autonomously; the MVP executes approved decisions in simulation mode with SHA-256 audit logging.
