"""Setting and clearing the auth cookies."""

from datetime import timedelta

from fastapi import Response

from app.auth.tokens import ACCESS_TOKEN_TTL, REFRESH_TOKEN_TTL
from app.config import settings

ACCESS_COOKIE = "access_token"
REFRESH_COOKIE = "refresh_token"
ACCESS_PATH = "/api"
REFRESH_PATH = "/api/auth"

# (name, path, lifetime): the access token goes with every API request, the
# refresh token only to the auth routes
_COOKIES: tuple[tuple[str, str, timedelta], ...] = (
    (ACCESS_COOKIE, ACCESS_PATH, ACCESS_TOKEN_TTL),
    (REFRESH_COOKIE, REFRESH_PATH, REFRESH_TOKEN_TTL),
)


def _flags() -> dict:
    # Read per call: tests turn COOKIE_SECURE off at runtime
    return {"httponly": True, "samesite": "lax", "secure": settings.COOKIE_SECURE}


def set_auth_cookies(response: Response, access: str, refresh: str) -> None:
    """Set the httpOnly access and refresh cookies on `response`."""
    for (name, path, ttl), value in zip(_COOKIES, (access, refresh), strict=True):
        response.set_cookie(
            name, value, path=path, max_age=int(ttl.total_seconds()), **_flags()
        )


def clear_auth_cookies(response: Response) -> None:
    """Delete both cookies. Name and path must match set_auth_cookies."""
    for name, path, _ in _COOKIES:
        response.delete_cookie(name, path=path, **_flags())
