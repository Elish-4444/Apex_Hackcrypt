import pytest
from pydantic import ValidationError

from app.config import Settings


def test_production_rejects_wildcard_credentialed_cors() -> None:
    with pytest.raises(ValidationError, match="Wildcard CORS"):
        Settings(
            _env_file=None,
            VANTAGE_ENVIRONMENT="production",
            CORS_ORIGINS=["*"],
        )


def test_connector_and_model_policy_comes_from_settings() -> None:
    configured = Settings(
        _env_file=None,
        OPENAI_CHAT_MODEL="gpt-test",
        OPENAI_TEMPERATURE=0.4,
        OPENAI_TIMEOUT_SECONDS=17.0,
        OPENAI_MAX_RETRIES=4,
        OPEN_METEO_URL="https://weather.example/v1",
        OPEN_METEO_TIMEOUT_SECONDS=6.0,
        OVERPASS_URL="https://osm.example/interpreter",
        OVERPASS_TIMEOUT_SECONDS=9.0,
        VANTAGE_TIMEZONE="UTC",
    )

    assert configured.OPENAI_CHAT_MODEL == "gpt-test"
    assert configured.OPENAI_TEMPERATURE == 0.4
    assert configured.OPENAI_TIMEOUT_SECONDS == 17.0
    assert configured.OPENAI_MAX_RETRIES == 4
    assert str(configured.OPEN_METEO_URL) == "https://weather.example/v1"
    assert configured.OPEN_METEO_TIMEOUT_SECONDS == 6.0
    assert str(configured.OVERPASS_URL) == "https://osm.example/interpreter"
    assert configured.OVERPASS_TIMEOUT_SECONDS == 9.0
    assert configured.VANTAGE_TIMEZONE == "UTC"


def test_model_temperature_is_validated() -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, OPENAI_TEMPERATURE=2.1)


def test_twilio_trial_recipients_parse_from_comma_separated_environment() -> None:
    configured = Settings(
        _env_file=None,
        TWILIO_VERIFIED_RECIPIENTS="+919876543210, +919876543211",
    )

    assert configured.TWILIO_VERIFIED_RECIPIENTS == [
        "+919876543210",
        "+919876543211",
    ]
    assert configured.TWILIO_SMS_ENABLED is False
    assert configured.TWILIO_TRIAL_MODE is True


def test_twilio_trial_rejects_more_than_five_verified_recipients() -> None:
    with pytest.raises(ValidationError, match="at most 5"):
        Settings(
            _env_file=None,
            TWILIO_VERIFIED_RECIPIENTS=[
                "+919876543210",
                "+919876543211",
                "+919876543212",
                "+919876543213",
                "+919876543214",
                "+919876543215",
            ],
        )
