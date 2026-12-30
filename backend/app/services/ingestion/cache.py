from dataclasses import dataclass
from datetime import datetime, timezone
from threading import RLock
from typing import Any

from app.schemas.ingestion import ConnectorResult


@dataclass(frozen=True, slots=True)
class _CacheEntry:
    result: ConnectorResult[Any]
    fresh_for_seconds: int
    stale_for_seconds: int


class ConnectorCache:
    """Thread-safe in-process cache for the small single-instance MVP."""

    def __init__(self) -> None:
        self._entries: dict[str, _CacheEntry] = {}
        self._lock = RLock()

    def set(
        self,
        source_type: str,
        result: ConnectorResult[Any],
        *,
        fresh_for_seconds: int,
        stale_for_seconds: int,
    ) -> None:
        if result.status != "fresh" or not result.records:
            return
        if fresh_for_seconds < 0 or stale_for_seconds < fresh_for_seconds:
            raise ValueError("Cache stale window must be greater than or equal to its fresh window")
        with self._lock:
            self._entries[source_type] = _CacheEntry(
                result=result.model_copy(deep=True),
                fresh_for_seconds=fresh_for_seconds,
                stale_for_seconds=stale_for_seconds,
            )

    def get(
        self, source_type: str, *, now: datetime | None = None
    ) -> ConnectorResult[Any] | None:
        reference_time = now or datetime.now(timezone.utc)
        with self._lock:
            entry = self._entries.get(source_type)
            if entry is None:
                return None
            age_seconds = max(0.0, (reference_time - entry.result.fetchedAt).total_seconds())
            if age_seconds > entry.stale_for_seconds:
                self._entries.pop(source_type, None)
                return None
            status = "fresh" if age_seconds <= entry.fresh_for_seconds else "stale"
            return entry.result.model_copy(update={"status": status}, deep=True)

    def clear(self) -> None:
        with self._lock:
            self._entries.clear()
