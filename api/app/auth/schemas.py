"""Request and response bodies for /api/auth.

CamelModel (app/schemas.py) reads ORM objects and writes camelCase keys
(display_name -> displayName).
"""

from typing import Annotated

from pydantic import BeforeValidator, EmailStr, StringConstraints

from app.schemas import CamelModel


def _normalize_email(value: object) -> object:
    """Strip and lowercase strings before EmailStr validates them.

    Non-strings pass through so EmailStr rejects them with a 422.
    """
    if isinstance(value, str):
        return value.strip().lower()
    return value


NormalizedEmail = Annotated[EmailStr, BeforeValidator(_normalize_email)]


class CodeRequestIn(CamelModel):
    """Body of POST /code."""

    email: NormalizedEmail


class UserOut(CamelModel):
    """The signed-in user. Returned by /verify, /refresh and /me."""

    id: int
    email: str
    display_name: str | None


class VerifyIn(CamelModel):
    """Body of POST /verify."""

    email: NormalizedEmail
    # A string, so leading zeros survive
    code: Annotated[str, StringConstraints(strip_whitespace=True, pattern=r"^\d{6}$")]


class DisplayNameIn(CamelModel):
    """Body of PUT /me. The JSON key is displayName."""

    display_name: Annotated[
        str, StringConstraints(strip_whitespace=True, pattern=r"^[A-Za-z0-9_]{3,30}$")
    ]
