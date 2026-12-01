from pathlib import Path
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_ENV = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT_ENV, extra="ignore")
    DB_HOST: str = "localhost"
    DB_PASSWORD: str
    API_PORT: int = 3001
    DB_USER: str
    DB_NAME: str
    DB_PORT: int = 3306
    TEST_DB_NAME: str = "rodpartpicker_test"
    # CA certificate for hosted MySQL over TLS: PEM text or a path to a .pem
    # file. Empty connects over plain TCP (local MySQL).
    DB_SSL_CA: str = ""
    # Connections per API process; production keeps these low because the
    # hosted database caps total connections.
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10

    # Auth secrets have no default and a minimum length, so the API refuses to
    # start without them.
    JWT_SECRET: str = Field(min_length=32)
    CODE_HMAC_SECRET: str = Field(min_length=32)
    APP_ORIGIN: str = "http://localhost:5173"
    COOKIE_SECURE: bool = True
    TRUST_PROXY_HEADERS: bool = False
    EMAIL_BACKEND: Literal["console", "resend"] = "console"
    RESEND_API_KEY: str = ""
    EMAIL_FROM: str = "RodPartPicker <onboarding@resend.dev>"
    # Set by Vercel ("production", "preview" or "development"); empty locally
    VERCEL_ENV: str = ""

    @model_validator(mode="after")
    def check_email_backend(self) -> Settings:
        if self.EMAIL_BACKEND == "resend" and not self.RESEND_API_KEY:
            raise ValueError("EMAIL_BACKEND=resend requires RESEND_API_KEY")
        if self.VERCEL_ENV == "production" and self.EMAIL_BACKEND != "resend":
            raise ValueError(
                "production must send login codes with EMAIL_BACKEND=resend"
            )
        return self


settings = Settings()
