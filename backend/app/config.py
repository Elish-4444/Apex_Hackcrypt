import re
from typing import Annotated, Literal, Optional

from pydantic import AliasChoices, AnyHttpUrl, Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    VANTAGE_ENVIRONMENT: Literal["development", "test", "production"] = "development"
    HOST: str = "0.0.0.0"
    PORT: int = Field(default=8000, ge=1, le=65535)
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    CORS_ALLOW_CREDENTIALS: bool = True

    # Supabase (Database & PostgREST Data API)
    SUPABASE_URL: Optional[str] = None
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None
    SUPABASE_DB_URL: Optional[str] = None

    # OpenAI / Gemini / Semantic Model
    OPENAI_API_KEY: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("OPENAI_API_KEY", "GEMINI_API_KEY"),
    )
    OPENAI_BASE_URL: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices("OPENAI_BASE_URL", "OPENAI_API_BASE", "GEMINI_BASE_URL"),
    )
    OPENAI_CHAT_MODEL: str = Field(
        default="gpt-4o",
        validation_alias=AliasChoices("OPENAI_CHAT_MODEL", "OPENAI_SEMANTIC_MODEL"),
    )
    OPENAI_TEMPERATURE: float = Field(default=0.2, ge=0.0, le=2.0)
    OPENAI_TIMEOUT_SECONDS: float = Field(default=30.0, gt=0)
    OPENAI_MAX_RETRIES: int = Field(default=2, ge=0)
    AUTHORIZATION_HMAC_SECRET: Optional[str] = None
    OPERATIONAL_STATE_DB_PATH: str = ".runtime/operational_state.sqlite3"

    # Twilio trial SMS. Dispatch stays disabled until explicitly enabled.
    TWILIO_ACCOUNT_SID: Optional[str] = None
    TWILIO_AUTH_TOKEN: Optional[str] = None
    TWILIO_FROM_NUMBER: Optional[str] = None
    TWILIO_VERIFIED_RECIPIENTS: Annotated[list[str], NoDecode] = Field(
        default_factory=list
    )
    TWILIO_SMS_ENABLED: bool = False
    TWILIO_TRIAL_MODE: bool = True
    TWILIO_TRIAL_TEMPLATE: Literal[
        "sms_2fa",
        "sms_appointment_reminders",
        "sms_order_confirmation",
        "sms_delivery_updates",
        "sms_customer_support",
        "sms_marketing_promotions",
        "sms_event_notifications",
        "sms_account_alerts",
        "sms_feedback_surveys",
        "sms_internal_alerts",
    ] = "sms_internal_alerts"
    TWILIO_RATE_LIMIT_PER_5MIN: int = Field(default=3, ge=1, le=20)

    # External data providers used by the Python backend
    OPEN_METEO_URL: AnyHttpUrl = "https://api.open-meteo.com/v1/forecast"
    OPEN_METEO_TIMEOUT_SECONDS: float = Field(default=8.0, gt=0)
    OPEN_METEO_AIR_QUALITY_URL: AnyHttpUrl = "https://air-quality-api.open-meteo.com/v1/air-quality"
    OPEN_METEO_AIR_QUALITY_TIMEOUT_SECONDS: float = Field(default=8.0, gt=0)
    OVERPASS_URL: AnyHttpUrl = "https://overpass-api.de/api/interpreter"
    OVERPASS_TIMEOUT_SECONDS: float = Field(default=10.0, gt=0)
    OVERPASS_AREA_NAME: str = Field(default="Nashik", min_length=1)

    # Default Context (Apex HackCrypt PS-03)
    VANTAGE_ORGANIZATION_PUBLIC_ID: str = "APEX-TRAFFIC-OPS"
    VANTAGE_EVENT_PUBLIC_ID: str = "APEX-MUMBAI-TRAFFIC-2026"
    VANTAGE_TIMEZONE: str = "Asia/Kolkata"

    @field_validator("TWILIO_VERIFIED_RECIPIENTS", mode="before")
    @classmethod
    def parse_twilio_recipients(cls, value: object) -> object:
        if isinstance(value, str):
            return list(
                dict.fromkeys(
                    item.strip() for item in value.split(",") if item.strip()
                )
            )
        return value

    @model_validator(mode="after")
    def validate_cors_policy(self) -> "Settings":
        if (
            self.VANTAGE_ENVIRONMENT == "production"
            and self.CORS_ALLOW_CREDENTIALS
            and "*" in self.CORS_ORIGINS
        ):
            raise ValueError("Wildcard CORS is forbidden with credentials in production")
        invalid_recipients = [
            recipient
            for recipient in self.TWILIO_VERIFIED_RECIPIENTS
            if not re.fullmatch(r"\+[1-9]\d{7,14}", recipient)
        ]
        if invalid_recipients:
            raise ValueError("Twilio recipients must use E.164 phone number format")
        if self.TWILIO_TRIAL_MODE and len(self.TWILIO_VERIFIED_RECIPIENTS) > 5:
            raise ValueError("Twilio trial accounts support at most 5 verified recipients")
        return self

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

settings = Settings()
