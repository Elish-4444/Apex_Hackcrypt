import hashlib
import random
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

from app.schemas.ingestion import ConnectorResult

class SyntheticCrowdConnector:
    """
    Deterministic Synthetic Telemetry Generator for Vantage crowd simulations.
    Guarantees reproducible crowd dynamics (population, density, flow rate, velocity)
    strictly marked with provenance_kind = 'synthetic'.
    """

    def __init__(self, seed: int = 42, scenario: str = "REF-A Simhastha pilgrimage surge"):
        self.seed = seed
        self.scenario = scenario

    def _derive_rng(self, zone_id: str, step: int) -> random.Random:
        seed_str = f"{self.seed}:{self.scenario}:{zone_id}:{step}"
        int_seed = int(hashlib.md5(seed_str.encode("utf-8")).hexdigest()[:8], 16)
        return random.Random(int_seed)

    async def fetch_records(
        self,
        zone_id: str = "zone-ramkund",
        step: int = 0,
        count: int = 1,
        timestamp: Optional[str] = None
    ) -> ConnectorResult[Dict[str, Any]]:
        records = []
        base_ts = timestamp or datetime.now(timezone.utc).isoformat()
        rng = self._derive_rng(zone_id, step)

        # Baseline profiles by zone type
        zone_baselines = {
            "zone-ramkund": {"cap": 12000, "base_pop": 8500, "base_density": 4.2},
            "zone-tapovan": {"cap": 25000, "base_pop": 16200, "base_density": 2.8},
            "zone-panchavati": {"cap": 15000, "base_pop": 10500, "base_density": 3.4},
            "zone-ghat-route-1": {"cap": 8000, "base_pop": 5800, "base_density": 3.8},
        }

        profile = zone_baselines.get(zone_id, {"cap": 10000, "base_pop": 6000, "base_density": 2.5})

        for i in range(count):
            jitter = rng.uniform(-0.05, 0.08)
            est_pop = max(100, int(profile["base_pop"] * (1.0 + jitter)))
            density = round(max(0.1, profile["base_density"] * (1.0 + jitter)), 2)
            flow_rate = round(rng.uniform(110.0, 180.0), 1)
            velocity = round(rng.uniform(0.55, 1.15), 2)
            confidence = round(rng.uniform(0.92, 0.99), 3)

            rec = {
                "externalId": f"syn-{zone_id}-{step}-{i}",
                "zoneId": zone_id,
                "provenance": "synthetic",
                "scenario": self.scenario,
                "seed": self.seed,
                "step": step,
                "estimatedCrowd": est_pop,
                "density": density,
                "flowRate": flow_rate,
                "velocity": velocity,
                "confidence": confidence,
                "observedAt": base_ts,
            }
            records.append(rec)

        return ConnectorResult(
            status="fresh",
            provenance="synthetic",
            records=records,
            observedAt=datetime.fromisoformat(base_ts.replace("Z", "+00:00")),
            fetchedAt=datetime.now(timezone.utc),
            lastSuccessAt=datetime.now(timezone.utc),
        )
