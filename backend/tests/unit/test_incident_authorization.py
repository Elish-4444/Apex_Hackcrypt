import pytest
from concurrent.futures import ThreadPoolExecutor

from app.repositories.operations import InMemoryOperationsRepository
from app.services.authorization import AuthorizationVerifier
from app.services.incidents.service import IncidentDirectiveService
from app.services.operational_state import OperationalStateStore


class AuditRecorder:
    def __init__(self) -> None:
        self.events: list[dict] = []

    def record_event(self, **event):
        self.events.append(event)
        return event


def build_service() -> tuple[IncidentDirectiveService, AuthorizationVerifier, AuditRecorder]:
    repository = InMemoryOperationsRepository(
        incidents=[
            {
                "id": "INC-1",
                "title": "Surge",
                "status": "active",
                "directives": [
                    {
                        "id": "DIR-1",
                        "agency": "police",
                        "action": "Open verified route",
                        "status": "pending_authorization",
                        "milestoneChecked": False,
                    },
                    {
                        "id": "DIR-2",
                        "agency": "traffic",
                        "action": "Protect corridor",
                        "status": "pending_authorization",
                        "milestoneChecked": False,
                    },
                ],
            }
        ]
    )
    verifier = AuthorizationVerifier(
        secret="test-secret",
        badge_resolver=lambda badge: badge == "MH-IPS-8841",
    )
    audit = AuditRecorder()
    return (
        IncidentDirectiveService(
            repository, audit, verifier, OperationalStateStore(":memory:")
        ),
        verifier,
        audit,
    )


def test_dispatch_requires_valid_signature_and_is_idempotent() -> None:
    service, verifier, audit = build_service()
    signature = verifier.sign_dispatch("INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841")

    first = service.dispatch_directive(
        "INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature
    )
    second = service.dispatch_directive(
        "INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature
    )

    assert first == second
    assert first["status"] == "dispatched"
    assert first["operatorBadgeId"] == "MH-IPS-8841"
    assert first["idempotentOrderId"] == "ORDER-1"
    assert len(audit.events) == 1


def test_dispatch_rejects_invalid_signature_and_idempotency_reuse() -> None:
    service, verifier, _ = build_service()

    with pytest.raises(PermissionError):
        service.dispatch_directive(
            "INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", "wrong"
        )

    signature = verifier.sign_dispatch("INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841")
    service.dispatch_directive("INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature)
    other_signature = verifier.sign_dispatch("INC-1", "DIR-2", "ORDER-1", "MH-IPS-8841")
    with pytest.raises(RuntimeError, match="idempotency"):
        service.dispatch_directive(
            "INC-1", "DIR-2", "ORDER-1", "MH-IPS-8841", other_signature
        )


def test_legacy_status_update_cannot_dispatch() -> None:
    service, _, _ = build_service()

    with pytest.raises(PermissionError, match="dedicated authorization"):
        service.toggle_directive("INC-1", "DIR-1", status="dispatched")
    with pytest.raises(PermissionError, match="authorization"):
        service.toggle_directive("INC-1", "DIR-1", status="executing")


def test_close_incident_records_closure_and_is_idempotent() -> None:
    service, verifier, audit = build_service()
    signature = verifier.sign_closure(
        "INC-1", "crowd_cleared", "Crowd flow returned to normal", "MH-IPS-8841"
    )

    first = service.close_incident(
        "INC-1",
        "crowd_cleared",
        "Crowd flow returned to normal",
        "MH-IPS-8841",
        signature,
    )
    second = service.close_incident(
        "INC-1",
        "crowd_cleared",
        "Crowd flow returned to normal",
        "MH-IPS-8841",
        signature,
    )

    assert first == second
    assert first["status"] == "closed"
    assert first["closureReason"] == "crowd_cleared"
    assert first["closedAt"]
    assert len(audit.events) == 1


def test_idempotency_survives_service_recreation() -> None:
    first_service, verifier, _ = build_service()
    signature = verifier.sign_dispatch("INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841")
    first_service.dispatch_directive(
        "INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature
    )
    recreated = IncidentDirectiveService(
        first_service._data_store,
        AuditRecorder(),
        verifier,
        first_service._state_store,
    )

    same = recreated.dispatch_directive(
        "INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature
    )
    assert same["idempotentOrderId"] == "ORDER-1"
    other_signature = verifier.sign_dispatch(
        "INC-1", "DIR-1", "ORDER-2", "MH-IPS-8841"
    )
    with pytest.raises(RuntimeError, match="already dispatched"):
        recreated.dispatch_directive(
            "INC-1", "DIR-1", "ORDER-2", "MH-IPS-8841", other_signature
        )


def test_signed_envelopes_are_unambiguous_and_unicode_is_rejected() -> None:
    verifier = AuthorizationVerifier(secret="test-secret", badge_resolver=lambda badge: True)

    first = verifier.sign_dispatch("INC", "DIR|part", "order", "BADGE")
    second = verifier.sign_dispatch("INC", "DIR", "part|order", "BADGE")

    assert first != second
    with pytest.raises(PermissionError, match="signature"):
        verifier.verify_dispatch("INC", "DIR", "ORDER", "BADGE", "é" * 64)


def test_completed_retry_does_not_redispatch_and_closed_incident_blocks_dispatch() -> None:
    service, verifier, audit = build_service()
    signature = verifier.sign_dispatch("INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841")
    service.dispatch_directive("INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature)
    service.toggle_directive("INC-1", "DIR-1", status="completed")

    retried = service.dispatch_directive(
        "INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature
    )
    assert retried["status"] == "completed"
    assert len([event for event in audit.events if event["action"] == "DIRECTIVE_AUTHORIZED_AND_DISPATCHED"]) == 1

    close_signature = verifier.sign_closure(
        "INC-1", "crowd_cleared", "Closed safely", "MH-IPS-8841"
    )
    service.close_incident(
        "INC-1", "crowd_cleared", "Closed safely", "MH-IPS-8841", close_signature
    )
    second_signature = verifier.sign_dispatch(
        "INC-1", "DIR-2", "ORDER-2", "MH-IPS-8841"
    )
    with pytest.raises(RuntimeError, match="closed"):
        service.dispatch_directive(
            "INC-1", "DIR-2", "ORDER-2", "MH-IPS-8841", second_signature
        )


def test_dispatch_metadata_survives_state_store_recreation(tmp_path) -> None:
    service, verifier, _ = build_service()
    database_path = str(tmp_path / "operational.sqlite3")
    service._state_store = OperationalStateStore(database_path)
    signature = verifier.sign_dispatch("INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841")
    service.dispatch_directive("INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature)

    recreated = IncidentDirectiveService(
        service._data_store,
        AuditRecorder(),
        verifier,
        OperationalStateStore(database_path),
    )

    assert recreated.get_incident_by_id("INC-1")["directives"][0]["idempotentOrderId"] == "ORDER-1"
    assert recreated.dispatch_directive(
        "INC-1", "DIR-1", "ORDER-1", "MH-IPS-8841", signature
    )["idempotentOrderId"] == "ORDER-1"


def test_concurrent_order_reuse_allows_only_one_target() -> None:
    service, verifier, _ = build_service()
    signatures = {
        directive_id: verifier.sign_dispatch(
            "INC-1", directive_id, "ONE-ORDER", "MH-IPS-8841"
        )
        for directive_id in ("DIR-1", "DIR-2")
    }

    def dispatch(directive_id: str):
        try:
            return service.dispatch_directive(
                "INC-1", directive_id, "ONE-ORDER", "MH-IPS-8841", signatures[directive_id]
            )["id"]
        except RuntimeError:
            return "conflict"

    with ThreadPoolExecutor(max_workers=2) as executor:
        results = list(executor.map(dispatch, ("DIR-1", "DIR-2")))

    assert results.count("conflict") == 1
