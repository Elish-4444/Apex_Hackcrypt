from datetime import datetime, timedelta, timezone
from typing import Any

from app.schemas.ingestion import ConnectorResult


class CameraFeedConnector:
    """Deterministic simulated camera health and frame-freshness feed."""

    CAMERAS = (
        ("cam-ramkund-ptz-1", "Ramkund Steps 3 & 4 PTZ", "zone-ramkund", 0.9),
        ("cam-station-fob-1", "Station Concourse FOB Camera", "zone-nashik-road", 1.3),
        ("cam-apollo-triage-1", "Apollo Triage Camera", "zone-triage-bay", 0.5),
    )

    async def fetch_records(
        self, *, step: int = 0, observed_at: datetime | None = None
    ) -> ConnectorResult[dict[str, Any]]:
        if step < 0 or step > 10_000:
            raise ValueError("step must be between 0 and 10000")
        timestamp = observed_at or datetime.now(timezone.utc)
        records: list[dict[str, Any]] = []
        for index, (camera_id, name, zone_id, base_speed) in enumerate(self.CAMERAS):
            is_working = not (step > 0 and (step + index) % 7 == 0)
            frame_time = timestamp - timedelta(seconds=(step + index) % 12)
            records.append(
                {
                    "cameraId": camera_id,
                    "cameraName": name,
                    "zoneId": zone_id,
                    "status": "working" if is_working else "camera_not_working",
                    "lastFrameTimestamp": frame_time.isoformat() if is_working else None,
                    "opticalFlowSpeedKmh": round(base_speed + step * 0.04, 2) if is_working else 0.0,
                    "provenance": "vantage_camera_simulation",
                    "sourceType": "simulated",
                    "observedAt": timestamp.isoformat(),
                }
            )
        return ConnectorResult(
            status="fresh",
            provenance="simulated",
            records=records,
            observedAt=timestamp,
            fetchedAt=timestamp,
            lastSuccessAt=timestamp,
        )
