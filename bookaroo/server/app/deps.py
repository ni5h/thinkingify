from typing import Annotated

from fastapi import Cookie, Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.accounts import COOKIE, find_session, is_admin
from app.config import settings
from app.db import get_db
from app.models import Parent, ParentSession, School, Student

Db = Annotated[AsyncSession, Depends(get_db)]
SessionToken = Annotated[str | None, Cookie(alias=COOKIE)]


async def maybe_family(db: Db, token: SessionToken = None) -> tuple[Parent, ParentSession] | None:
    return await find_session(db, token)


MaybeFamily = Annotated[tuple[Parent, ParentSession] | None, Depends(maybe_family)]


async def current_family(family: MaybeFamily) -> tuple[Parent, ParentSession]:
    if family is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please sign in.")
    return family


Family = Annotated[tuple[Parent, ParentSession], Depends(current_family)]


async def current_admin(family: Family) -> Parent:
    if not is_admin(family[0]):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only Bookaroo's grown-up in charge can do that.")
    return family[0]


Admin = Annotated[Parent, Depends(current_admin)]


async def _practice_student(db: AsyncSession, student_id: str | None) -> Student | None:
    """Practice mode trusts the app's word for who is using it, so it only ever
    works for pretend students. A real child can never be reached this way."""
    if not settings.practice_mode or not student_id:
        return None
    student = await db.get(Student, student_id)
    if student is None or student.parent_id is not None:
        return None
    school = await db.get(School, student.school)
    return student if school and school.is_practice else None


async def current_student(
    db: Db, family: MaybeFamily, x_student_id: Annotated[str | None, Header()] = None
) -> Student:
    """Which child is using Bookaroo right now."""
    student = await _practice_student(db, x_student_id)
    if student is None and family and family[1].student_id:
        student = await db.get(Student, family[1].student_id)
        if student and student.parent_id != family[0].id:
            student = None
    if student is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please sign in.")
    if student.status != "approved":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Your school hasn't said yes yet.")
    return student


Me = Annotated[Student, Depends(current_student)]
