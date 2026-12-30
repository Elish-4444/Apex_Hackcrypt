from dataclasses import dataclass

from app.config import Settings
from app.services.sms.rate_limiter import SmsRateLimiter
from app.services.sms.service import SmsDispatchService
from app.services.sms.twilio_client import TwilioGateway
from requests import RequestException


class AuditRecorder:
    def __init__(self) -> None:
        self.events: list[dict] = []

    def record_event(self, **event):
        self.events.append(event)
        return event


class GatewayStub:
    def __init__(self, result: dict | None = None) -> None:
        self.result = result or {
            "sid": "SM123",
            "to": "+919876543210",
            "status": "queued",
            "error": None,
        }
        self.calls: list[dict] = []

    def send_sms(self, *, to: str, body: str) -> dict:
        self.calls.append({"to": to, "body": body})
        return {**self.result, "to": to}


@dataclass
class MutableClock:
    value: float = 0.0

    def __call__(self) -> float:
        return self.value


def sms_settings(**overrides) -> Settings:
    values = {
        "TWILIO_ACCOUNT_SID": "AC" + "1" * 32,
        "TWILIO_AUTH_TOKEN": "secret",
        "TWILIO_FROM_NUMBER": "+15005550006",
        "TWILIO_VERIFIED_RECIPIENTS": ["+919876543210"],
        "TWILIO_SMS_ENABLED": True,
        "TWILIO_TRIAL_MODE": True,
        "TWILIO_TRIAL_TEMPLATE": "sms_internal_alerts",
        "TWILIO_RATE_LIMIT_PER_5MIN": 1,
    }
    values.update(overrides)
    return Settings(_env_file=None, **values)


def test_manual_send_uses_trial_template_and_records_operator_audit() -> None:
    gateway = GatewayStub()
    audit = AuditRecorder()
    service = SmsDispatchService(config=sms_settings(), gateway=gateway, audit=audit)

    result = service.send_trial_sms(
        recipient="+919876543210",
        reference_id="ALERT-42",
        operator_badge_id="MH-IPS-8841",
    )

    assert result["dispatched"] is True
    assert result["sid"] == "SM123"
    assert gateway.calls == [
        {"to": "+919876543210", "body": "sms_internal_alerts"}
    ]
    assert audit.events[0]["action"] == "SMS_DISPATCHED"
    assert audit.events[0]["actor"] == "MH-IPS-8841"
    assert audit.events[0]["resource"] == "sms/ALERT-42"


def test_manual_send_rejects_recipient_outside_verified_trial_allowlist() -> None:
    gateway = GatewayStub()
    audit = AuditRecorder()
    service = SmsDispatchService(config=sms_settings(), gateway=gateway, audit=audit)

    result = service.send_trial_sms(
        recipient="+919876543299",
        reference_id="ALERT-43",
        operator_badge_id="MH-IPS-8841",
    )

    assert result["dispatched"] is False
    assert result["reason"] == "recipient_not_verified"
    assert gateway.calls == []
    assert audit.events[0]["action"] == "SMS_DISPATCH_BLOCKED"


def test_manual_send_degrades_when_disabled_or_not_configured() -> None:
    gateway = GatewayStub()
    audit = AuditRecorder()
    disabled = SmsDispatchService(
        config=sms_settings(TWILIO_SMS_ENABLED=False), gateway=gateway, audit=audit
    )
    unconfigured = SmsDispatchService(
        config=sms_settings(TWILIO_AUTH_TOKEN=None), gateway=gateway, audit=audit
    )

    assert disabled.send_trial_sms(
        "+919876543210", "ALERT-44", "MH-IPS-8841"
    )["reason"] == "sms_disabled"
    assert unconfigured.send_trial_sms(
        "+919876543210", "ALERT-45", "MH-IPS-8841"
    )["reason"] == "not_configured"
    assert gateway.calls == []


def test_provider_failure_is_returned_and_audited_without_consuming_rate_limit() -> None:
    gateway = GatewayStub(
        {"sid": None, "status": "failed", "error": "provider rejected request"}
    )
    audit = AuditRecorder()
    service = SmsDispatchService(config=sms_settings(), gateway=gateway, audit=audit)

    first = service.send_trial_sms(
        "+919876543210", "ALERT-46", "MH-IPS-8841"
    )
    second = service.send_trial_sms(
        "+919876543210", "ALERT-47", "MH-IPS-8841"
    )

    assert first["reason"] == "provider_error"
    assert second["reason"] == "provider_error"
    assert len(gateway.calls) == 2
    assert [event["action"] for event in audit.events] == [
        "SMS_DISPATCH_FAILED",
        "SMS_DISPATCH_FAILED",
    ]


def test_rate_limiter_reopens_after_sliding_window_expires() -> None:
    clock = MutableClock()
    limiter = SmsRateLimiter(max_per_window=2, window_seconds=300, clock=clock)

    assert limiter.is_allowed("+919876543210") is True
    limiter.record_send("+919876543210")
    assert limiter.is_allowed("+919876543210") is True
    limiter.record_send("+919876543210")
    assert limiter.is_allowed("+919876543210") is False

    clock.value = 300.0
    assert limiter.is_allowed("+919876543210") is True


def test_twilio_gateway_returns_failure_for_network_errors() -> None:
    class FailingMessages:
        def create(self, **kwargs):
            raise RequestException("network unavailable")

    class FailingClient:
        messages = FailingMessages()

    gateway = TwilioGateway(sms_settings())
    gateway._client = FailingClient()

    result = gateway.send_sms(
        to="+919876543210",
        body="sms_internal_alerts",
    )

    assert result == {
        "sid": None,
        "to": "+919876543210",
        "status": "failed",
        "error": "network unavailable",
    }
