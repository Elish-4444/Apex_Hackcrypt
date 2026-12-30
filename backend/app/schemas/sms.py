from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class SmsSendRequest(BaseModel):
    recipient: str = Field(pattern=r"^\+[1-9]\d{7,14}$")
    reference_id: str = Field(alias="referenceId", min_length=1, max_length=120)
    operator_badge_id: str = Field(alias="operatorBadgeId", min_length=3, max_length=80)

    model_config = ConfigDict(populate_by_name=True)


class SmsSendResponse(BaseModel):
    dispatched: bool
    sid: Optional[str] = None
    to: str
    status: str
    template: str
    reason: Optional[str] = None
    error: Optional[str] = None
