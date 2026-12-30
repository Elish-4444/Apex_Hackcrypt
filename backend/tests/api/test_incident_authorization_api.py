from fastapi.testclient import TestClient

from app.core.audit import audit_ledger
from app.main import app
from app.repositories.operations import InMemoryOperationsRepository
from app.services.authorization import AuthorizationVerifier
from app.services.incidents.service import IncidentDirectiveService
from app.core.errors import PersistenceUnavailable
from app.services.operational_state import OperationalStateStore


client = TestClient(app)


def service() -> tuple[IncidentDirectiveService, AuthorizationVerifier]:
    repository = InMemoryOperationsRepository(
        incidents=[
            {
                "id": "INC-AUTH",
                "title": "Authorization test",
                "status": "active",
                "directives": [
                    {
                        "id": "DIR-AUTH",
                        "agency": "police",
                        "action": "Open checked gate",
                        "status": "pending_authorization",
                        "milestoneChecked": False,
                    }
                ],
            }
        ]
    )
    verifier = AuthorizationVerifier(
        secret="api-test-secret",
        badge_resolver=lambda badge: badge == "MH-IPS-8841",
    )
    return (
        IncidentDirectiveService(
            repository, audit_ledger, verifier, OperationalStateStore(":memory:")
        ),
        verifier,
    )


def test_dispatch_and_close_endpoints(monkeypatch) -> None:
    from app.routes import incidents_routes

    incident_service, verifier = service()
    monkeypatch.setattr(incidents_routes, "incident_service", incident_service)
    dispatch_signature = verifier.sign_dispatch(
        "INC-AUTH", "DIR-AUTH", "ORDER-AUTH", "MH-IPS-8841"
    )

    dispatch = client.post(
        "/api/v1/incidents/INC-AUTH/directives/DIR-AUTH/dispatch",
        json={
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": dispatch_signature,
            "idempotentOrderId": "ORDER-AUTH",
        },
    )
    assert dispatch.status_code == 200
    assert dispatch.json()["status"] == "dispatched"

    closure_note = "Crowd flow returned to normal"
    closure_signature = verifier.sign_closure(
        "INC-AUTH", "crowd_cleared", closure_note, "MH-IPS-8841"
    )
    close = client.post(
        "/api/v1/incidents/INC-AUTH/close",
        json={
            "closureReason": "crowd_cleared",
            "closureNote": closure_note,
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": closure_signature,
        },
    )
    assert close.status_code == 200
    assert close.json()["closedBy"] == "MH-IPS-8841"


def test_dispatch_endpoint_rejects_bad_signature(monkeypatch) -> None:
    from app.routes import incidents_routes

    incident_service, _ = service()
    monkeypatch.setattr(incidents_routes, "incident_service", incident_service)

    response = client.post(
        "/api/v1/incidents/INC-AUTH/directives/DIR-AUTH/dispatch",
        json={
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": "0" * 64,
            "idempotentOrderId": "ORDER-AUTH",
        },
    )

    assert response.status_code == 403


def test_dispatch_persistence_failure_returns_503(monkeypatch) -> None:
    from app.routes import incidents_routes

    class FailingRepository(InMemoryOperationsRepository):
        def dispatch_directive(self, incident_id, directive_id, authorization):
            raise PersistenceUnavailable("dispatch_directive", RuntimeError("db down"))

    verifier = AuthorizationVerifier(
        secret="api-test-secret", badge_resolver=lambda badge: True
    )
    repository = FailingRepository(
        incidents=[{
            "id": "INC-FAIL", "status": "active",
            "directives": [{"id": "DIR-FAIL", "status": "pending_authorization"}],
        }]
    )
    monkeypatch.setattr(
        incidents_routes,
        "incident_service",
        IncidentDirectiveService(
            repository, audit_ledger, verifier, OperationalStateStore(":memory:")
        ),
    )
    signature = verifier.sign_dispatch(
        "INC-FAIL", "DIR-FAIL", "ORDER-FAIL", "MH-IPS-8841"
    )

    response = client.post(
        "/api/v1/incidents/INC-FAIL/directives/DIR-FAIL/dispatch",
        json={
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": signature,
            "idempotentOrderId": "ORDER-FAIL",
        },
    )

    assert response.status_code == 503


def test_close_persistence_failure_returns_503(monkeypatch) -> None:
    from app.routes import incidents_routes

    class FailingRepository(InMemoryOperationsRepository):
        def close_incident(self, incident_id, closure):
            raise PersistenceUnavailable("close_incident", RuntimeError("db down"))

    verifier = AuthorizationVerifier(
        secret="api-test-secret", badge_resolver=lambda badge: True
    )
    repository = FailingRepository(
        incidents=[{"id": "INC-CLOSE-FAIL", "status": "active", "directives": []}]
    )
    monkeypatch.setattr(
        incidents_routes,
        "incident_service",
        IncidentDirectiveService(
            repository, audit_ledger, verifier, OperationalStateStore(":memory:")
        ),
    )
    note = "Handed to next shift"
    signature = verifier.sign_closure(
        "INC-CLOSE-FAIL", "handed_over", note, "MH-IPS-8841"
    )

    response = client.post(
        "/api/v1/incidents/INC-CLOSE-FAIL/close",
        json={
            "closureReason": "handed_over",
            "closureNote": note,
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": signature,
        },
    )

    assert response.status_code == 503
