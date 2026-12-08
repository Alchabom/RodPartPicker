"""Sending login codes by email."""

import logging
from typing import Protocol

import httpx

from app.auth.codes import CODE_TTL
from app.config import settings

SUBJECT = "Your RodPartPicker sign-in code"
BODY = (
    "Your sign-in code is {code}. "
    f"It expires in {int(CODE_TTL.total_seconds() // 60)} minutes."
)
RESEND_URL = "https://api.resend.com/emails"


class EmailSendError(Exception):
    """Any failure to send. The /code route turns it into a 503."""


class EmailSender(Protocol):
    def send_login_code(self, to: str, code: str) -> None: ...


class ConsoleEmailSender:
    """Dev sender: logs the code instead of emailing it."""

    def send_login_code(self, to: str, code: str) -> None:
        # uvicorn's logger shows in `fastapi dev`; WARNING also reaches stderr
        # where logging is unconfigured
        logging.getLogger("uvicorn.error").warning("Login code for %s: %s", to, code)


class ResendEmailSender:
    """Prod sender: POSTs to Resend's HTTP API."""

    def __init__(
        self, api_key: str, sender: str, transport: httpx.BaseTransport | None = None
    ) -> None:
        # Tests pass an httpx.MockTransport
        self.api_key = api_key
        self.sender = sender
        self.transport = transport

    def send_login_code(self, to: str, code: str) -> None:
        # One short-lived client per send: a new sender is built per request.
        # httpx.HTTPError covers both 4xx/5xx statuses and timeouts.
        try:
            with httpx.Client(
                transport=self.transport,
                timeout=10,
                headers={"Authorization": f"Bearer {self.api_key}"},
            ) as client:
                response = client.post(
                    RESEND_URL,
                    json={
                        "from": self.sender,
                        "to": [to],
                        "subject": SUBJECT,
                        "text": BODY.format(code=code),
                    },
                )
                response.raise_for_status()
        except httpx.HTTPError as e:
            raise EmailSendError("Failed to send login code") from e


def get_email_sender() -> EmailSender:
    """FastAPI dependency: pick the sender from settings.EMAIL_BACKEND."""

    if settings.EMAIL_BACKEND == "resend":
        return ResendEmailSender(settings.RESEND_API_KEY, settings.EMAIL_FROM)
    return ConsoleEmailSender()
