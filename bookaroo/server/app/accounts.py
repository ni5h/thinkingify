"""🔑 Real sign-in. A parent signs in with Google, then picks which child is reading.

Thinkingify uses the same Google sign-in, so a parent has one account for both.
The shared link is Google's permanent id for them (google_sub). Bookaroo checks
it with Google directly and never needs Thinkingify's secrets.
"""

import hashlib
import logging
import secrets
from datetime import timedelta

from fastapi import HTTPException, Response, status
from fastapi.concurrency import run_in_threadpool
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.helpers import now
from app.models import Parent, ParentSession, new_id

COOKIE = "bookaroo_session"
STAYS_SIGNED_IN = timedelta(days=30)

_logger = logging.getLogger(__name__)


def _hash(token: str) -> str:
    # Only the hash is stored, so a leaked database can't be used to sign in.
    return hashlib.sha256(token.encode()).hexdigest()


async def check_with_google(token: str) -> dict:
    """Asks Google if this sign-in is real. Returns who it is."""
    try:
        return await run_in_threadpool(
            google_id_token.verify_oauth2_token, token, google_requests.Request(), settings.google_client_id
        )
    except (ValueError, GoogleAuthError) as exc:
        _logger.warning("Google sign-in check failed: %s", exc)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "We couldn't check your Google sign-in. Please try again.") from exc


async def start_session(db: AsyncSession, response: Response, google: dict) -> tuple[Parent, ParentSession]:
    if not google.get("email_verified"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Please use a Google account with a confirmed email.")
    # Insert or update in one step, so a double click can't make two accounts.
    details = {"email": google["email"].lower(), "name": (google.get("name") or google["email"])[:255]}
    parent = (await db.execute(
        insert(Parent).values(id=new_id(), google_sub=google["sub"], **details)
        .on_conflict_do_update(index_elements=[Parent.google_sub], set_=details)
        .returning(Parent).execution_options(populate_existing=True)
    )).scalar_one()

    await db.execute(delete(ParentSession).where(ParentSession.expires_at < now()))
    token = secrets.token_urlsafe(32)
    session = ParentSession(token_hash=_hash(token), parent_id=parent.id, expires_at=now() + STAYS_SIGNED_IN)
    db.add(session)
    await db.commit()
    response.set_cookie(
        COOKIE, token, max_age=int(STAYS_SIGNED_IN.total_seconds()), path="/api",
        httponly=True, secure=settings.secure_cookies, samesite="lax",
    )
    return parent, session


async def find_session(db: AsyncSession, token: str | None) -> tuple[Parent, ParentSession] | None:
    if not token:
        return None
    row = (await db.execute(
        select(Parent, ParentSession).join(ParentSession, ParentSession.parent_id == Parent.id)
        .where(ParentSession.token_hash == _hash(token), ParentSession.expires_at > now())
    )).first()
    return (row[0], row[1]) if row else None


async def end_session(db: AsyncSession, response: Response, token: str | None) -> None:
    if token:
        await db.execute(delete(ParentSession).where(ParentSession.token_hash == _hash(token)))
        await db.commit()
    response.delete_cookie(COOKIE, path="/api", httponly=True, secure=settings.secure_cookies, samesite="lax")


def is_admin(parent: Parent) -> bool:
    return parent.email in settings.admin_email_set
