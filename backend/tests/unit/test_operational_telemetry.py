from datetime import datetime, timezone

import pytest

from app.services.ingestion.connectors.camera_telemetry import CameraFeedConnector
from app.services.ingestion.connectors.gate_counter import GateCounterConnector
from app.services.ingestion.connectors.hospital_telemetry import HospitalTelemetryConnector


OBSERVED_AT = datetime(2026, 9, 26, 10, 0, tzinfo=timezone.utc)


@pytest.mark.asyncio
async def test_gate_counter_is_deterministic_and_calculates_net_inflow() -> None:
    connector = GateCounterConnector()

    first = await connector.fetch_records(step=3, observed_at=OBSERVED_AT)
    second = await connector.fetch_records(step=3, observed_at=OBSERVED_AT)

    assert first == second
    assert first.provenance == "simulated"
    assert len(first.records) == 3
    assert all(
        record["netInflowPerMin"]
        == record["entriesPerMin"] - record["exitsPerMin"]
        for record in first.records
    )
    assert {record["turnstileState"] for record in first.records} <= {
        "working",
        "throttled",
        "blocked",
    }


@pytest.mark.asyncio
async def test_camera_and_hospital_connectors_expose_honest_simulated_records() -> None:
    cameras = await CameraFeedConnector().fetch_records(
        step=2, observed_at=OBSERVED_AT
    )
    hospitals = await HospitalTelemetryConnector().fetch_records(
        step=2, observed_at=OBSERVED_AT
    )

    assert cameras.provenance == "simulated"
    assert all(record["sourceType"] == "simulated" for record in cameras.records)
    assert all(record["lastFrameTimestamp"] for record in cameras.records if record["status"] == "working")
    assert all(record["lastFrameTimestamp"] is None for record in cameras.records if record["status"] == "camera_not_working")
    assert hospitals.records[0]["hospitalName"] == "Apollo Super Specialty Campus"
    assert hospitals.records[0]["emergencyCapacityBeds"] >= hospitals.records[0]["occupiedEmergencyBeds"]
    assert hospitals.records[0]["corridorAccessStatus"] in {"open", "at_risk", "blocked"}
