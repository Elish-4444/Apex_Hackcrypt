from datetime import datetime, timezone
from typing import Any

from app.schemas.ingestion import ConnectorResult


class GateCounterConnector:
    """Deterministic simulated turnstile feed for repeatable demonstrations."""

    GATES = (
        ("gate-ramkund-3", "Ramkund Steps 3", "zone-ramkund", 92, 43),
        ("gate-ramkund-4", "Ramkund Steps 4", "zone-ramkund", 78, 51),
        ("gate-station-fob", "Station Concourse FOB", "zone-nashik-road", 66, 58),
    )

    def build_records(
        self, *, step: int = 0, observed_at: datetime | None = None
    ) -> tuple[datetime, list[dict[str, Any]]]:
        if step < 0 or step > 10_000:
            raise ValueError("step must be between 0 and 10000")
        timestamp = observed_at or datetime.now(timezone.utc)
        records: list[dict[str, Any]] = []
        for index, (gate_id, name, zone_id, base_entries, base_exits) in enumerate(self.GATES):
            entries = max(0, base_entries + step * (index + 2))
            exits = max(0, base_exits + (step * (index + 1)) // 2)
            net = entries - exits
            state = "blocked" if net >= 100 else "throttled" if net >= 55 else "working"
            records.append(
                {
                    "gateId": gate_id,
                    "gateName": name,
                    "zoneId": zone_id,
                    "entriesPerMin": float(entries),
                    "exitsPerMin": float(exits),
                    "netInflowPerMin": float(net),
                    "turnstileState": state,
                    "provenance": "vantage_gate_simulation",
                    "sourceType": "simulated",
                    "observedAt": timestamp.isoformat(),
                }
            )
        return timestamp, records

    async def fetch_records(
        self, *, step: int = 0, observed_at: datetime | None = None
    ) -> ConnectorResult[dict[str, Any]]:
        timestamp, records = self.build_records(step=step, observed_at=observed_at)
        return ConnectorResult(
            status="fresh",
            provenance="simulated",
            records=records,
            observedAt=timestamp,
            fetchedAt=timestamp,
            lastSuccessAt=timestamp,
        )
