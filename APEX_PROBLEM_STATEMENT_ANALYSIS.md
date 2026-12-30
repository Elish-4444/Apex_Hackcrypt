# APEX_PROBLEM_STATEMENT_ANALYSIS — PS-03

**Hackathon:** Apex HackCrypt  
**Team:** Apex  
**Product:** VANTAGE — Autonomous Urban Traffic Intelligence & Emergency Corridor Engine  
**Problem Statement:** PS-03 — Autonomous Urban Traffic Intelligence & Emergency Mobility Optimization  

---

## 1. Problem Framing

Conventional urban traffic management systems remain fragmented across:
- Fixed-time traffic signals that cannot respond to real-time queue accumulation.
- Isolated CCTV feeds monitored reactively without network-level fusion.
- Manual incident detection and traffic-police dispatch after gridlock has already propagated.
- Uncoordinated consumer navigation apps that push every driver onto the same alternate road (**traffic herding**).
- Emergency vehicles (ambulances, fire engines) dispatched without coordinated multi-intersection green corridors.

The root cause is **not** a lack of cameras or consumer GPS apps — it is the absence of a **connected, predictive, simulation-verified, and human-approved mobility intelligence layer**.

---

## 2. Published Benchmark Context (External Reference)

Verified external urban congestion reference for **Mumbai** (TomTom Traffic Index — *external published benchmark, NOT VANTAGE measured output*):

| Metric | Value | Definition |
| --- | --- | --- |
| Average Congestion Level | **63.2%** | Extra travel time vs free-flow uncongested conditions |
| Annual Rush-Hour Time Lost | **126 hours/year** | Peak rush-hour delay accumulated by an average commuter (~5 days 6 hours) |
| Evening Rush-Hour Avg Speed | **16.9 km/h** | Average traffic speed during evening peak period |
| Ranking | **18th globally / 3rd in India** | Behind Bengaluru and Pune in the annual index |

> **Credibility Note:** Any projected improvements (such as emergency response time deltas, delay reductions, fuel or emissions estimates) displayed inside VANTAGE's MVP are computed by deterministic simulation models over clearly labeled **simulated Mumbai arterial network data** (`provenance: "simulated"`). They are never claimed as verified live city deployment results.

---

## 3. Core PS-03 Functional Requirements & VANTAGE Response

| # | PS-03 Requirement | VANTAGE Implementation |
| --- | --- | --- |
| 1 | Understand current traffic conditions | Unified multi-source ingestion normalizer + Mumbai arterial digital twin (10 intersections, 14 corridors, 6+ sensor categories) |
| 2 | Predict congestion before severity peaks | Short-horizon deterministic flow propagation predictor (+15m, +30m, +45m, +60m) with upstream→downstream spillover modeling |
| 3 | Detect crashes, road closures & anomalies | Automated incident detector + central Incident Management console with acknowledge/resolve/create workflow |
| 4 | Dynamically adapt traffic signal timings | Webster-based optimal cycle & green-split calculator with configurable `minGreenSec` / `maxGreenSec` safety bounds and downstream spillover guard |
| 5 | Coordinate multiple intersections | Corridor-level green-wave coordination engine computing progression offsets (`d / v_prog mod C`) across linked arterial intersections |
| 6 | Prioritise emergency vehicles | Multi-intersection emergency corridor planner (ambulance/fire) evaluating candidate routes, pre-emption deltas, and human approval gate |
| 7 | Generate & distribute alternative routes | Anti-herding route distributor splitting traffic across 2–3 parallel corridors using capacity-weighted BPR impedance |
| 8 | Prevent traffic herding | Equilibrium-style split allocation preventing secondary corridor collapse while preserving active emergency corridors |
| 9 | Test interventions before applying | Counterfactual Simulation Lab comparing baseline vs proposed signal, closure, emergency priority, reroute, and green-wave scenarios |
| 10 | Unified interactive operational map | Dark-mode MapLibre GL + Deck.gl command map showing intersections, signal states, congestion arteries, incidents, closures, emergency units, primary & alternate routes |

---

## 4. Safety & Governance Principle

Every high-impact action follows the **L2 Autonomy Workflow**:

```text
LIVE / SIMULATED DATA → PREDICT → EXPLAIN → SIMULATE → HUMAN APPROVAL → ACT (SIMULATED) → VERIFY
```

- **Deterministic physics** (BPR travel time, Greenshields speed-density, Webster cycle, spillover guards) validate all timing and routing math.
- **LLM reasoning** (optional, via LangGraph/OpenAI-compatible client) never directly actuates physical signals.
- Every approval/rejection is recorded in an immutable **SHA-256 hash-chained Audit Ledger** (`backend/app/core/audit.py`).

---

## 5. MVP vs Production-Scale Scope Boundary

| Layer | 24-Hour Hackathon MVP (Implemented) | Production-Scale Roadmap (Planned) |
| --- | --- | --- |
| Backend & API | FastAPI (Python 3.13) + Pydantic v2 + SQLite runtime state + optional Supabase/PostgreSQL | Multi-region FastAPI + Kafka event bus + TimescaleDB hypertables |
| Traffic Ingestion | Normalised connectors + deterministic simulation mode + Open-Meteo live weather/AQI (when reachable) | Live RTSP CCTV + YOLOv8 GPU inference + V2X RSU/OBU + induction loop feeds |
| Optimisation | Deterministic BPR, Greenshields, Webster cycle, green-wave offset, capacity-weighted anti-herding | Google OR-Tools MILP network solver + multi-agent RL with safety shield |
| Simulation | Deterministic counterfactual engine + SUMO-compatible ingestion schema | Live TraCI co-simulation with SUMO microscopic traffic engine |
| Frontend & GIS | Next.js 16 + React 19 + TypeScript + MapLibre GL + Deck.gl | Dedicated WebGL tile cluster + SSO/RBAC municipal NOC deployment |
| Signal Control | Human-approved simulated actuation + SHA-256 audit ledger | Authenticated ATCS / NEMA / NTCIP field-controller gateway |
