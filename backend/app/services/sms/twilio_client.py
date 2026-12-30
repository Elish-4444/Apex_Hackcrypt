import logging
from typing import Any, Optional

from requests import RequestException
from twilio.base.exceptions import TwilioException
from twilio.rest import Client

from app.config import Settings, settings

logger = logging.getLogger(__name__)


class TwilioGateway:
    """Thin boundary around the Twilio SDK."""

    def __init__(self, config: Settings = settings) -> None:
        self._config = config
        self._client: Optional[Client] = None

    @property
    def client(self) -> Client:
        if self._client is None:
            if not self._config.TWILIO_ACCOUNT_SID or not self._config.TWILIO_AUTH_TOKEN:
                raise RuntimeError("Twilio credentials are not configured")
            self._client = Client(
                self._config.TWILIO_ACCOUNT_SID,
                self._config.TWILIO_AUTH_TOKEN,
            )
        return self._client

    def send_sms(self, *, to: str, body: str) -> dict[str, Any]:
        try:
            message = self.client.messages.create(
                to=to,
                from_=self._config.TWILIO_FROM_NUMBER,
                body=body,
            )
            logger.info(
                "Twilio accepted SMS SID=%s status=%s",
                message.sid,
                message.status,
            )
            return {
                "sid": message.sid,
                "to": to,
                "status": message.status,
                "error": None,
            }
        except (TwilioException, RequestException, RuntimeError) as error:
            logger.warning("Twilio SMS dispatch failed: %s", error)
            return {
                "sid": None,
                "to": to,
                "status": "failed",
                "error": str(error),
            }
