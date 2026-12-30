import json
import sqlite3
from pathlib import Path
from threading import RLock
from typing import Any

from app.config import settings


class OperationalStateStore:
    """Small durable state store for authorization and premises revisions."""

    def __init__(self, path: str = settings.OPERATIONAL_STATE_DB_PATH) -> None:
        if path != ":memory:":
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self._connection = sqlite3.connect(path, check_same_thread=False)
        self._connection.row_factory = sqlite3.Row
        self._lock = RLock()
        self._connection.executescript(
            """
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS directive_dispatches (
                order_id TEXT PRIMARY KEY,
                incident_id TEXT NOT NULL,
                directive_id TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                UNIQUE (incident_id, directive_id)
            );
            CREATE TABLE IF NOT EXISTS incident_closures (
                incident_id TEXT PRIMARY KEY,
                payload_json TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS premises_drafts (
                draft_id TEXT PRIMARY KEY,
                site_id TEXT NOT NULL,
                revision INTEGER NOT NULL,
                payload_json TEXT NOT NULL,
                publication_json TEXT,
                UNIQUE (site_id, revision)
            );
            """
        )
        self._connection.commit()

    @staticmethod
    def _decode(row: sqlite3.Row | None, field: str) -> dict[str, Any] | None:
        return json.loads(row[field]) if row and row[field] else None

    def reserve_dispatch(self, payload: dict[str, Any]) -> tuple[dict[str, Any], bool]:
        with self._lock:
            self._connection.execute("BEGIN IMMEDIATE")
            try:
                by_order = self._connection.execute(
                    "SELECT payload_json FROM directive_dispatches WHERE order_id = ?",
                    (payload["idempotentOrderId"],),
                ).fetchone()
                if by_order:
                    existing = self._decode(by_order, "payload_json") or {}
                    if (
                        existing.get("incidentId"), existing.get("directiveId")
                    ) != (payload["incidentId"], payload["directiveId"]):
                        raise RuntimeError("Order idempotency key is already used for another directive")
                    self._connection.commit()
                    return existing, False
                by_directive = self._connection.execute(
                    "SELECT payload_json FROM directive_dispatches WHERE incident_id = ? AND directive_id = ?",
                    (payload["incidentId"], payload["directiveId"]),
                ).fetchone()
                if by_directive:
                    existing = self._decode(by_directive, "payload_json") or {}
                    raise RuntimeError(
                        f"Directive was already dispatched with order '{existing.get('idempotentOrderId')}'"
                    )
                self._connection.execute(
                    "INSERT INTO directive_dispatches(order_id, incident_id, directive_id, payload_json) VALUES (?, ?, ?, ?)",
                    (
                        payload["idempotentOrderId"], payload["incidentId"],
                        payload["directiveId"], json.dumps(payload, sort_keys=True),
                    ),
                )
                self._connection.commit()
                return dict(payload), True
            except Exception:
                self._connection.rollback()
                raise

    def delete_dispatch(self, order_id: str) -> None:
        with self._lock, self._connection:
            self._connection.execute(
                "DELETE FROM directive_dispatches WHERE order_id = ?", (order_id,)
            )

    def get_dispatch_for_directive(
        self, incident_id: str, directive_id: str
    ) -> dict[str, Any] | None:
        with self._lock:
            row = self._connection.execute(
                "SELECT payload_json FROM directive_dispatches WHERE incident_id = ? AND directive_id = ?",
                (incident_id, directive_id),
            ).fetchone()
            return self._decode(row, "payload_json")

    def save_closure(self, payload: dict[str, Any]) -> tuple[dict[str, Any], bool]:
        with self._lock:
            self._connection.execute("BEGIN IMMEDIATE")
            try:
                row = self._connection.execute(
                    "SELECT payload_json FROM incident_closures WHERE incident_id = ?",
                    (payload["incidentId"],),
                ).fetchone()
                if row:
                    existing = self._decode(row, "payload_json") or {}
                    comparable = ("closureReason", "closureNote", "closedBy", "digitalSignature")
                    if any(existing.get(key) != payload.get(key) for key in comparable):
                        raise RuntimeError("Incident is already closed with different metadata")
                    self._connection.commit()
                    return existing, False
                self._connection.execute(
                    "INSERT INTO incident_closures(incident_id, payload_json) VALUES (?, ?)",
                    (payload["incidentId"], json.dumps(payload, sort_keys=True)),
                )
                self._connection.commit()
                return dict(payload), True
            except Exception:
                self._connection.rollback()
                raise

    def delete_closure(self, incident_id: str) -> None:
        with self._lock, self._connection:
            self._connection.execute(
                "DELETE FROM incident_closures WHERE incident_id = ?", (incident_id,)
            )

    def get_closure(self, incident_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._connection.execute(
                "SELECT payload_json FROM incident_closures WHERE incident_id = ?",
                (incident_id,),
            ).fetchone()
            return self._decode(row, "payload_json")

    def save_draft(self, draft: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            self._connection.execute("BEGIN IMMEDIATE")
            try:
                revision = self._connection.execute(
                    "SELECT COALESCE(MAX(revision), 0) + 1 FROM premises_drafts WHERE site_id = ?",
                    (draft["siteId"],),
                ).fetchone()[0]
                stored = {**draft, "revision": int(revision)}
                self._connection.execute(
                    "INSERT INTO premises_drafts(draft_id, site_id, revision, payload_json) VALUES (?, ?, ?, ?)",
                    (
                        stored["draftId"], stored["siteId"], stored["revision"],
                        json.dumps(stored, sort_keys=True),
                    ),
                )
                self._connection.commit()
                return stored
            except Exception:
                self._connection.rollback()
                raise

    def get_draft(self, draft_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._connection.execute(
                "SELECT payload_json, publication_json FROM premises_drafts WHERE draft_id = ?",
                (draft_id,),
            ).fetchone()
            if not row:
                return None
            return self._decode(row, "publication_json") or self._decode(row, "payload_json")

    def save_publication(self, draft_id: str, publication: dict[str, Any]) -> dict[str, Any]:
        with self._lock, self._connection:
            result = self._connection.execute(
                "UPDATE premises_drafts SET publication_json = ? WHERE draft_id = ?",
                (json.dumps(publication, sort_keys=True), draft_id),
            )
            if result.rowcount != 1:
                raise KeyError(f"Draft '{draft_id}' not found")
            return dict(publication)


operational_state_store = OperationalStateStore()
