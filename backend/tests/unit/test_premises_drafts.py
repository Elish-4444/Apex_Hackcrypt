import pytest

from app.schemas.premises import PremisesDraftCreate, PremisesPublishRequest
from app.services.authorization import AuthorizationVerifier
from app.services.premises.service import PremisesDraftService
from app.services.operational_state import OperationalStateStore


def valid_draft() -> PremisesDraftCreate:
    return PremisesDraftCreate.model_validate(
        {
            "siteId": "site-apollo-nashik",
            "name": "Apollo response layout",
            "areas": [{"id": "area-triage", "name": "Triage", "safeLimit": 120}],
            "gates": [
                {
                    "id": "gate-main",
                    "name": "Main Gate",
                    "areaId": "area-triage",
                    "status": "Open",
                    "checkedBy": "MH-IPS-8841",
                    "checkedAt": "2026-09-26T10:00:00Z",
                }
            ],
            "exits": [
                {
                    "id": "exit-east",
                    "name": "East Exit",
                    "areaId": "area-triage",
                    "status": "Open",
                    "checkedBy": "MH-IPS-8841",
                    "checkedAt": "2026-09-26T10:00:00Z",
                }
            ],
            "routes": [
                {
                    "id": "route-east",
                    "name": "East Passage",
                    "fromId": "area-triage",
                    "toId": "exit-east",
                    "status": "Open",
                    "verifiedBy": "MH-IPS-8841",
                    "verifiedAt": "2026-09-26T10:00:00Z",
                }
            ],
            "cameras": [
                {
                    "id": "camera-triage",
                    "name": "Triage Camera",
                    "areaId": "area-triage",
                    "status": "working",
                    "feedId": "configured-feed-triage",
                }
            ],
        }
    )


def service() -> tuple[PremisesDraftService, AuthorizationVerifier]:
    verifier = AuthorizationVerifier(
        secret="premises-secret", badge_resolver=lambda badge: badge == "MH-IPS-8841"
    )
    audit = type("Audit", (), {"events": [], "record_event": lambda self, **event: self.events.append(event) or event})()
    return (
        PremisesDraftService(
            authorization=verifier,
            site_resolver=lambda site_id: {"id": site_id} if site_id == "site-apollo-nashik" else None,
            state_store=OperationalStateStore(":memory:"),
            audit=audit,
        ),
        verifier,
    )


def test_draft_revision_and_authorized_publish() -> None:
    drafts, verifier = service()
    first = drafts.save_draft(valid_draft())
    second = drafts.save_draft(valid_draft())
    signature = verifier.sign_publish(
        second["siteId"], second["draftId"], second["revision"], "MH-IPS-8841"
    )

    published = drafts.publish(
        "site-apollo-nashik",
        second["draftId"],
        PremisesPublishRequest(
            draftId=second["draftId"],
            dutyOfficerConfirmed=True,
            operatorBadgeId="MH-IPS-8841",
            digitalSignature=signature,
        ),
    )

    assert first["revision"] == 1
    assert second["revision"] == 2
    assert published["status"] == "live"
    assert published["approvedBy"] == "MH-IPS-8841"
    assert drafts._audit.events[0]["action"] == "PREMISES_DRAFT_PUBLISHED"


def test_publish_rejects_area_without_verified_exit() -> None:
    drafts, verifier = service()
    payload = valid_draft().model_copy(update={"exits": []})
    draft = drafts.save_draft(payload)
    signature = verifier.sign_publish(
        draft["siteId"], draft["draftId"], draft["revision"], "MH-IPS-8841"
    )

    with pytest.raises(ValueError, match="verified open exit"):
        drafts.publish(
            draft["siteId"],
            draft["draftId"],
            PremisesPublishRequest(
                draftId=draft["draftId"],
                dutyOfficerConfirmed=True,
                operatorBadgeId="MH-IPS-8841",
                digitalSignature=signature,
            ),
        )


def test_publish_rejects_dangling_route_and_unconfigured_camera() -> None:
    drafts, verifier = service()
    payload = valid_draft().model_copy(deep=True)
    payload.routes[0].toId = "missing-exit"
    payload.cameras[0].feedId = None
    draft = drafts.save_draft(payload)
    signature = verifier.sign_publish(
        draft["siteId"], draft["draftId"], draft["revision"], "MH-IPS-8841"
    )

    with pytest.raises(ValueError) as error:
        drafts.publish(
            draft["siteId"],
            draft["draftId"],
            PremisesPublishRequest(
                draftId=draft["draftId"],
                dutyOfficerConfirmed=True,
                operatorBadgeId="MH-IPS-8841",
                digitalSignature=signature,
            ),
        )

    assert "missing endpoint" in str(error.value)
    assert "configured feed" in str(error.value)


def test_published_retry_revalidates_target_confirmation_and_signature() -> None:
    drafts, verifier = service()
    draft = drafts.save_draft(valid_draft())
    signature = verifier.sign_publish(
        draft["siteId"], draft["draftId"], draft["revision"], "MH-IPS-8841"
    )
    request = PremisesPublishRequest(
        draftId=draft["draftId"], dutyOfficerConfirmed=True,
        operatorBadgeId="MH-IPS-8841", digitalSignature=signature,
    )
    drafts.publish(draft["siteId"], draft["draftId"], request)

    with pytest.raises(RuntimeError, match="belong"):
        drafts.publish("site-other", draft["draftId"], request)
    with pytest.raises(PermissionError, match="confirmation"):
        drafts.publish(
            draft["siteId"],
            draft["draftId"],
            request.model_copy(update={"dutyOfficerConfirmed": False}),
        )
    with pytest.raises(PermissionError, match="signature"):
        drafts.publish(
            draft["siteId"],
            draft["draftId"],
            request.model_copy(update={"digitalSignature": "0" * 64}),
        )


def test_drafts_publications_and_revisions_survive_service_recreation(tmp_path) -> None:
    database_path = str(tmp_path / "premises.sqlite3")
    verifier = AuthorizationVerifier(
        secret="premises-secret", badge_resolver=lambda badge: True
    )
    first_service = PremisesDraftService(
        authorization=verifier,
        site_resolver=lambda site_id: {"id": site_id},
        state_store=OperationalStateStore(database_path),
        audit=type("Audit", (), {"record_event": lambda self, **event: event})(),
    )
    first = first_service.save_draft(valid_draft())
    signature = verifier.sign_publish(
        first["siteId"], first["draftId"], first["revision"], "MH-IPS-8841"
    )
    first_service.publish(
        first["siteId"], first["draftId"],
        PremisesPublishRequest(
            draftId=first["draftId"], dutyOfficerConfirmed=True,
            operatorBadgeId="MH-IPS-8841", digitalSignature=signature,
        ),
    )

    recreated = PremisesDraftService(
        authorization=verifier,
        site_resolver=lambda site_id: {"id": site_id},
        state_store=OperationalStateStore(database_path),
        audit=type("Audit", (), {"record_event": lambda self, **event: event})(),
    )
    second = recreated.save_draft(valid_draft())

    assert recreated.get_draft(first["draftId"])["status"] == "live"
    assert second["revision"] == 2
