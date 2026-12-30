from fastapi import APIRouter

from app.config import settings
from app.schemas.sms import SmsSendRequest, SmsSendResponse
from app.services.sms.service import sms_dispatch_service

router = APIRouter(prefix="/sms", tags=["SMS"])


@router.post("/send", response_model=SmsSendResponse)
def send_sms(request: SmsSendRequest) -> dict:
    """Send one operator-initiated SMS to a verified trial recipient."""
    return sms_dispatch_service.send_trial_sms(
        recipient=request.recipient,
        reference_id=request.reference_id,
        operator_badge_id=request.operator_badge_id,
    )


@router.get("/health")
def sms_health() -> dict:
    return {
        "enabled": settings.TWILIO_SMS_ENABLED,
        "configured": bool(
            settings.TWILIO_ACCOUNT_SID
            and settings.TWILIO_AUTH_TOKEN
            and settings.TWILIO_FROM_NUMBER
        ),
        "trialMode": settings.TWILIO_TRIAL_MODE,
        "verifiedRecipientCount": len(settings.TWILIO_VERIFIED_RECIPIENTS),
        "rateLimitPer5Min": settings.TWILIO_RATE_LIMIT_PER_5MIN,
    }
