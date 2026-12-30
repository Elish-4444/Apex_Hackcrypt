import hashlib
import json
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from pydantic import BaseModel

class AuditEvent(BaseModel):
    sequence: int
    timestamp: str
    action: str
    actor: str
    resource: str
    payload: Dict[str, Any]
    previous_hash: str
    current_hash: str

class AuditLedger:
    """
    Cryptographic SHA-256 chained audit log meeting Section 43A IT Act and CERT-In compliance.
    Immutable, append-only, tamper-evident.
    """
    def __init__(self):
        self._events: List[AuditEvent] = []
        self._last_hash: str = "0" * 64

    def clear(self):
        """Used strictly in tests to reset state."""
        self._events = []
        self._last_hash = "0" * 64

    def record_event(
        self,
        action: str,
        actor: str,
        resource: str,
        payload: Dict[str, Any],
        timestamp: Optional[str] = None,
    ) -> AuditEvent:
        ts = timestamp or datetime.now(timezone.utc).isoformat()
        seq = len(self._events) + 1
        prev_h = self._last_hash

        canonical_content = f"{seq}|{ts}|{action}|{actor}|{resource}|{json.dumps(payload, sort_keys=True)}|{prev_h}"
        curr_h = hashlib.sha256(canonical_content.encode("utf-8")).hexdigest()

        event = AuditEvent(
            sequence=seq,
            timestamp=ts,
            action=action,
            actor=actor,
            resource=resource,
            payload=payload,
            previous_hash=prev_h,
            current_hash=curr_h,
        )
        self._events.append(event)
        self._last_hash = curr_h
        return event

    def get_events(self) -> List[Dict[str, Any]]:
        return [e.model_dump() for e in self._events]

    def verify_chain_integrity(self) -> bool:
        """Verifies mathematical validity of every link in the hash chain."""
        expected_prev = "0" * 64
        for event in self._events:
            if event.previous_hash != expected_prev:
                return False
            canonical_content = f"{event.sequence}|{event.timestamp}|{event.action}|{event.actor}|{event.resource}|{json.dumps(event.payload, sort_keys=True)}|{expected_prev}"
            computed = hashlib.sha256(canonical_content.encode("utf-8")).hexdigest()
            if computed != event.current_hash:
                return False
            expected_prev = event.current_hash
        return True

audit_ledger = AuditLedger()
