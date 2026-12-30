from fastapi.testclient import TestClient

from app.main import app
from app.services.authorization import AuthorizationVerifier
from app.services.premises.service import PremisesDraftService
from app.services.operational_state import OperationalStateStore


client = TestClient(app)


def draft_payload() -> dict:
    return {
        "siteId": "site-apollo-nashik",
        "name": "Apollo response layout",
        "areas": [{"id": "area-a", "name": "Waiting area", "safeLimit": 120}],
        "gates": [],
        "exits": [
            {
                "id": "exit-a",
                "name": "East Exit",
                "areaId": "area-a",
                "status": "Open",
                "checkedBy": "MH-IPS-8841",
                "checkedAt": "2026-09-26T10:00:00Z",
            }
        ],
        "routes": [],
        "cameras": [],
    }


def test_save_get_and_publish_premises_draft(monkeypatch) -> None:
    from app.routes import premises_routes

    verifier = AuthorizationVerifier(
        secret="premises-api-secret",
        badge_resolver=lambda badge: badge == "MH-IPS-8841",
    )
    draft_service = PremisesDraftService(
        authorization=verifier,
        site_resolver=lambda site_id: {"id": site_id},
        state_store=OperationalStateStore(":memory:"),
    )
    monkeypatch.setattr(premises_routes, "premises_draft_service", draft_service)

    saved_response = client.post("/api/v1/premises/draft", json=draft_payload())
    assert saved_response.status_code == 201
    saved = saved_response.json()

    fetched = client.get(f"/api/v1/premises/drafts/{saved['draftId']}")
    assert fetched.status_code == 200
    signature = verifier.sign_publish(
        saved["siteId"], saved["draftId"], saved["revision"], "MH-IPS-8841"
    )
    published = client.post(
        "/api/v1/premises/site-apollo-nashik/publish",
        json={
            "draftId": saved["draftId"],
            "dutyOfficerConfirmed": True,
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": signature,
        },
    )

    assert published.status_code == 200
    assert published.json()["status"] == "live"


def test_publish_invalid_layout_returns_conflict(monkeypatch) -> None:
    from app.routes import premises_routes

    verifier = AuthorizationVerifier(
        secret="premises-api-secret",
        badge_resolver=lambda badge: True,
    )
    draft_service = PremisesDraftService(
        authorization=verifier,
        site_resolver=lambda site_id: {"id": site_id},
        state_store=OperationalStateStore(":memory:"),
    )
    monkeypatch.setattr(premises_routes, "premises_draft_service", draft_service)
    payload = draft_payload()
    payload["exits"] = []
    saved = client.post("/api/v1/premises/draft", json=payload).json()
    signature = verifier.sign_publish(
        saved["siteId"], saved["draftId"], saved["revision"], "MH-IPS-8841"
    )

    response = client.post(
        "/api/v1/premises/site-apollo-nashik/publish",
        json={
            "draftId": saved["draftId"],
            "dutyOfficerConfirmed": True,
            "operatorBadgeId": "MH-IPS-8841",
            "digitalSignature": signature,
        },
    )

    assert response.status_code == 409
    assert "verified open exit" in response.json()["detail"]
