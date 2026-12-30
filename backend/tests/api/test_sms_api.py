from fastapi.testclient import TestClient

from app.config import Settings
from app.main import app
from app.services.sms.service import SmsDispatchService


class GatewayStub:
    def send_sms(self, *, to: str, body: str) -> dict:
        return {"sid": "SMAPI", "to": to, "status": "queued", "error": None}


class AuditRecorder:
    def record_event(self, **event):
        return event


client = TestClient(app)


def configured_service() -> SmsDispatchService:
    config = Settings(
        _env_file=None,
        TWILIO_ACCOUNT_SID="AC" + "1" * 32,
        TWILIO_AUTH_TOKEN="secret",
        TWILIO_FROM_NUMBER="+15005550006",
        TWILIO_VERIFIED_RECIPIENTS=["+919876543210"],
        TWILIO_SMS_ENABLED=True,
    )
    return SmsDispatchService(config=config, gateway=GatewayStub(), audit=AuditRecorder())


def test_manual_sms_endpoint_dispatches_one_verified_trial_message(monkeypatch) -> None:
    from app.routes import sms_routes

    monkeypatch.setattr(sms_routes, "sms_dispatch_service", configured_service())

    response = client.post(
        "/api/v1/sms/send",
        json={
            "recipient": "+919876543210",
            "referenceId": "ALERT-API-1",
            "operatorBadgeId": "MH-IPS-8841",
        },
    )

    assert response.status_code == 200
    assert response.json() == {
        "dispatched": True,
        "sid": "SMAPI",
        "to": "+919876543210",
        "status": "queued",
        "template": "sms_internal_alerts",
        "reason": None,
        "error": None,
    }


def test_manual_sms_endpoint_validates_e164_recipient() -> None:
    response = client.post(
        "/api/v1/sms/send",
        json={
            "recipient": "9876543210",
            "referenceId": "ALERT-API-2",
            "operatorBadgeId": "MH-IPS-8841",
        },
    )

    assert response.status_code == 422


def test_sms_health_does_not_expose_credentials() -> None:
    response = client.get("/api/v1/sms/health")

    assert response.status_code == 200
    assert set(response.json()) == {
        "enabled",
        "configured",
        "trialMode",
        "verifiedRecipientCount",
        "rateLimitPer5Min",
    }
