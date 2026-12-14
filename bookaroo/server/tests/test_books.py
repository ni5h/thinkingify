from app.config import settings
from tests.conftest import as_student


async def test_health(client):
    r = await client.get("/health")
    assert r.status_code == 200 and r.json()["ok"] is True


async def test_offers_are_available_books_newest_first(client):
    r = await client.get("/api/books/offers", headers=as_student("s1"))
    offers = r.json()
    assert r.status_code == 200
    assert len(offers) == 12  # 18 copies on the shelf, 6 reserved in the starting swaps
    assert offers[0]["book"]["title"] == "Diary of a Wimpy Kid"
    assert all(o["listing"]["status"] == "available" for o in offers)


async def test_offer_shape_matches_the_app_and_hides_private_details(client):
    offer = (await client.get("/api/books/offers", headers=as_student("s1"))).json()[0]
    assert set(offer) == {"listing", "book", "owner"}
    assert {"bookId", "ownerId", "status"} <= set(offer["listing"])
    assert offer["owner"]["className"] == "4"
    assert "school" not in offer["owner"] and "status" not in offer["owner"]


async def test_popular_is_most_wanted_first(client):
    popular = (await client.get("/api/books/popular", headers=as_student("s1"))).json()
    ids = [o["book"]["id"] for o in popular]
    assert set(ids[:3]) == {"b1", "b3", "b18"}  # each wished for by two students
    assert set(ids) <= {"b1", "b3", "b18", "b20", "b5", "b23"}


async def test_get_one_offer(client):
    r = await client.get("/api/books/offers/l1", headers=as_student("s1"))
    assert r.status_code == 200 and r.json()["owner"]["name"] == "Aarav"
    assert (await client.get("/api/books/offers/nope", headers=as_student("s1"))).status_code == 404


async def test_catalogue_search(client):
    titles = [b["title"] for b in (await client.get("/api/books/catalogue", params={"title": "DIARY"}, headers=as_student("s1"))).json()]
    assert titles == ["Diary of a Wimpy Kid", "Diary of a Wimpy Kid: Rodrick Rules"]
    assert (await client.get("/api/books/catalogue", params={"title": "  "}, headers=as_student("s1"))).json() == []
    assert (await client.get("/api/books/catalogue", params={"title": "%"}, headers=as_student("s1"))).json() == []


async def test_practice_students_only_in_practice_mode(client, monkeypatch):
    students = (await client.get("/api/practice/students")).json()
    assert len(students) == 6 and {"school", "status"} <= set(students[0])
    monkeypatch.setattr(settings, "practice_mode", False)
    assert (await client.get("/api/practice/students")).status_code == 404


async def test_my_books_needs_an_approved_student(client, monkeypatch):
    assert (await client.get("/api/me/books")).status_code == 401
    assert (await client.get("/api/me/books", headers=as_student("nobody"))).status_code == 401
    assert (await client.get("/api/me/books", headers=as_student("s6"))).status_code == 403

    mine = (await client.get("/api/me/books", headers=as_student("s1"))).json()
    assert sorted(o["book"]["id"] for o in mine) == ["b1", "b12", "b16", "b6"]

    monkeypatch.setattr(settings, "practice_mode", False)
    assert (await client.get("/api/me/books", headers=as_student("s1"))).status_code == 401
