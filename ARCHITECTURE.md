# ARCHITECTURE — VANTAGE (Apex HackCrypt PS-03)

**Product:** VANTAGE — Autonomous Urban Traffic Intelligence & Emergency Corridor Engine  
**Hackathon:** Apex HackCrypt · Team Apex · PS-03  

---

## 1. Five-Tier System Architecture

```mermaid
flowchart TD
    subgraph T1["Tier 1 — Data Ingestion"]
        CCTV["CCTV & CV Detection (YOLO adapter)"]
        GPS["GPS Probe Streams"]
        V2X["V2X BSM / SPaT (schema ready)"]
        SUMO["SUMO Simulation Connector"]
        INC["Incident / Closure / Construction Reports"]
        WX["Open-Meteo Weather & Air Quality"]
    end

    subgraph T2["Tier 2 — Data Fusion"]
        NORM["Schema Normalisation & Provenance Tagging"]
        HEALTH["Source Health & Freshness Monitor"]
        HASH["SHA-256 Deduplication & Validation"]
    end

    subgraph T3["Tier 3 — Decision Engine"]
        PHYS["Deterministic Physics (BPR, Greenshields, Webster)"]
        PRED["Congestion Predictor (+15/+30/+45/+60m)"]
        SIG["Adaptive Signal & Green-Wave Coordinator"]
        HERD["Anti-Herding Route Distributor"]
        EMRG["Emergency Corridor Pre-emption Planner"]
        SIM["Counterfactual Traffic Simulator"]
        DUAL["Dual-Cognition AI (LangGraph L2 Gate)"]
    end

    subgraph T4["Tier 4 — Backend (FastAPI)"]
        API["REST API v1 (/api/v1/traffic/*)"]
        AUTH["Auth & Authorization Services"]
        AUDIT["SHA-256 Hash-Chained Audit Ledger"]
        STORE["In-Memory / SQLite State (+ optional Supabase)"]
    end

    subgraph T5["Tier 5 — Command Interfaces (Next.js 16)"]
        UI["VANTAGE Command Console (HackCrypt 2.0 Theme)"]
        MAP["MapLibre GL + Deck.gl Dark Operational Map"]
        APPR["Human-in-the-Loop Approval Workflow"]
    end

    T1 --> T2
    T2 --> T3
    T3 --> T4
    T4 --> T5
    APPR -->|"Explicit Approve / Reject"| AUDIT
    AUDIT --> API
```

---

## 2. Deterministic Traffic Physics Engine

All safety-critical traffic calculations live in `backend/app/services/operations/math/traffic_math.py`:

1. **BPR Travel-Time Function:**  
   `t = t_0 * (1 + alpha * (V / C)^beta)` with `alpha = 0.15`, `beta = 4.0`.
2. **Greenshields Speed–Density–Flow Model:**  
   `v = v_free * max(0.05, 1 - k / k_jam)`, `q = k * v`.
3. **Webster's Optimal Signal Cycle:**  
   `C_opt = clamp((1.5 * L + 5) / max(0.05, 1 - Y), C_min, C_max)` where `L` is total lost time and `Y = sum(q_i / s_i)` is total flow ratio.
4. **Green-Split Allocation with Safety Bounds & Downstream Spillover Guard:**  
   Each phase green time is clamped to `[min_green_sec, max_green_sec]`. If a downstream intersection's predicted utilization exceeds `downstream_spillover_cap_pct` (default `85%`), green extension is automatically capped to avoid cascading gridlock.
5. **Green-Wave Progression Offset:**  
   `offset_i = round((distance_m / (v_progression_kmh / 3.6)) % cycle_sec)`.
6. **Traffic Congestion Pressure Index (TCPI, 0–100):**  
   Deterministic composite of V/C utilization, inflow/outflow trend, short-horizon prediction, downstream dependency stress, and weather friction.

---

## 3. Dual-Cognition AI & Human-in-the-Loop Safety Gate

- **Fast Deterministic Path (System 1):** Continuous TCPI updates, BPR cost calculation, Webster cycle math, anti-herding splits, and threshold alerts run purely in Python with zero LLM calls.
- **Deliberative Path (System 2):** Complex multi-corridor incident synthesis uses the retained LangGraph workflow (`backend/app/services/planning/graph.py`), gated by `await_authorization` (L2 Autonomy Gate). When no `OPENAI_API_KEY` / `GEMINI_API_KEY` is configured, VANTAGE cleanly returns deterministic tactical reasoning labeled as `deterministic_fallback`.
- **Execution Gate:** No signal change, green-wave offset, road diversion, or emergency pre-emption is applied without explicit operator approval, and every decision writes a tamper-evident SHA-256 link to `audit_ledger`.

---

## 4. Data Provenance Policy

Every data source and API payload explicitly tags provenance:
- `near_realtime` — External live weather/air-quality APIs (Open-Meteo) when reachable.
- `static` — Network geometry, hospital locations, OSM metadata.
- `simulated` — Mumbai arterial vehicle counts, CCTV/CV detections, V2X probes, SUMO-format telemetry, incident scenarios, and counterfactual projections.

Simulated data is **never** presented as verified live traffic sensor output.

---

## 5. MVP vs Production Deployment Architecture

| Component | Hackathon MVP | Production Target |
| --- | --- | --- |
| Streaming Ingestion | Normalised REST + deterministic replay | Apache Kafka / Redpanda |
| Storage | Runtime memory / SQLite (+ optional Supabase) | PostgreSQL + TimescaleDB |
| Optimisation | Deterministic BPR/Webster heuristics | OR-Tools MILP + constrained RL |
| Micro-Simulation | Counterfactual macroscopic engine | SUMO + TraCI live bridge |
| Field Actuation | Simulated approval + SHA-256 audit log | Authenticated ATCS / NTCIP gateway |
