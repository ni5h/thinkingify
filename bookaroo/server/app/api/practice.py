from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.config import settings
from app.deps import Db
from app.models import School, Student
from app.schemas import PracticeStudentOut

router = APIRouter(prefix="/api/practice", tags=["practice"])


@router.get("/students", response_model=list[PracticeStudentOut])
async def list_practice_students(db: Db):
    """The pretend students for the practice sign-in picker. Only exists in practice mode."""
    if not settings.practice_mode:
        raise HTTPException(status.HTTP_404_NOT_FOUND)
    rows = await db.execute(select(Student).join(School, School.name == Student.school)
        .where(School.is_practice, Student.parent_id.is_(None)).order_by(Student.id))
    return [PracticeStudentOut.model_validate(s) for s in rows.scalars()]
