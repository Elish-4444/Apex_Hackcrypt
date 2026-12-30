import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routes.auth_routes import router as auth_router
from app.routes.operations_routes import router as operations_router
from app.routes.alerts_routes import router as alerts_router
from app.routes.incidents_routes import router as incidents_router
from app.routes.resources_routes import router as resources_router
from app.routes.premises_routes import router as premises_router
from app.routes.history_routes import router as history_router
from app.routes.reports_routes import router as reports_router
from app.routes.settings_routes import router as settings_router
from app.routes.planning_routes import router as planning_router
from app.routes.ingestion_routes import router as ingestion_router
from app.routes.simulation_routes import router as simulation_router
from app.routes.sms_routes import router as sms_router
from app.routes.knowledge_graph_routes import router as knowledge_graph_router
from app.routes.traffic_routes import router as traffic_router
from app.services.ingestion.service import ingestion_service

app = FastAPI(
    title="VANTAGE — Apex HackCrypt PS-03 API",
    description="Autonomous Urban Traffic Intelligence & Emergency Corridor Engine (Team Apex · PS-03)",
    version="2.0.0"
)

# Enable CORS for frontend clients (development + local)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=settings.CORS_ALLOW_CREDENTIALS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount API v1 Routers
api_v1_prefix = "/api/v1"
app.include_router(auth_router, prefix=api_v1_prefix)
app.include_router(operations_router, prefix=api_v1_prefix)
app.include_router(alerts_router, prefix=api_v1_prefix)
app.include_router(incidents_router, prefix=api_v1_prefix)
app.include_router(resources_router, prefix=api_v1_prefix)
app.include_router(premises_router, prefix=api_v1_prefix)
app.include_router(history_router, prefix=api_v1_prefix)
app.include_router(reports_router, prefix=api_v1_prefix)
app.include_router(settings_router, prefix=api_v1_prefix)
app.include_router(planning_router, prefix=api_v1_prefix)
app.include_router(ingestion_router, prefix=api_v1_prefix)
app.include_router(simulation_router, prefix=api_v1_prefix)
app.include_router(sms_router, prefix=api_v1_prefix)
app.include_router(knowledge_graph_router, prefix=api_v1_prefix)
app.include_router(traffic_router, prefix=api_v1_prefix)

# Mount Planning WebSocket also directly on app for root /ws/v1/planning/{session_id}
app.include_router(planning_router)

@app.get("/")
def root():
    return {
        "service": "VANTAGE — Autonomous Urban Traffic Intelligence API",
        "team": "Apex HackCrypt (PS-03)",
        "status": "OPERATIONAL",
        "simulationMode": True,
        "version": "2.0.0",
        "docsUrl": "/docs"
    }

@app.get("/health")
def health_check():
    source_health = ingestion_service.get_source_health()
    fresh_sources = sorted(
        source_type
        for source_type, health in source_health.items()
        if health.get("classification") in {"realtime", "near_realtime"}
        and health.get("status") == "fresh"
    )
    return {
        "status": "ok",
        "system": "vantage-backend",
        "telemetryLive": bool(fresh_sources),
        "freshSources": fresh_sources,
    }

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.VANTAGE_ENVIRONMENT == "development",
    )
