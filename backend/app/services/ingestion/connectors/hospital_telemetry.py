from datetime import datetime, timezone
from typing import Any

from app.schemas.ingestion import ConnectorResult


class HospitalTelemetryConnector:
    """Deterministic simulated facility capacity feed for Apollo campus."""

    async def fetch_records(
        self, *, step: int = 0, observed_at: datetime | None = None
    ) -> ConnectorResult[dict[str, Any]]:
        if step < 0 or step > 10_000:
            raise ValueError("step must be between 0 and 10000")
        timestamp = observed_at or datetime.now(timezone.utc)
        capacity = 72
        occupied = min(capacity, 44 + step * 2)
        occupancy = occupied / capacity
        corridor = "blocked" if occupancy >= 0.97 else "at_risk" if occupancy >= 0.85 else "open"
        record = {
            "hospitalId": "hospital-apollo-nashik",
            "hospitalName": "Apollo Super Specialty Campus",
            "emergencyCapacityBeds": capacity,
            "occupiedEmergencyBeds": occupied,
            "availableAmbulances": max(0, 8 - step // 2),
            "corridorAccessStatus": corridor,
            "triageWaitMinutes": 8 + step * 3,
            "provenance": "vantage_hospital_simulation",
            "sourceType": "simulated",
            "observedAt": timestamp.isoformat(),
        }
        return ConnectorResult(
            status="fresh",
            provenance="simulated",
            records=[record],
            observedAt=timestamp,
            fetchedAt=timestamp,
            lastSuccessAt=timestamp,
        )
