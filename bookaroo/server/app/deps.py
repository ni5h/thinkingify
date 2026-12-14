from typing import Annotated

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.db import get_db
from app.models import Student

Db = Annotated[AsyncSession, Depends(get_db)]


async def current_student(db: Db, x_student_id: Annotated[str | None, Header()] = None) -> Student:
    """Who is using Bookaroo right now.

    Practice mode only: the app says which pretend student it is with an
    X-Student-Id header. This is NOT real sign-in. Anyone could send any id, so
    it must stay off anywhere real students use Bookaroo.
    """
    if not settings.practice_mode:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Real sign-in isn't built yet.")
    student = await db.get(Student, x_student_id) if x_student_id else None
    if student is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Please sign in.")
    if student.status != "approved":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Your school hasn't said yes yet.")
    return student


Me = Annotated[Student, Depends(current_student)]
