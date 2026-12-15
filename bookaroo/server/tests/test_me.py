"""Adding books, offering them again, wishlists and avatars."""

from tests.conftest import as_student

AARAV, MEHER, TARA, ZOYA = "s1", "s2", "s3", "s5"
CHAMBER = "b4"  # Harry Potter and the Chamber of Secrets: nobody owns it at the start


async def notes(client, who):
    return [n["text"] for n in (await client.get("/api/me/notifications", headers=as_student(who))).json()]


async def wishes(client, who):
    return {w["book"]["id"]: w for w in (await client.get("/api/me/wishlist", headers=as_student(who))).json()}


async def test_me(client):
    me = (await client.get("/api/me", headers=as_student(MEHER))).json()
    assert me["name"] == "Meher" and me["school"] == "Maple Tree School"


async def test_add_a_book(client):
    r = await client.post("/api/me/books", headers=as_student(AARAV), json={"bookId": CHAMBER})
    assert r.status_code == 201 and r.json()["listing"]["status"] == "available"
    offers = (await client.get("/api/books/offers", headers=as_student("s1"))).json()
    assert offers[0]["book"]["id"] == CHAMBER  # newest first
    dup = await client.post("/api/me/books", headers=as_student(AARAV), json={"bookId": CHAMBER})
    assert dup.status_code == 409 and dup.json()["detail"] == "You've already added this book."
    assert (await client.post("/api/me/books", headers=as_student(AARAV), json={"bookId": "nope"})).status_code == 404


async def test_listing_a_wished_book_tells_every_wisher_but_not_the_owner(client):
    for who in (MEHER, ZOYA):
        assert (await client.put(f"/api/me/wishlist/{CHAMBER}", headers=as_student(who))).status_code == 204
    assert (await wishes(client, MEHER))[CHAMBER]["offers"] == []

    await client.post("/api/me/books", headers=as_student(AARAV), json={"bookId": CHAMBER})
    message = "Good news! Harry Potter and the Chamber of Secrets from your wishlist is now up for a swap."
    assert message in await notes(client, MEHER)
    assert message in await notes(client, ZOYA)
    assert message not in await notes(client, AARAV)
    view = (await wishes(client, MEHER))[CHAMBER]
    assert [o["owner"]["name"] for o in view["offers"]] == ["Aarav"] and view["iOwnIt"] is False


async def test_only_the_owner_decides_to_offer_or_stop(client):
    assert (await client.patch("/api/me/books/l1", headers=as_student(TARA), json={"listed": False})).status_code == 403
    assert (await client.patch("/api/me/books/l6", headers=as_student(AARAV), json={"listed": False})).status_code == 409  # in a swap

    pending = await client.post("/api/exchanges", headers=as_student(TARA), json={"requestedListingId": "l1", "offeredListingId": "l8"})
    r = await client.patch("/api/me/books/l1", headers=as_student(AARAV), json={"listed": False})
    assert r.status_code == 200 and r.json()["status"] == "unlisted"
    assert "Sorry, Diary of a Wimpy Kid is no longer up for a swap." in await notes(client, TARA)
    mine = [v for v in (await client.get("/api/me/exchanges", headers=as_student(TARA))).json() if v["exchange"]["id"] == pending.json()["exchange"]["id"]]
    assert mine[0]["exchange"]["status"] == "declined"

    # Meher and Zoya wished for it in the seed, so offering it again tells them (again)
    r = await client.patch("/api/me/books/l1", headers=as_student(AARAV), json={"listed": True})
    assert r.json()["status"] == "available"
    assert "Good news! Diary of a Wimpy Kid from your wishlist is now up for a swap." in await notes(client, MEHER)


async def test_wishlist_rules(client):
    assert (await client.put(f"/api/me/wishlist/{CHAMBER}", headers=as_student(TARA))).status_code == 204
    again = await client.put(f"/api/me/wishlist/{CHAMBER}", headers=as_student(TARA))
    assert again.status_code == 409 and again.json()["detail"] == "That book is already on your wishlist."
    own = await client.put("/api/me/wishlist/b20", headers=as_student(TARA))  # Tara owns The Wild Robot
    assert own.status_code == 409 and own.json()["detail"] == "You already have this book!"
    assert (await client.put("/api/me/wishlist/nope", headers=as_student(TARA))).status_code == 404
    assert (await client.delete(f"/api/me/wishlist/{CHAMBER}", headers=as_student(TARA))).status_code == 204
    assert CHAMBER not in await wishes(client, TARA)


async def test_avatar(client):
    good = {"avatar": "🐼", "avatarColour": "#EBDDFB", "avatarExtra": "👑"}
    r = await client.patch("/api/me/avatar", headers=as_student(AARAV), json=good)
    assert r.status_code == 200 and (r.json()["avatar"], r.json()["avatarExtra"]) == ("🐼", "👑")
    offer = (await client.get("/api/books/offers/l1", headers=as_student("s1"))).json()
    assert offer["owner"]["avatar"] == "🐼" and offer["owner"]["avatarColour"] == "#EBDDFB"

    for bad in ({**good, "avatar": "💀"}, {**good, "avatarColour": "#000000"}, {**good, "avatarExtra": "<script>"}):
        assert (await client.patch("/api/me/avatar", headers=as_student(AARAV), json=bad)).status_code == 422

    r = await client.patch("/api/me/avatar", headers=as_student(AARAV), json={**good, "avatarExtra": ""})
    assert r.json()["avatarExtra"] is None
