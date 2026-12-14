"""Real sign-in: families, consent, approval, and keeping schools apart."""

from datetime import timedelta

import httpx
import pytest
from sqlalchemy import select, text, update
from sqlalchemy.exc import IntegrityError

from app.api import session as session_api
from app.config import settings
from app.helpers import now
from app.main import app
from app.models import ParentSession, School, Student
from tests.conftest import as_student

CHILD = {"name": "Ira", "school": "Hill School", "className": "4", "section": "A", "consent": True}


@pytest.fixture(autouse=True)
async def fake_google(monkeypatch, db):
    """Pretends to be Google: the token "ann" signs in ann@example.com."""
    async def check(token: str) -> dict:
        return {"sub": f"g-{token}", "email": f"{token}@example.com", "name": token.title(), "email_verified": token != "unverified"}
    monkeypatch.setattr(session_api, "check_with_google", check)
    db.add_all([School(name="Hill School", is_practice=False), School(name="Lake School", is_practice=False)])
    await db.commit()


@pytest.fixture
async def browser():
    """Makes separate browsers, each with its own cookies."""
    opened = []

    async def open_one(who: str | None = None) -> httpx.AsyncClient:
        c = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test")
        opened.append(c)
        if who:
            assert (await c.post("/api/session/google", json={"idToken": who})).status_code == 200
        return c

    yield open_one
    for c in opened:
        await c.aclose()


async def join(browser, who: str, **details) -> tuple[httpx.AsyncClient, str]:
    """A family signs in, adds a child, gets approved, and the child starts using Bookaroo."""
    family = await browser(who)
    child = (await family.post("/api/family/children", json=CHILD | details)).json()["children"][-1]
    boss = await browser("boss")
    assert (await boss.patch(f"/api/admin/children/{child['id']}", json={"status": "approved"})).status_code == 200
    assert (await family.put("/api/session/student", json={"studentId": child["id"]})).status_code == 200
    return family, child["id"]


async def test_signing_in_and_out(browser):
    b = await browser()
    assert (await b.get("/api/session")).json()["parent"] is None
    r = await b.post("/api/session/google", json={"idToken": "ann"})
    assert r.json()["parent"] == {"name": "Ann", "email": "ann@example.com", "isAdmin": False}
    cookie = r.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie
    old = dict(b.cookies)
    assert (await b.delete("/api/session")).status_code == 204
    assert (await b.get("/api/session")).json()["parent"] is None
    # The old cookie is dead, not just forgotten by the browser.
    replay = await browser()
    replay.cookies.update(old)
    assert (await replay.get("/api/session")).json()["parent"] is None


async def test_cookie_is_https_only_by_default(browser, monkeypatch):
    assert type(settings).model_fields["secure_cookies"].default is True
    monkeypatch.setattr(settings, "secure_cookies", True)
    r = await (await browser()).post("/api/session/google", json={"idToken": "ann"})
    assert "secure" in r.headers["set-cookie"].lower()


async def test_unverified_email_is_refused(browser):
    assert (await (await browser()).post("/api/session/google", json={"idToken": "unverified"})).status_code == 403


async def test_a_bad_google_token_is_refused(browser, monkeypatch):
    from app import accounts
    monkeypatch.setattr(session_api, "check_with_google", accounts.check_with_google)
    def nope(*_):
        raise ValueError("bad")
    monkeypatch.setattr(accounts.google_id_token, "verify_oauth2_token", nope)
    assert (await (await browser()).post("/api/session/google", json={"idToken": "x"})).status_code == 401


async def test_expired_session(browser, db):
    b = await browser("ann")
    await db.execute(update(ParentSession).values(expires_at=now() - timedelta(minutes=1)))
    await db.commit()
    assert (await b.get("/api/family/schools")).status_code == 401


async def test_child_needs_consent_and_a_listed_school(browser, db):
    b = await browser("ann")
    assert (await b.get("/api/family/schools")).json() == ["Hill School", "Lake School"]  # not the practice school
    for bad in ({"consent": False}, {"school": "Maple Tree School"}, {"school": "Made Up"}):
        assert (await b.post("/api/family/children", json=CHILD | bad)).status_code == 400
    assert (await b.post("/api/family/children", json=CHILD | {"name": "  "})).status_code == 422
    r = await b.post("/api/family/children", json=CHILD)
    assert r.status_code == 201 and r.json()["children"][0]["status"] == "waiting"
    assert (await b.post("/api/family/children", json=CHILD | {"name": "ira"})).status_code == 409
    saved = (await db.execute(select(Student).where(Student.name == "Ira"))).scalar_one()
    assert saved.consent_at and saved.consent_version


async def test_database_refuses_a_real_child_without_consent(browser, db):
    await browser("ann")
    with pytest.raises(IntegrityError):
        await db.execute(text(
            "insert into bookaroo.students (id,name,school,class_name,section,avatar,status,parent_id) "
            "select 'x','X','Hill School','4','A','🦊','waiting',id from bookaroo.parents limit 1"
        ))


async def test_child_waits_for_approval(browser):
    b = await browser("ann")
    child = (await b.post("/api/family/children", json=CHILD)).json()["children"][0]
    assert (await b.put("/api/session/student", json={"studentId": child["id"]})).status_code == 403
    assert (await b.get("/api/me")).status_code == 401


async def test_losing_approval_locks_the_child_out_at_once(browser):
    family, child = await join(browser, "ann")
    assert (await family.get("/api/me")).json()["name"] == "Ira"
    await (await browser("boss")).patch(f"/api/admin/children/{child}", json={"status": "declined"})
    assert (await family.get("/api/me")).status_code == 403
    assert (await family.get("/api/session")).json()["student"] is None


async def test_cannot_use_another_familys_child(browser):
    _, child = await join(browser, "ann")
    assert (await (await browser("bob")).put("/api/session/student", json={"studentId": child})).status_code == 404


async def test_practice_header_never_reaches_a_real_child(browser):
    _, child = await join(browser, "ann")
    stranger = await browser()
    assert (await stranger.get("/api/me", headers=as_student(child))).status_code == 401
    assert (await stranger.get("/api/me", headers=as_student("s1"))).status_code == 200
    assert child not in [s["id"] for s in (await stranger.get("/api/practice/students")).json()]


async def test_only_the_admin_can_approve(browser):
    family, child = await join(browser, "ann")
    stranger = await browser()
    for who, code in ((family, 403), (stranger, 401)):
        assert (await who.get("/api/admin")).status_code == code
        assert (await who.post("/api/admin/schools", json={"name": "X"})).status_code == code
        assert (await who.patch(f"/api/admin/children/{child}", json={"status": "approved"})).status_code == code
    boss = await browser("boss")
    assert (await boss.get("/api/admin")).json()["children"][0]["parentEmail"] == "ann@example.com"
    assert (await boss.post("/api/admin/schools", json={"name": "hill school"})).status_code == 409
    assert "New School" in (await boss.post("/api/admin/schools", json={"name": "New School"})).json()["schools"]
    assert (await boss.patch("/api/admin/children/s6", json={"status": "approved"})).status_code == 404


async def test_book_pages_need_sign_in(browser):
    b = await browser()
    for path in ("offers", "popular", "offers/l1", "catalogue?title=holes"):
        assert (await b.get(f"/api/books/{path}")).status_code == 401


async def test_schools_never_see_each_other(browser):
    ira, _ = await join(browser, "ann")
    dev, _ = await join(browser, "bob", name="Dev")
    lake, _ = await join(browser, "cat", name="Lily", school="Lake School")
    await lake.put("/api/me/wishlist/b2")
    listing = (await ira.post("/api/me/books", json={"bookId": "b2"})).json()["listing"]["id"]
    mine = (await lake.post("/api/me/books", json={"bookId": "b4"})).json()["listing"]["id"]

    assert [o["listing"]["id"] for o in (await dev.get("/api/books/offers")).json()] == [listing]
    assert [o["listing"]["id"] for o in (await lake.get("/api/books/offers")).json()] == [mine]
    assert (await lake.get(f"/api/books/offers/{listing}")).status_code == 404
    assert (await lake.get("/api/me/wishlist")).json()[0]["offers"] == []
    assert (await lake.get("/api/me/notifications")).json() == []
    r = await lake.post("/api/exchanges", json={"requestedListingId": listing, "offeredListingId": mine})
    assert r.status_code == 409 and r.json()["detail"] == "That book is not up for a swap right now."


async def test_classmates_can_swap(browser):
    ira, _ = await join(browser, "ann")
    dev, _ = await join(browser, "bob", name="Dev")
    a = (await ira.post("/api/me/books", json={"bookId": "b2"})).json()["listing"]["id"]
    b = (await dev.post("/api/me/books", json={"bookId": "b4"})).json()["listing"]["id"]
    swap = (await dev.post("/api/exchanges", json={"requestedListingId": a, "offeredListingId": b})).json()["exchange"]["id"]
    for who, action in ((ira, "accept"), (ira, "confirm"), (dev, "confirm")):
        assert (await who.post(f"/api/exchanges/{swap}/actions", json={"action": action})).status_code == 200
    board = (await ira.get("/api/leaderboard")).json()
    assert {row["student"]["name"] for row in board} == {"Ira", "Dev"}
    assert "school" not in board[0]["student"]
