"""For the grown-up in charge: choose the schools and approve each child."""

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.deps import Admin, Db
from app.models import Parent, School, Student
from app.schemas import AddSchoolIn, AdminChildOut, AdminOut, SetChildStatusIn, StudentOut

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("", response_model=AdminOut)
async def overview(db: Db, _admin: Admin):
    schools = (await db.execute(select(School.name).where(School.is_practice.is_(False)).order_by(School.name))).scalars().all()
    rows = await db.execute(
        select(Student, Parent).join(Parent, Parent.id == Student.parent_id).order_by(Student.created_at.desc(), Student.id)
    )
    children = [
        AdminChildOut(child=StudentOut.model_validate(s), parent_name=p.name, parent_email=p.email) for s, p in rows.all()
    ]
    return AdminOut(schools=list(schools), children=children)


@router.post("/schools", response_model=AdminOut, status_code=status.HTTP_201_CREATED)
async def add_school(body: AddSchoolIn, db: Db, admin: Admin):
    existing = (await db.execute(select(School.name))).scalars().all()
    if body.name.lower() in (name.lower() for name in existing):
        raise HTTPException(status.HTTP_409_CONFLICT, "That school is already on the list.")
    db.add(School(name=body.name, is_practice=False))
    await db.commit()
    return await overview(db, admin)


@router.patch("/children/{student_id}", response_model=AdminOut)
async def set_child_status(student_id: str, body: SetChildStatusIn, db: Db, admin: Admin):
    child = await db.get(Student, student_id)
    if child is None or child.parent_id is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that child.")
    child.status = body.status
    await db.commit()
    return await overview(db, admin)
