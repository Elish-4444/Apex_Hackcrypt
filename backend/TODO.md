# TASK: BUILD THE COMPLETE MVP BACKEND + DATA INGESTION + ORCHESTRATION + SIMULATION ENGINE

## Context

We are building this project for a **24-hour hackathon**.

According to the problem statement, one of the core requirements is to build an **orchestration engine** that collects information from multiple sources, understands the current situation, processes the data, detects problems, simulates possible scenarios, and produces useful operational insights.

Our current weakness is that we do not yet know:

* Exactly what data we need.
* Where that data should come from.
* Which data is available in real time.
* Which free APIs/datasets can provide it.
* Which information cannot realistically be fetched.
* Which unavailable information can instead be derived or estimated.
* How all these data sources should feed into the orchestration engine.

I want you to solve this problem end-to-end.

The frontend/UI has already been designed.

**DO NOT connect the backend to the frontend and DO NOT redesign the frontend.**

Your job is to build a backend that provides everything the frontend will eventually require.

---

# 1. FIRST UNDERSTAND THE PRODUCT

Before writing code, thoroughly study:

1. The problem statement pasted below.
2. Every UI screenshot/image I have provided.
3. Every screen and component visible in the UI.
4. Every metric, card, chart, alert, map layer, status, recommendation, simulation, etc. shown in the UI.
5. The expected user workflow.
6. The purpose of the orchestration system.

Do not blindly create CRUD APIs.

First understand what the actual system is supposed to accomplish.

Think about the system as:

```text
REAL-TIME DATA SOURCES
        +
HISTORICAL / STATIC DATA
        +
SIMULATED DATA
        |
        v
+----------------------+
|    DATA INGESTION    |
+----------+-----------+
           |
           v
+----------------------+
| NORMALIZATION / ETL  |
+----------+-----------+
           |
           v
+----------------------+
| UNIFIED SYSTEM STATE |
+----------+-----------+
           |
           v
+---------------------------+
|   ORCHESTRATION ENGINE    |
+-------------+-------------+
              |
      +-------+-------+
      |               |
      v               v
 RULE ENGINE      AI / MODELS
      |               |
      +-------+-------+
              |
              v
     +-------------------+
     | SIMULATION ENGINE |
     +---------+---------+
               |
               v
       OPERATIONAL STATE
               |
      +--------+---------+
      |        |         |
      v        v         v
    RISKS    ALERTS   FORECASTS
      |        |         |
      +--------+---------+
               |
               v
        RECOMMENDATIONS
               |
               v
          BACKEND APIs
               |
               v
       EXISTING FRONTEND
        (connect later)
```

The backend must implement this pipeline properly.

---

# 2. REAL-TIME DATA IS A MAJOR PRIORITY

This is extremely important.

## MAXIMIZE REAL-TIME DATA.

Do not default to mocks just because this is a hackathon.

I want you to actively research, find, test, and integrate the **maximum amount of useful real-time or near-real-time data that we can realistically obtain for free**.

Search extensively for:

* Free APIs
* Government APIs
* Open-data portals
* Public datasets
* Live feeds
* Near-real-time datasets
* Public GIS services
* WMS/WFS/WMTS services
* OpenStreetMap-based services
* Public transportation feeds
* GTFS / GTFS-Realtime
* Weather APIs
* Traffic APIs
* Event feeds
* Emergency/disaster feeds
* Satellite/open geospatial feeds
* Population datasets
* Infrastructure datasets
* POI/location databases
* Public safety datasets
* Environmental monitoring feeds
* Open-source projects that already aggregate useful data
* GitHub projects that can accelerate integration
* Free-tier APIs suitable for a hackathon

These are examples only.

Determine the actual sources based on the problem statement and UI.

---

# 3. REAL-TIME DATA PRIORITY ORDER

For every metric required by the system, follow this priority:

```text
1. LIVE / REAL-TIME DATA
          ↓
2. NEAR-REAL-TIME DATA
          ↓
3. RECENT DATA
          ↓
4. STATIC / HISTORICAL DATA
          ↓
5. DERIVED DATA
          ↓
6. RULE-BASED ESTIMATION
          ↓
7. AI / ML PREDICTION
          ↓
8. SIMULATED / MOCK DATA
```

Mocking should be the **last option**, not the first.

However, do not waste hours trying to obtain data that is clearly inaccessible.

Remember that this is still a 24-hour hackathon.

---

# 4. RESEARCH EVERY REQUIRED DATA POINT

Inspect the UI and problem statement and create a complete internal data requirement map.

For every important field/metric determine:

```text
UI FIELD
   |
   v
WHAT DOES IT REPRESENT?
   |
   v
WHAT RAW DATA IS REQUIRED?
   |
   v
CAN WE GET IT LIVE?
   |
   +---- YES ---> FIND API / FEED
   |
   +---- NO ----> CAN IT BE DERIVED?
                      |
                      +---- YES ---> DERIVE IT
                      |
                      +---- NO ----> CAN IT BE PREDICTED?
                                         |
                                         +---- YES ---> MODEL / RULE
                                         |
                                         +---- NO ---> SIMULATE
```

Classify every major value as:

```text
REALTIME
NEAR_REALTIME
STATIC
DERIVED
PREDICTED
SIMULATED
```

---

# 5. CREATE A DATA SOURCE MATRIX BEFORE IMPLEMENTATION

Before coding, produce a table internally similar to:

| Required Data  | Used By         | Source           | Update Frequency | Free? | Method    |
| -------------- | --------------- | ---------------- | ---------------- | ----- | --------- |
| Weather        | Risk Engine     | API X            | 5 min            | Yes   | REALTIME  |
| Traffic        | Mobility Engine | API Y            | 2 min            | Yes   | REALTIME  |
| Population     | Capacity Engine | Dataset Z        | Static           | Yes   | STATIC    |
| Crowd Estimate | Crowd Engine    | Derived          | Dynamic          | Yes   | DERIVED   |
| Hotel Pressure | Resource Engine | Multiple signals | Dynamic          | Yes   | PREDICTED |

Do this for **all important data required by the product**.

For every external source document:

* Provider
* Endpoint/feed
* Authentication requirement
* Rate limits
* Geographic coverage
* Update frequency
* Data format
* Reliability
* Free-tier restrictions
* How we will use it
* Fallback if unavailable

This will prevent us from randomly integrating APIs.

---

# 6. FIND THE MAXIMUM USEFUL REAL-TIME SOURCES

Spend meaningful effort researching live sources.

If two APIs provide similar information, prefer the one that:

1. Is free.
2. Requires no payment method if possible.
3. Has reasonable rate limits.
4. Has good coverage for our target geography.
5. Updates frequently.
6. Is reliable enough for a hackathon demonstration.
7. Has simple integration.
8. Has clear documentation.

Do not integrate ten useless APIs just to increase the API count.

The goal is:

> **Maximum useful real-time coverage.**

Not:

> Maximum number of APIs.

---

# 7. USE MULTIPLE DATA SOURCES TOGETHER

The value of this project should come from **combining data**, not simply displaying API responses.

Example:

```text
Weather API --------\
                     \
Traffic API ----------\
                       \
Crowd Feed -------------> ORCHESTRATION ENGINE
                       /
Transport Data --------/
                     /
Event Data ----------/
                   /
Infrastructure ----/
```

Then:

```text
ORCHESTRATION ENGINE
        |
        +--> Current Situation
        |
        +--> Resource Pressure
        |
        +--> Crowd Risk
        |
        +--> Mobility Risk
        |
        +--> Emergency Risk
        |
        +--> Predictions
        |
        +--> Alerts
        |
        +--> Recommended Actions
```

This data fusion/orchestration is more important than simply exposing raw API responses.

---

# 8. UNDERSTAND THAT SOME DATA CANNOT BE FETCHED

Not everything visible in the UI will have a public API.

For example:

> "Exactly 37 hotel rooms are currently available in this region."

This may not be obtainable through a free API.

Do not fake this number and claim that it is real.

Instead determine whether we can estimate the underlying problem.

For example:

```text
Normal population = 5,000

Current estimated crowd = 20,000

Nearby hotels = 8

Estimated accommodation capacity = 1,200

Time = 10:30 PM

Public transport availability = LOW

        ↓

Accommodation Pressure
        ↓
VERY HIGH
```

This is far more defensible than returning a fake:

```text
Available rooms: 37
```

---

# 9. DERIVE INFORMATION WHEN DIRECT DATA DOES NOT EXIST

When a direct data source is unavailable, determine whether the information can be derived from other signals.

Possible inputs could include:

* Population
* Current crowd
* POI density
* Number of hospitals
* Number of hotels
* Number of police stations
* Number of transport hubs
* Road capacity
* Traffic conditions
* Weather
* Event attendance
* Time of day
* Day of week
* Public transportation
* Emergency incidents
* Historical patterns
* Distance
* Infrastructure capacity
* Geographic area

For example:

```text
Crowd = VERY HIGH
Traffic = SEVERE
Metro availability = LOW
Time = 23:30
Hotels nearby = LOW

          ↓

RESOURCE PRESSURE MODEL

          ↓

Transport Pressure = CRITICAL
Accommodation Pressure = HIGH
Crowd Dispersal Difficulty = HIGH
```

Use the actual domain requirements from the problem statement rather than blindly implementing these examples.

---

# 10. BUILD A PROPER DATA INGESTION ARCHITECTURE

Do not tightly couple external APIs directly to business logic.

Build adapters/connectors.

For example:

```text
             DataSource
                 |
     +-----------+-----------+
     |           |           |
 Weather      Traffic      Events
 Source       Source       Source
     |           |           |
     +-----------+-----------+
                 |
                 v
          NORMALIZATION
                 |
                 v
          UNIFIED SCHEMA
```

Each external source should have an adapter.

Example concept:

```text
sources/
    weather/
    traffic/
    transport/
    events/
    population/
    infrastructure/
    crowd/
    emergency/
    maps/
    simulation/
```

Use the correct structure based on the existing repository architecture.

Do not unnecessarily restructure the entire repository if a good architecture already exists.

---

# 11. MAKE REAL-TIME INGESTION ACTUALLY REAL-TIME

Where supported, use:

* WebSockets
* SSE
* Streaming feeds
* Webhooks
* GTFS-Realtime
* Polling
* Scheduled background jobs
* Incremental refresh

Choose the correct mechanism for each source.

For example:

```text
Weather
   ↓
Poll every 5-10 minutes

Traffic
   ↓
Poll every 1-5 minutes

Emergency feed
   ↓
Streaming / frequent polling

Population baseline
   ↓
Load once / cache

POIs
   ↓
Cache for long periods
```

Do not repeatedly request static information.

---

# 12. CACHE EXTERNAL DATA

External APIs should not be called every time the frontend requests an endpoint.

Prefer:

```text
External API
     |
     v
INGESTION WORKER
     |
     v
CACHE / DATABASE
     |
     v
ORCHESTRATION ENGINE
     |
     v
API
```

This prevents:

* Rate-limit problems.
* Slow frontend responses.
* API failures affecting every request.
* Duplicate external calls.

Store timestamps for all incoming information.

---

# 13. TRACK DATA FRESHNESS

For real-time systems, freshness matters.

Important records should contain something similar to:

```json
{
  "value": 82,
  "source": "provider_name",
  "source_type": "realtime",
  "observed_at": "...",
  "ingested_at": "...",
  "expires_at": "...",
  "confidence": 0.95
}
```

The exact schema is your decision.

The system should know when data has become stale.

---

# 14. GRACEFUL FALLBACKS

External APIs will fail.

Design for that.

Example:

```text
REALTIME SOURCE
      |
      v
AVAILABLE?
   /      \
 YES       NO
 |          |
 v          v
USE IT    CACHE AVAILABLE?
             |
          +--+--+
          |     |
         YES    NO
          |     |
          v     v
       CACHE  DERIVE/
              ESTIMATE
                 |
                 v
             SIMULATE
             if needed
```

The backend should continue working even when one provider is temporarily unavailable.

---

# 15. BUILD THE ORCHESTRATION ENGINE PROPERLY

This is the heart of the project.

Do not build a glorified API aggregator.

The orchestration engine should take normalized information from multiple sources and build an understanding of the current operational situation.

Example:

```text
             CURRENT STATE
                   |
      +------------+------------+
      |            |            |
     Crowd       Traffic      Weather
      |            |            |
      +------------+------------+
                   |
             ORCHESTRATOR
                   |
       +-----------+-----------+
       |           |           |
     Rules      Models     Simulation
       |           |           |
       +-----------+-----------+
                   |
                   v
             SYSTEM STATE
                   |
       +-----------+-----------+
       |           |           |
     Risks       Alerts     Forecasts
       |           |           |
       +-----------+-----------+
                   |
                   v
            RECOMMENDATIONS
```

The engine should be capable of:

* Combining signals.
* Calculating operational state.
* Detecting abnormal conditions.
* Detecting threshold violations.
* Calculating risk.
* Calculating resource pressure.
* Generating alerts.
* Triggering simulations.
* Producing forecasts.
* Generating recommendations.
* Updating state when new data arrives.

---

# 16. BUILD A REAL SIMULATION ENGINE

The simulation engine is another major priority.

Do not simply return random JSON.

The simulation should allow us to change variables and see realistic downstream consequences.

Example:

```text
Current Crowd
    8,000
      |
      v
SIMULATE:
Crowd → 20,000
      |
      v
Traffic increases
      |
      v
Transport capacity exceeded
      |
      v
Crowd dispersal slows
      |
      v
Accommodation pressure increases
      |
      v
Emergency response time increases
      |
      v
Overall risk changes
```

The relationships should come from understandable formulas/rules/models.

During the demo, changing an input should visibly affect multiple downstream metrics.

---

# 17. MAKE THE SIMULATION DETERMINISTIC WHERE POSSIBLE

Avoid completely random results.

The same inputs should generally produce the same outputs.

Prefer:

```text
input
   ↓
formula/rules/model
   ↓
output
```

over:

```text
input
   ↓
random()
   ↓
output
```

Randomness may be used where realistic, but it should be seeded or constrained.

---

# 18. MOCK RAW DATA, NOT FINAL RESULTS

Mocking is acceptable.

But mock the source.

GOOD:

```text
Mock Crowd Sensor
       ↓
Ingestion
       ↓
Normalization
       ↓
Orchestration
       ↓
Risk Engine
       ↓
Simulation
       ↓
API
```

BAD:

```text
GET /dashboard

return {
    risk: "HIGH",
    crowd: 20000,
    traffic: "SEVERE"
}
```

We need to demonstrate that the actual engine works.

---

# 19. USE AI ONLY WHERE IT ACTUALLY HELPS

Do not add AI simply because this is a hackathon.

Use this priority:

```text
REAL DATA
     ↓
MATHEMATICAL DERIVATION
     ↓
RULE ENGINE
     ↓
STATISTICAL MODEL
     ↓
ML MODEL
     ↓
LLM / AI
     ↓
SIMULATION
```

Use AI when it provides genuine value.

Potential AI usage could include:

* Forecasting.
* Pattern detection.
* Anomaly detection.
* Recommendation generation.
* Natural-language explanation.
* Scenario summarization.
* Estimating missing information.

But do not send every calculation through an LLM.

---

# 20. KEEP DERIVED AND PREDICTED DATA TRANSPARENT

Every important value should indicate its origin.

For example:

```json
{
  "metric": "accommodation_pressure",
  "value": "VERY_HIGH",
  "source_type": "derived",
  "confidence": 0.84,
  "inputs": [
    "crowd_estimate",
    "hotel_density",
    "time_of_day"
  ],
  "reason": "Current estimated crowd significantly exceeds nearby accommodation capacity.",
  "updated_at": "..."
}
```

Possible source types:

```text
realtime
near_realtime
static
derived
predicted
simulated
```

Never make simulated or predicted information look like confirmed real-world information.

---

# 21. UNDERSTAND THE UI DATA REQUIREMENTS

Inspect every screenshot.

For every screen determine:

```text
SCREEN
   |
   v
COMPONENT
   |
   v
DATA REQUIRED
   |
   v
API ENDPOINT
   |
   v
SERVICE
   |
   v
ORCHESTRATION OUTPUT
   |
   v
DATA SOURCES
```

For example:

```text
Dashboard
   |
   +--> Crowd Status
   |
   +--> Risk Level
   |
   +--> Traffic
   |
   +--> Weather
   |
   +--> Resource Pressure
   |
   +--> Alerts
   |
   +--> Recommendations
```

Each value should ultimately trace back to real, derived, predicted, or simulated inputs.

---

# 22. DO NOT CONNECT THE FRONTEND

The frontend already exists.

Do not spend time integrating it.

Do not redesign it.

Do not modify its components unless absolutely necessary for understanding the expected API contract.

Build the backend APIs so that the frontend team can connect them later.

---

# 23. BUILD APIs BASED ON THE EXISTING UI

Design backend contracts according to what the UI actually requires.

Do not create dozens of unnecessary endpoints.

Create meaningful APIs for things such as:

* Current operational state.
* Live metrics.
* Map information.
* Alerts.
* Risks.
* Resource pressure.
* Predictions.
* Recommendations.
* Simulation.
* Data-source status.
* Data freshness.
* Historical state where useful.

These are examples.

Derive the actual endpoints from the provided UI and problem statement.

---

# 24. PROVIDE SOURCE HEALTH INFORMATION

Since this system depends on external information, expose source status.

For example:

```json
{
  "sources": [
    {
      "name": "weather",
      "status": "healthy",
      "type": "realtime",
      "last_update": "...",
      "latency_ms": 132
    },
    {
      "name": "traffic",
      "status": "degraded",
      "type": "near_realtime",
      "last_update": "..."
    }
  ]
}
```

This will also make the hackathon demo much stronger because we can show judges which information is actually live.

---

# 25. REAL-TIME VS SIMULATED DATA SHOULD BE VISIBLE

The backend should make it easy for the frontend to eventually show something like:

```text
Weather               LIVE
Traffic               LIVE
Public Transport      LIVE
Population            DATASET
Crowd                  ESTIMATED
Hotel Pressure         DERIVED
Scenario Forecast      SIMULATION
```

This makes the system credible and explainable.

---

# 26. OPTIMIZE FOR A 24-HOUR HACKATHON

Do not over-engineer.

Do not build:

* Enterprise microservices.
* Kubernetes infrastructure.
* Complex distributed systems.
* Unnecessary event buses.
* Large custom ML models.
* Complicated infrastructure that consumes hours without improving the demo.

Prefer:

```text
Simple
+
Reliable
+
Explainable
+
Real-time
+
Demoable
```

over:

```text
Technically impressive
+
Impossible to finish
```

---

# 27. USE EXISTING OPEN-SOURCE PROJECTS

Do not reinvent solved problems.

Search GitHub and the web for existing projects that can help with:

* Data ingestion.
* Geospatial processing.
* Traffic information.
* Weather.
* Transport.
* Maps.
* Event processing.
* Simulation.
* Forecasting.
* Emergency management.
* Crowd analysis.
* Data normalization.

If an existing open-source project saves hours and has an acceptable license, use it.

But understand the code/project before integrating it.

Do not blindly copy large repositories.

---

# 28. PRIORITY ORDER FOR IMPLEMENTATION

Since we have only 24 hours:

## P0 — MUST WORK

* Understand problem statement.
* Understand UI.
* Determine required data.
* Research available real-time sources.
* Build ingestion architecture.
* Integrate the most important real-time sources.
* Build normalization.
* Build orchestration engine.
* Build simulation engine.
* Build backend APIs.

## P1 — STRONGLY DESIRED

* Additional real-time sources.
* Derived metrics.
* Prediction models.
* Caching.
* Data freshness.
* Source health.
* Graceful fallbacks.
* Demo scenarios.

## P2 — IF TIME REMAINS

* Advanced ML.
* More sophisticated forecasting.
* Additional integrations.
* Historical analytics.
* Performance optimization.
* Production-level infrastructure.

---

# 29. RESEARCH BEFORE IMPLEMENTING

Before coding, I want you to first produce a concise but thorough technical analysis containing:

### A. System Understanding

Explain what the orchestration system actually needs to accomplish.

### B. UI → Data Mapping

Identify what information every important UI component requires.

### C. Data Requirements

List the raw information needed by the system.

### D. Real-Time Data Research

Find the maximum useful real-time and near-real-time data sources that can be integrated for free.

For every source include:

```text
Provider
Data provided
Real-time / near-real-time / static
Update frequency
API/feed
Authentication
Free-tier limitations
Geographic coverage
Integration difficulty
Why we need it
```

### E. Missing Data

Identify information that cannot realistically be obtained.

### F. Derived Data

Explain which missing information can be calculated from other available signals.

### G. Prediction

Explain where models/AI could reasonably estimate unavailable information.

### H. Simulation

Identify which information should remain simulated for the MVP.

### I. Architecture

Design the complete backend architecture.

### J. Orchestration Logic

Explain how multiple sources become one operational state.

### K. Simulation Logic

Explain how changing variables affects the system.

### L. API Contracts

Determine what endpoints the existing frontend will eventually consume.

### M. 24-Hour Implementation Plan

Separate:

```text
MUST BUILD
SHOULD BUILD
BUILD IF TIME REMAINS
```

After this analysis, **continue directly into implementation.**

Do not stop and wait for approval unless there is a genuinely blocking ambiguity.

---

# 30. FINAL EXPECTED ARCHITECTURE

The final MVP should approximately behave like this:

```text
              REAL-TIME SOURCES
                     |
      +--------------+--------------+
      |              |              |
   Weather        Traffic       Transport
      |              |              |
      +--------------+--------------+
                     |
              Other Live Feeds
                     |
                     v
              DATA INGESTION
                     |
                     v
              NORMALIZATION
                     |
                     v
           CACHE / DATA STORE
                     |
                     v
              UNIFIED STATE
                     |
                     v
        +-------------------------+
        |  ORCHESTRATION ENGINE   |
        +------------+------------+
                     |
         +-----------+-----------+
         |           |           |
         v           v           v
       RULES     DERIVATION   AI/MODELS
         |           |           |
         +-----------+-----------+
                     |
                     v
        +-------------------------+
        |    SIMULATION ENGINE    |
        +------------+------------+
                     |
                     v
             OPERATIONAL STATE
                     |
       +-------------+-------------+
       |             |             |
       v             v             v
     RISKS         ALERTS       FORECASTS
       |             |             |
       +-------------+-------------+
                     |
                     v
              RECOMMENDATIONS
                     |
                     v
                BACKEND API
                     |
                     v
             EXISTING FRONTEND
              (connect later)
```

---

# 31. SUCCESS CRITERIA

At the end of the implementation I should be able to demonstrate:

### 1. REAL DATA ENTERING THE SYSTEM

At least the maximum practical number of important data sources should provide real-time or near-real-time information.

### 2. DATA BEING NORMALIZED

Different providers should become consistent internal models.

### 3. ORCHESTRATION ACTUALLY HAPPENING

Multiple signals should affect system state.

### 4. DERIVED INFORMATION

The backend should generate useful information that does not directly exist in APIs.

### 5. SIMULATION

We should be able to change scenario variables and observe meaningful downstream changes.

### 6. ALERTS

Conditions should automatically generate relevant alerts.

### 7. RECOMMENDATIONS

The system should produce useful operational recommendations.

### 8. FALLBACK

If one real-time source fails, the entire backend should not collapse.

### 9. TRANSPARENCY

We should always know whether information is:

```text
LIVE
NEAR-REAL-TIME
STATIC
DERIVED
PREDICTED
SIMULATED
```

### 10. API READY

The existing frontend should have clear backend contracts that can be connected later.

---

# 32. IMPORTANT ENGINEERING RULE

The most important principle for this project is:

> **Fetch reality whenever reality is available. Derive what can be derived. Predict only what reasonably can be predicted. Simulate only what cannot realistically be obtained.**

Do not mock something simply because mocking is easier.

At the same time, do not waste half the hackathon trying to obtain impossible proprietary data.

Find the best practical balance.

---

# 33. IMPORTANT REAL-TIME DATA RULE

Treat real-time data integration as a **core feature of the project**, not optional polish.

Actively search for additional useful live feeds even after the minimum backend starts working.

Whenever you are about to mock an important metric, first ask:

```text
Can I get this directly from a free live source?

        NO
        ↓

Can I get a proxy signal from another live source?

        NO
        ↓

Can I derive it from multiple live/static signals?

        NO
        ↓

Can I reasonably predict it?

        NO
        ↓

SIMULATE IT
```

The final system should therefore use the **maximum practical amount of genuine real-world data** while still remaining achievable within the 24-hour hackathon.

---

# 34. DO NOT BUILD A FAKE DASHBOARD BACKEND

This is important.

I do NOT want:

```text
Frontend
   ↓
API
   ↓
Hardcoded JSON
```

I want:

```text
REAL DATA --------\
                   \
STATIC DATA --------\
                     \
SIMULATED FEEDS ------> INGESTION
                       |
                       v
                  NORMALIZATION
                       |
                       v
                  ORCHESTRATION
                       |
              +--------+--------+
              |                 |
              v                 v
          DERIVATION        SIMULATION
              |                 |
              +--------+--------+
                       |
                       v
                SYSTEM STATE
                       |
                       v
                     API
                       |
                       v
                   FRONTEND
```

Even if only part of the information is live, the **pipeline itself must be real**.

---

# 35. FINAL DELIVERABLES

After implementation, provide:

1. Complete backend implementation.
2. Architecture explanation.
3. List of integrated real-time APIs/data sources.
4. List of near-real-time sources.
5. List of static datasets.
6. List of derived metrics and their formulas/logic.
7. List of predicted metrics and their methodology.
8. List of simulated metrics and why they had to be simulated.
9. API documentation.
10. Environment variables required.
11. Exact commands to run the backend.
12. Exact commands to run tests.
13. Example API requests.
14. Example simulation scenario.
15. Source-health status.
16. Known limitations.
17. What should be implemented next if more development time becomes available.

Also clearly summarize:

```text
REAL-TIME COVERAGE
------------------
Integrated: X sources

REALTIME:
- ...

NEAR-REALTIME:
- ...

STATIC:
- ...

DERIVED:
- ...

PREDICTED:
- ...

SIMULATED:
- ...
```

This is important because during the hackathon presentation we need to clearly explain what part of the system is using actual live information and what part is being estimated or simulated.

---

# FINAL INSTRUCTION

Do not immediately start producing random backend files.

First understand the **problem statement + UI + required data + orchestration flow**.

Then research the available data ecosystem thoroughly.

Then design the architecture.

Then implement.

Use the web extensively.

Search documentation.

Search GitHub.

Search government/open-data portals.

Search free APIs.

Test promising sources instead of assuming they work.

Prefer genuine real-time information wherever practically possible.

Use free/open-source resources only unless something already available in the project provides otherwise.

Do not modify or connect the frontend.

Do not fake unavailable information and call it real.

Do not over-engineer beyond what can realistically be completed for a 24-hour hackathon.

The final objective is a **strong, working MVP backend where real-world data flows through a genuine orchestration and simulation engine and produces useful operational intelligence that the existing frontend can later display.**

---

# PROBLEM STATEMENT

[PASTE THE COMPLETE PROBLEM STATEMENT HERE]

---

# EXISTING UI

Use **all screenshots/images/files provided with this prompt** as the current UI reference.

Inspect them carefully to determine exactly what information the frontend expects.
