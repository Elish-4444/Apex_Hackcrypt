import time
from collections import defaultdict
from collections.abc import Callable
from threading import Lock


class SmsRateLimiter:
    """Thread-safe per-recipient sliding-window limiter."""

    def __init__(
        self,
        max_per_window: int,
        window_seconds: int,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self._max_per_window = max_per_window
        self._window_seconds = window_seconds
        self._clock = clock
        self._sends: dict[str, list[float]] = defaultdict(list)
        self._lock = Lock()

    def is_allowed(self, phone_number: str) -> bool:
        with self._lock:
            self._prune(phone_number)
            return len(self._sends[phone_number]) < self._max_per_window

    def record_send(self, phone_number: str) -> None:
        with self._lock:
            self._prune(phone_number)
            self._sends[phone_number].append(self._clock())

    def _prune(self, phone_number: str) -> None:
        now = self._clock()
        self._sends[phone_number] = [
            sent_at
            for sent_at in self._sends[phone_number]
            if now - sent_at < self._window_seconds
        ]
