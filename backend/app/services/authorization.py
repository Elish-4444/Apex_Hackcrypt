import hashlib
import hmac
import json
import re
from collections.abc import Callable

from app.config import settings
from app.services.auth_service import find_user_by_identifier


class AuthorizationVerifier:
    """Verify operator identity and HMAC authorization envelopes."""

    def __init__(
        self,
        secret: str | None = settings.AUTHORIZATION_HMAC_SECRET,
        badge_resolver: Callable[[str], object | None] = find_user_by_identifier,
    ) -> None:
        self._secret = secret
        self._badge_resolver = badge_resolver

    @property
    def configured(self) -> bool:
        return bool(self._secret)

    def _sign(self, message: str) -> str:
        if not self._secret:
            raise RuntimeError("Authorization signature verification is not configured")
        return hmac.new(
            self._secret.encode("utf-8"), message.encode("utf-8"), hashlib.sha256
        ).hexdigest()

    @staticmethod
    def _envelope(action: str, fields: list[object]) -> str:
        return json.dumps(
            {"action": action, "fields": fields},
            ensure_ascii=False,
            separators=(",", ":"),
            sort_keys=True,
        )

    @staticmethod
    def _validate_signature(signature: str) -> None:
        if not re.fullmatch(r"[0-9a-fA-F]{64}", signature):
            raise PermissionError("Digital signature is invalid")

    def _verify_badge(self, badge_id: str) -> None:
        if not self._badge_resolver(badge_id):
            raise PermissionError("Operator badge is not recognized")

    def sign_dispatch(
        self, incident_id: str, directive_id: str, order_id: str, badge_id: str
    ) -> str:
        return self._sign(
            self._envelope("dispatch", [incident_id, directive_id, order_id, badge_id])
        )

    def verify_dispatch(
        self,
        incident_id: str,
        directive_id: str,
        order_id: str,
        badge_id: str,
        signature: str,
    ) -> None:
        self._verify_badge(badge_id)
        self._validate_signature(signature)
        expected = self.sign_dispatch(incident_id, directive_id, order_id, badge_id)
        if not hmac.compare_digest(expected, signature):
            raise PermissionError("Digital signature is invalid")

    def sign_closure(
        self, incident_id: str, reason: str, note: str, badge_id: str
    ) -> str:
        return self._sign(
            self._envelope("close", [incident_id, reason, note, badge_id])
        )

    def verify_closure(
        self,
        incident_id: str,
        reason: str,
        note: str,
        badge_id: str,
        signature: str,
    ) -> None:
        self._verify_badge(badge_id)
        self._validate_signature(signature)
        expected = self.sign_closure(incident_id, reason, note, badge_id)
        if not hmac.compare_digest(expected, signature):
            raise PermissionError("Digital signature is invalid")

    def sign_publish(
        self, site_id: str, draft_id: str, revision: int, badge_id: str
    ) -> str:
        return self._sign(
            self._envelope("publish", [site_id, draft_id, revision, badge_id])
        )

    def verify_publish(
        self,
        site_id: str,
        draft_id: str,
        revision: int,
        badge_id: str,
        signature: str,
    ) -> None:
        self._verify_badge(badge_id)
        self._validate_signature(signature)
        expected = self.sign_publish(site_id, draft_id, revision, badge_id)
        if not hmac.compare_digest(expected, signature):
            raise PermissionError("Digital signature is invalid")


authorization_verifier = AuthorizationVerifier()
