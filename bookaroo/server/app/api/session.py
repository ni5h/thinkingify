"""Signing in and out, and choosing which child is using Bookaroo."""

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select

from app.accounts import check_with_google, end_session, is_admin, start_session
from app.config import settings
from app.deps import Db, Family, MaybeFamily, SessionToken
from app.helpers import now
from app.models import Parent, ParentSession, School, Student
from app.schemas import AddChildIn, GoogleIn, ParentOut, PickChildIn, SessionOut, StudentOut

router = APIRouter(prefix="/api", tags=["session"])

# Change this whenever the words on the consent box change, so there's a record
# of exactly what each parent agreed to.
CONSENT_VERSION = "2026-12-14"
MOST_CHILDREN = 6


async def _describe(db: Db, family: tuple[Parent, ParentSession] | None) -> SessionOut:
    out = SessionOut(practice_mode=settings.practice_mode, google_client_id=settings.google_client_id)
    if family is None:
        return out
    parent, session = family
    children = (await db.execute(
        select(Student).where(Student.parent_id == parent.id).order_by(Student.created_at, Student.id)
    )).scalars().all()
    out.parent = ParentOut(name=parent.name, email=parent.email, is_admin=is_admin(parent))
    out.children = [StudentOut.model_validate(c) for c in children]
    out.student = next((c for c in out.children if c.id == session.student_id and c.status == "approved"), None)
    return out


@router.get("/session", response_model=SessionOut)
async def who_is_here(db: Db, family: MaybeFamily):
    return await _describe(db, family)


@router.post("/session/google", response_model=SessionOut)
async def sign_in(body: GoogleIn, db: Db, response: Response):
    return await _describe(db, await start_session(db, response, await check_with_google(body.id_token)))


@router.delete("/session", status_code=status.HTTP_204_NO_CONTENT)
async def sign_out(db: Db, response: Response, token: SessionToken = None):
    await end_session(db, response, token)


@router.put("/session/student", response_model=SessionOut)
async def pick_child(body: PickChildIn, db: Db, family: Family):
    parent, session = family
    if body.student_id is not None:
        child = await db.get(Student, body.student_id)
        if child is None or child.parent_id != parent.id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that child.")
        if child.status != "approved":
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"{child.name} hasn't been approved yet.")
    session.student_id = body.student_id
    await db.commit()
    return await _describe(db, family)


@router.get("/family/schools", response_model=list[str])
async def schools(db: Db, _family: Family):
    return (await db.execute(select(School.name).where(School.is_practice.is_(False)).order_by(School.name))).scalars().all()


@router.post("/family/children", response_model=SessionOut, status_code=status.HTTP_201_CREATED)
async def add_child(body: AddChildIn, db: Db, family: Family):
    parent, _ = family
    if not body.consent:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Please tick the box to give your permission.")
    school = await db.get(School, body.school)
    if school is None or school.is_practice:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Please pick a school from the list.")
    # Lock the parent so two quick clicks take turns.
    await db.get(Parent, parent.id, with_for_update=True, populate_existing=True)
    children = (await db.execute(select(Student).where(Student.parent_id == parent.id))).scalars().all()
    if any(c.name.lower() == body.name.lower() for c in children):
        raise HTTPException(status.HTTP_409_CONFLICT, f"You've already added {body.name}.")
    if len(children) >= MOST_CHILDREN:
        raise HTTPException(status.HTTP_409_CONFLICT, f"You can add up to {MOST_CHILDREN} children.")
    db.add(Student(
        name=body.name, school=school.name, class_name=body.class_name, section=body.section, avatar="🦊",
        status="waiting", parent_id=parent.id, consent_at=now(), consent_version=CONSENT_VERSION,
    ))
    await db.commit()
    return await _describe(db, family)
