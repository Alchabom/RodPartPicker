"""Auth routes under /api/auth: email-code sign-in, session refresh and logout."""

import uuid
from datetime import timedelta
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from sqlalchemy import delete, select, update

from app.auth.codes import CODE_TTL, MAX_ATTEMPTS, codes_match, generate_code, hash_code
from app.auth.cookies import REFRESH_COOKIE, clear_auth_cookies, set_auth_cookies
from app.auth.deps import ClientIp, CurrentUser, Now
from app.auth.email import EmailSender, EmailSendError, get_email_sender
from app.auth.models import LoginCode, RefreshToken, User
from app.auth.rate_limit import retry_after
from app.auth.schemas import CodeRequestIn, DisplayNameIn, UserOut, VerifyIn
from app.auth.tokens import (
    delete_expired_tokens,
    hash_refresh_token,
    issue_access_token,
    issue_refresh_token,
    revoke_family,
    rotate_refresh_token,
)
from app.db import DUPLICATE_KEY, DbSession, commit_or_raise

router = APIRouter(prefix="/auth", tags=["auth"])

Sender = Annotated[EmailSender, Depends(get_email_sender)]

INVALID_CODE = "Invalid or expired code"

# The refresh_token cookie, or None when the browser didn't send one
RefreshCookie = Annotated[str | None, Cookie(alias=REFRESH_COOKIE)]


@router.post("/code", status_code=202)
def request_code(
    body: CodeRequestIn, db: DbSession, now: Now, ip: ClientIp, sender: Sender
) -> dict:
    """Email a fresh login code, replacing any unused ones.

    Rate limited per email and per IP. The answer is the same whether or not
    an account exists. A failed send rolls back, so it costs no rate limit.
    """
    db.execute(
        delete(LoginCode).where(LoginCode.created_at < now - timedelta(hours=24))
    )
    # Commit the cleanup on its own so its locks aren't held during the send
    db.commit()

    wait = retry_after(db, body.email, ip, now)
    if wait is not None:
        raise HTTPException(429, headers={"Retry-After": str(wait)})

    db.execute(
        update(LoginCode)
        .where(LoginCode.email == body.email, LoginCode.consumed_at.is_(None))
        .values(consumed_at=now)
    )

    code = generate_code()
    db.add(
        LoginCode(
            email=body.email,
            code_hash=hash_code(body.email, code),
            requester_ip=ip,
            expires_at=now + CODE_TTL,
            created_at=now,
        )
    )
    db.flush()
    try:
        sender.send_login_code(body.email, code)
    except EmailSendError:
        db.rollback()
        raise HTTPException(503, "Couldn't send the code, try again") from None
    db.commit()
    return {}


@router.post("/verify")
def verify_code(body: VerifyIn, response: Response, db: DbSession, now: Now) -> UserOut:
    """Check a login code; on a match, sign in (creating the user if new).

    The code row is locked so parallel guesses queue up. A wrong guess counts
    an attempt, and the code is spent after MAX_ATTEMPTS.
    """
    row = db.scalars(
        select(LoginCode)
        .where(
            LoginCode.email == body.email,
            LoginCode.consumed_at.is_(None),
            LoginCode.expires_at > now,
        )
        .order_by(LoginCode.created_at.desc())
        .limit(1)
        .with_for_update()
    ).first()

    if row is None or not codes_match(row.code_hash, body.email, body.code):
        if row is not None:
            row.attempts += 1
            if row.attempts >= MAX_ATTEMPTS:
                row.consumed_at = now
        # Commit before raising, or the counted attempt is rolled back
        db.commit()
        raise HTTPException(400, INVALID_CODE)

    row.consumed_at = now
    user = db.scalars(select(User).where(User.email == body.email)).first()
    if user is None:
        user = User(email=body.email, created_at=now)
        db.add(user)
        db.flush()  # assigns user.id, which both tokens need
    access = issue_access_token(user.id, now)
    refresh = issue_refresh_token(db, user.id, str(uuid.uuid4()), now)
    db.commit()
    set_auth_cookies(response, access, refresh)
    return user


@router.post("/refresh")
def refresh_session(
    response: Response, db: DbSession, now: Now, refresh_token: RefreshCookie = None
) -> UserOut:
    """Rotate the refresh cookie and issue a new access token."""
    if refresh_token is None:
        raise HTTPException(401, "Not signed in")

    result = rotate_refresh_token(db, refresh_token, now)
    # Commit before checking: a rejected token may have revoked its family
    db.commit()
    if result is None:
        raise HTTPException(401, "Not signed in")

    user_id, new_raw = result
    # Its own short transaction (see delete_expired_tokens)
    delete_expired_tokens(db, user_id, now)
    db.commit()

    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(401, "Not signed in")
    set_auth_cookies(response, issue_access_token(user_id, now), new_raw)
    return user


@router.post("/logout", status_code=204)
def logout(
    response: Response, db: DbSession, now: Now, refresh_token: RefreshCookie = None
) -> None:
    """Revoke this sign-in's token family and clear the cookies. Always 204."""
    if refresh_token is not None:
        row = db.scalars(
            select(RefreshToken).where(
                RefreshToken.token_hash == hash_refresh_token(refresh_token)
            )
        ).first()
        if row is not None:
            revoke_family(db, row.family_id, now)
    db.commit()
    clear_auth_cookies(response)


@router.get("/me")
def read_me(user: CurrentUser) -> UserOut:
    """The signed-in user."""
    return user


@router.put("/me")
def update_me(body: DisplayNameIn, user: CurrentUser, db: DbSession) -> UserOut:
    """Set the display name (first time or rename).

    The case-insensitive unique index decides "taken" (409), so concurrent
    requests can't both claim a name.
    """
    user.display_name = body.display_name
    commit_or_raise(db, {DUPLICATE_KEY: (409, "Display name taken")})
    return user
