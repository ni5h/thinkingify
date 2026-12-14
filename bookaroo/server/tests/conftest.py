import os
import pathlib
import subprocess
import sys

# Tests use their own database, so they never touch bookaroo_dev.
os.environ["BOOKAROO_DATABASE_URL"] = "postgresql+asyncpg://bookaroo:bookaroo@localhost:5432/bookaroo_test"
os.environ["BOOKAROO_PRACTICE_MODE"] = "true"
os.environ["BOOKAROO_DB_POOL"] = "false"
os.environ["BOOKAROO_SECURE_COOKIES"] = "false"
os.environ["BOOKAROO_ADMIN_EMAILS"] = "boss@example.com"

import httpx  # noqa: E402
import pytest  # noqa: E402

from app.db import SessionLocal  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import reset_and_seed  # noqa: E402

SERVER = pathlib.Path(__file__).resolve().parents[1]


def pytest_sessionstart(session):
    # Run the REAL migrations against real Postgres, from scratch.
    for step in (["downgrade", "base"], ["upgrade", "head"]):
        subprocess.run([sys.executable, "-m", "alembic", *step], cwd=SERVER, env=os.environ.copy(), check=True, capture_output=True)


@pytest.fixture(autouse=True)
async def seeded():
    async with SessionLocal() as s:
        await reset_and_seed(s)
    yield


@pytest.fixture
async def db():
    async with SessionLocal() as s:
        yield s


@pytest.fixture
async def client():
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as c:
        yield c


def as_student(student_id: str) -> dict[str, str]:
    return {"X-Student-Id": student_id}
