"""Sending login codes by email."""

import logging
from typing import Protocol

import httpx

from app.config import settings

SUBJECT = "Your RodPartPicker sign-in code"
BODY = "Your sign-in code is {code}. It expires in 10 minutes."
RESEND_URL = "https://api.resend.com/emails"


class EmailSendError(Exception):
    """Any failure to send. The /code route turns it into a 503."""


class EmailSender(Protocol):
    def send_login_code(self, to: str, code: str) -> None: ...


class ConsoleEmailSender:
    """Dev sender: logs the code instead of emailing it."""

    def send_login_code(self, to: str, code: str) -> None:
        # uvicorn configures this logger, so the line shows in `fastapi dev`
        # output. WARNING, not INFO: on Vercel nothing configures logging, and
        # Python's fallback handler prints only WARNING and above (to stderr,
        # which lands in the function logs).
        logging.getLogger("uvicorn.error").warning("Login code for %s: %s", to, code)


class ResendEmailSender:
    """Prod sender: POSTs to Resend's HTTP API."""

    def __init__(
        self, api_key: str, sender: str, transport: httpx.BaseTransport | None = None
    ) -> None:
        # `transport` exists so tests can pass httpx.MockTransport
        self.api_key = api_key
        self.sender = sender
        self.transport = transport

    def send_login_code(self, to: str, code: str) -> None:
        # raise_for_status turns a 4xx/5xx into an exception; httpx.HTTPError
        # covers that and timeouts alike
        # A client per send, closed by the with block: get_email_sender builds a
        # new sender on every request, so a client kept on self would leak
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
    else:
        return ConsoleEmailSender()
