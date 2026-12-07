"""Access JWTs and refresh tokens."""

import hashlib
import secrets
from datetime import UTC, datetime, timedelta

import jwt
from sqlalchemy import delete, exists, select, update
from sqlalchemy.orm import Session

from app.auth.models import RefreshToken
from app.config import settings

ACCESS_TOKEN_TTL = timedelta(minutes=15)
REFRESH_TOKEN_TTL = timedelta(days=30)
ALGORITHM = "HS256"
# How long a just-replaced refresh token is forgiven (another tab's race)
GRACE_WINDOW = timedelta(seconds=30)


def issue_access_token(user_id: int, now: datetime) -> str:
    """A signed JWT for `user_id` that expires after ACCESS_TOKEN_TTL."""
    now_ts = int(now.replace(tzinfo=UTC).timestamp())
    payload = {
        "sub": str(user_id),
        "iat": now_ts,
        "exp": now_ts + int(ACCESS_TOKEN_TTL.total_seconds()),
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=ALGORITHM)


def decode_access_token(token: str, now: datetime) -> int:
    """The user ID inside a valid token. Raises jwt.InvalidTokenError otherwise."""
    # Pin the algorithm so the token's header can't choose it (`alg: none`).
    # exp is checked below against the injected `now`, not the real clock.
    payload = jwt.decode(
        token,
        settings.JWT_SECRET,
        algorithms=[ALGORITHM],
        options={"verify_exp": False, "require": ["sub", "exp"]},
    )

    # Malformed claims are a 401, not a 500 (bool is an int subclass)
    exp = payload["exp"]
    if not isinstance(exp, int | float) or isinstance(exp, bool):
        raise jwt.InvalidTokenError("exp must be a number")
    try:
        user_id = int(payload["sub"])
    except TypeError, ValueError:
        raise jwt.InvalidTokenError("sub must be a user ID") from None

    if exp <= int(now.replace(tzinfo=UTC).timestamp()):
        raise jwt.ExpiredSignatureError("Signature has expired")

    return user_id


def hash_refresh_token(raw: str) -> str:
    """Hex SHA-256 of the raw token. Plain SHA-256 is enough: 256 random bits."""
    return hashlib.sha256(raw.encode()).hexdigest()


def issue_refresh_token(
    db: Session, user_id: int, family_id: str, now: datetime
) -> str:
    """Store a new refresh token's hash and return the raw token for the cookie.

    Flushes but doesn't commit; the route commits.
    """
    raw = secrets.token_urlsafe(32)
    row = RefreshToken(
        user_id=user_id,
        family_id=family_id,
        token_hash=hash_refresh_token(raw),
        expires_at=now + REFRESH_TOKEN_TTL,
        created_at=now,
    )
    db.add(row)
    db.flush()
    return raw


def revoke_family(db: Session, family_id: str, now: datetime) -> None:
    """Revoke every unrevoked token in the family. Doesn't commit.

    Tokens revoked earlier keep their original revoked_at.
    """
    db.execute(
        update(RefreshToken)
        .where(RefreshToken.family_id == family_id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )


def rotate_refresh_token(
    db: Session, raw: str, now: datetime
) -> tuple[int, str] | None:
    """Swap a refresh token for a new one in the same family.

    Returns (user_id, new_raw), or None if the token is rejected. The row is
    locked so concurrent refreshes can't both rotate it. A revoked token is
    forgiven (None, nothing changed) only within GRACE_WINDOW while the family
    still has a live token, which is another tab losing the race. Any other
    reuse is treated as theft and revokes the whole family. Doesn't commit.
    """
    row = db.scalars(
        select(RefreshToken)
        .where(RefreshToken.token_hash == hash_refresh_token(raw))
        .with_for_update()
    ).first()
    if row is None or row.expires_at <= now:
        return None

    if row.revoked_at is not None:
        family_is_live = db.scalar(
            select(
                exists().where(
                    RefreshToken.family_id == row.family_id,
                    RefreshToken.revoked_at.is_(None),
                    RefreshToken.expires_at > now,
                )
            )
        )
        if not (now - row.revoked_at < GRACE_WINDOW and family_is_live):
            revoke_family(db, row.family_id, now)
        return None

    row.revoked_at = now
    new_raw = issue_refresh_token(db, row.user_id, row.family_id, now)
    return row.user_id, new_raw


def delete_expired_tokens(db: Session, user_id: int, now: datetime) -> None:
    """Delete this user's expired refresh tokens. Doesn't commit.

    Run it in its own transaction after the rotation commits: under REPEATABLE
    READ the DELETE locks every row it scans, so inside the rotation two
    devices refreshing at once could deadlock. Revoked but unexpired rows stay
    so reuse can still be detected.
    """
    db.execute(
        delete(RefreshToken).where(
            RefreshToken.user_id == user_id, RefreshToken.expires_at <= now
        )
    )
