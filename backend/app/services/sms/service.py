from typing import Any, Protocol

from app.config import Settings, settings
from app.core.audit import AuditLedger, audit_ledger
from app.services.sms.rate_limiter import SmsRateLimiter
from app.services.sms.twilio_client import TwilioGateway


class SmsGateway(Protocol):
    def send_sms(self, *, to: str, body: str) -> dict[str, Any]: ...


class SmsDispatchService:
    """Orchestrate manual, trial-safe SMS sends and their audit trail."""

    def __init__(
        self,
        config: Settings = settings,
        gateway: SmsGateway | None = None,
        audit: AuditLedger = audit_ledger,
        rate_limiter: SmsRateLimiter | None = None,
    ) -> None:
        self._config = config
        self._gateway = gateway or TwilioGateway(config)
        self._audit = audit
        self._rate_limiter = rate_limiter or SmsRateLimiter(
            max_per_window=config.TWILIO_RATE_LIMIT_PER_5MIN,
            window_seconds=300,
        )

    def send_trial_sms(
        self,
        recipient: str,
        reference_id: str,
        operator_badge_id: str,
    ) -> dict[str, Any]:
        blocked_reason = self._blocked_reason(recipient)
        if blocked_reason:
            self._record(
                action="SMS_DISPATCH_BLOCKED",
                actor=operator_badge_id,
                reference_id=reference_id,
                recipient=recipient,
                status=blocked_reason,
            )
            return self._response(recipient, reason=blocked_reason)

        delivery = self._gateway.send_sms(
            to=recipient,
            body=self._config.TWILIO_TRIAL_TEMPLATE,
        )
        if delivery["status"] == "failed":
            self._record(
                action="SMS_DISPATCH_FAILED",
                actor=operator_badge_id,
                reference_id=reference_id,
                recipient=recipient,
                status="provider_error",
                sid=delivery.get("sid"),
            )
            return self._response(
                recipient,
                status="failed",
                reason="provider_error",
                error=delivery.get("error"),
            )

        self._rate_limiter.record_send(recipient)
        self._record(
            action="SMS_DISPATCHED",
            actor=operator_badge_id,
            reference_id=reference_id,
            recipient=recipient,
            status=delivery["status"],
            sid=delivery.get("sid"),
        )
        return self._response(
            recipient,
            dispatched=True,
            sid=delivery.get("sid"),
            status=delivery["status"],
        )

    def _blocked_reason(self, recipient: str) -> str | None:
        if not self._config.TWILIO_SMS_ENABLED:
            return "sms_disabled"
        if not all(
            (
                self._config.TWILIO_ACCOUNT_SID,
                self._config.TWILIO_AUTH_TOKEN,
                self._config.TWILIO_FROM_NUMBER,
            )
        ):
            return "not_configured"
        if recipient not in self._config.TWILIO_VERIFIED_RECIPIENTS:
            return "recipient_not_verified"
        if not self._rate_limiter.is_allowed(recipient):
            return "rate_limited"
        return None

    def _response(
        self,
        recipient: str,
        *,
        dispatched: bool = False,
        sid: str | None = None,
        status: str = "not_sent",
        reason: str | None = None,
        error: str | None = None,
    ) -> dict[str, Any]:
        return {
            "dispatched": dispatched,
            "sid": sid,
            "to": recipient,
            "status": status,
            "template": self._config.TWILIO_TRIAL_TEMPLATE,
            "reason": reason,
            "error": error,
        }

    def _record(
        self,
        *,
        action: str,
        actor: str,
        reference_id: str,
        recipient: str,
        status: str,
        sid: str | None = None,
    ) -> None:
        self._audit.record_event(
            action=action,
            actor=actor,
            resource=f"sms/{reference_id}",
            payload={
                "referenceId": reference_id,
                "recipient": recipient,
                "template": self._config.TWILIO_TRIAL_TEMPLATE,
                "status": status,
                "sid": sid,
            },
        )


sms_dispatch_service = SmsDispatchService()
