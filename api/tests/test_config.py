import pytest
from pydantic import ValidationError

from app.config import Settings

BASE = {
    "DB_USER": "u",
    "DB_PASSWORD": "p",
    "DB_NAME": "d",
    "JWT_SECRET": "j" * 32,
    "CODE_HMAC_SECRET": "c" * 32,
}


def make(**overrides) -> Settings:
    return Settings(_env_file=None, **{**BASE, **overrides})


def test_console_backend_allowed_outside_production():
    assert (
        make(EMAIL_BACKEND="console", VERCEL_ENV="preview").EMAIL_BACKEND == "console"
    )


def test_production_refuses_console_backend():
    with pytest.raises(ValidationError, match="EMAIL_BACKEND=resend"):
        make(EMAIL_BACKEND="console", VERCEL_ENV="production")


def test_resend_backend_requires_api_key():
    with pytest.raises(ValidationError, match="RESEND_API_KEY"):
        make(EMAIL_BACKEND="resend", RESEND_API_KEY="")


def test_production_with_resend_is_valid():
    s = make(EMAIL_BACKEND="resend", RESEND_API_KEY="re_x", VERCEL_ENV="production")
    assert s.EMAIL_BACKEND == "resend"
