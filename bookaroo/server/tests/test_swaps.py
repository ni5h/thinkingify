"""The whole swap, through the server, against real Postgres.

Seed reminder: Aarav s1 owns l1 Diary of a Wimpy Kid, l6 Lightning Thief*, l11 London Eye*,
l16 Charlie. Meher s2: l2 Philosopher's Stone, l7 Charlotte's Web*, l12 BFG, l17 Holes.
Tara s3: l3 Wild Robot, l8 Dog Man, l13 George's Key, l18 Swami*. Rohan s4: l4 Matilda,
l9 Treasure Island, l14 Five on a Treasure Island*. Zoya s5: l5 Old Clock*, l10 Wonder, l15 Jungle Book.
(* = reserved in a starting swap: e1 Aarav<->Tara, e2 Meher<->Rohan, e3 Aarav<->Zoya)
"""

import asyncio

from tests.conftest import as_student

AARAV, MEHER, TARA, ROHAN, ZOYA, ZORAVAR = "s1", "s2", "s3", "s4", "s5", "s6"


async def ask(client, who, wanted, offered):
    return await client.post("/api/exchanges", headers=as_student(who),
                             json={"requestedListingId": wanted, "offeredListingId": offered})


async def act(client, who, exchange_id, action):
    return await client.post(f"/api/exchanges/{exchange_id}/actions", headers=as_student(who), json={"action": action})


async def listing(client, listing_id):
    return (await client.get(f"/api/books/offers/{listing_id}", headers=as_student("s1"))).json()


async def notes(client, who):
    return [n["text"] for n in (await client.get("/api/me/notifications", headers=as_student(who))).json()]


async def shelf(client, who):
    return {o["book"]["title"]: o["listing"] for o in (await client.get("/api/me/books", headers=as_student(who))).json()}


# --- asking ---------------------------------------------------------------

async def test_ask_for_a_swap(client):
    r = await ask(client, TARA, "l1", "l8")
    assert r.status_code == 201
    view = r.json()
    assert view["exchange"]["status"] == "pending"
    assert view["requestedBook"]["title"] == "Diary of a Wimpy Kid" and view["offeredBook"]["title"] == "Dog Man"
    assert view["owner"]["name"] == "Aarav"
    assert "Tara sent you a swap request for Diary of a Wimpy Kid." in await notes(client, AARAV)
    assert (await listing(client, "l1"))["listing"]["status"] == "available"  # asking doesn't lock the book


async def test_asking_rules(client):
    assert (await ask(client, AARAV, "l1", "l16")).json()["detail"] == "You can't swap with yourself!"
    assert (await ask(client, TARA, "l1", "l2")).json()["detail"] == "You can only offer a book you own."
    assert (await ask(client, TARA, "l6", "l8")).json()["detail"] == "That book is not up for a swap right now."
    assert (await ask(client, TARA, "l1", "l18")).json()["detail"] == "That book of yours is not up for a swap right now."
    assert (await ask(client, TARA, "nope", "l8")).status_code == 409
    assert (await ask(client, TARA, "l1", "l8")).status_code == 201
    again = await ask(client, TARA, "l1", "l3")
    assert again.status_code == 409 and again.json()["detail"] == "You have already asked for this book."


async def test_must_be_signed_in_and_approved(client):
    assert (await client.post("/api/exchanges", json={"requestedListingId": "l1", "offeredListingId": "l8"})).status_code == 401
    assert (await ask(client, ZORAVAR, "l1", "l8")).status_code == 403


# --- the owner answers ----------------------------------------------------

async def test_accept_reserves_both_and_closes_other_requests_kindly(client):
    tara = (await ask(client, TARA, "l1", "l8")).json()["exchange"]["id"]
    meher = (await ask(client, MEHER, "l1", "l17")).json()["exchange"]["id"]

    r = await act(client, AARAV, tara, "accept")
    assert r.status_code == 200 and r.json()["exchange"]["status"] == "handover_pending"
    assert (await listing(client, "l1"))["listing"]["status"] == "reserved"
    assert (await listing(client, "l8"))["listing"]["status"] == "reserved"

    # Neo's rule
    closed = [v for v in (await client.get("/api/me/exchanges", headers=as_student(MEHER))).json() if v["exchange"]["id"] == meher][0]
    assert closed["exchange"]["status"] == "declined"
    assert closed["exchange"]["closedNote"] == "Sorry, Diary of a Wimpy Kid just got swapped!"
    assert "Sorry, Diary of a Wimpy Kid just got swapped!" in await notes(client, MEHER)
    assert (await listing(client, "l17"))["listing"]["status"] == "available"  # Meher's Holes is free again
    assert any("Aarav said yes" in n for n in await notes(client, TARA))


async def test_only_the_owner_can_accept_and_strangers_cannot_see(client):
    ex = (await ask(client, TARA, "l1", "l8")).json()["exchange"]["id"]
    assert (await act(client, TARA, ex, "accept")).status_code == 409
    assert (await act(client, MEHER, ex, "accept")).status_code == 404


async def test_decline(client):
    ex = (await ask(client, ZOYA, "l4", "l10")).json()["exchange"]["id"]
    r = await act(client, ROHAN, ex, "decline")
    assert r.json()["exchange"]["status"] == "declined"
    assert (await listing(client, "l4"))["listing"]["status"] == "available"
    assert "Rohan said no thanks to swapping Matilda." in await notes(client, ZOYA)


async def test_take_back(client):
    ex = (await ask(client, ROHAN, "l1", "l9")).json()["exchange"]["id"]
    assert (await act(client, AARAV, ex, "withdraw")).status_code == 409  # only the asker can take back
    r = await act(client, ROHAN, ex, "withdraw")
    assert r.json()["exchange"]["status"] == "withdrawn"
    assert (await act(client, AARAV, ex, "accept")).status_code == 409  # too late now


# --- confirming and the atomic swap ---------------------------------------

async def test_one_confirmation_moves_nothing_two_move_both_together(client):
    ex = (await ask(client, TARA, "l1", "l8")).json()["exchange"]["id"]
    await act(client, AARAV, ex, "accept")

    r = await act(client, TARA, ex, "confirm")
    assert r.json()["exchange"]["status"] == "awaiting_confirmation"
    assert r.json()["exchange"]["confirmedBy"] == [TARA]
    assert (await listing(client, "l1"))["owner"]["name"] == "Aarav"
    assert (await listing(client, "l8"))["owner"]["name"] == "Tara"
    assert (await act(client, TARA, ex, "confirm")).status_code == 409  # can't confirm twice
    assert (await act(client, TARA, ex, "ask-cancel")).status_code == 409  # can't cancel after a confirmation

    r = await act(client, AARAV, ex, "confirm")
    done = r.json()["exchange"]
    assert done["status"] == "completed" and done["completedAt"]
    wimpy, dogman = await listing(client, "l1"), await listing(client, "l8")
    assert wimpy["owner"]["name"] == "Tara" and dogman["owner"]["name"] == "Aarav"
    # Received books are NOT automatically offered again
    assert wimpy["listing"]["status"] == dogman["listing"]["status"] == "unlisted"
    assert wimpy["listing"]["receivedInExchange"] == ex

    assert "Dog Man" in await shelf(client, AARAV) and "Diary of a Wimpy Kid" not in await shelf(client, AARAV)
    board = (await client.get("/api/leaderboard", headers=as_student(AARAV))).json()
    assert {(row["student"]["name"], row["swaps"]) for row in board} == {("Aarav", 1), ("Tara", 1)}


async def test_starting_swap_can_be_finished(client):
    await act(client, TARA, "e1", "confirm")
    r = await act(client, AARAV, "e1", "confirm")
    assert r.json()["exchange"]["status"] == "completed"
    assert "Swami and Friends" in await shelf(client, AARAV)


async def test_two_owners_clicking_at_once_cannot_double_promise_a_book(client):
    """Tara offers Dog Man to two owners. Both say yes at the same moment.
    Only one can win; the other request is closed kindly."""
    to_aarav = (await ask(client, TARA, "l1", "l8")).json()["exchange"]["id"]
    to_meher = (await ask(client, TARA, "l2", "l8")).json()["exchange"]["id"]
    a, b = await asyncio.gather(act(client, AARAV, to_aarav, "accept"), act(client, MEHER, to_meher, "accept"))
    assert sorted([a.status_code, b.status_code]) == [200, 409]
    statuses = {v["exchange"]["id"]: v["exchange"]["status"] for v in (await client.get("/api/me/exchanges", headers=as_student(TARA))).json()}
    assert sorted([statuses[to_aarav], statuses[to_meher]]) == ["declined", "handover_pending"]


async def test_both_confirming_at_once_still_completes_once(client):
    ex = (await ask(client, TARA, "l1", "l8")).json()["exchange"]["id"]
    await act(client, AARAV, ex, "accept")
    a, b = await asyncio.gather(act(client, AARAV, ex, "confirm"), act(client, TARA, ex, "confirm"))
    assert {a.status_code, b.status_code} == {200}
    assert (await listing(client, "l1"))["owner"]["name"] == "Tara"
    assert (await listing(client, "l8"))["owner"]["name"] == "Aarav"


# --- cancelling and reporting ---------------------------------------------

async def test_cancel_needs_both(client):
    ex = (await ask(client, ZOYA, "l12", "l10")).json()["exchange"]["id"]
    await act(client, MEHER, ex, "accept")
    r = await act(client, MEHER, ex, "ask-cancel")
    assert r.json()["exchange"]["cancelRequestedBy"] == MEHER
    assert (await act(client, MEHER, ex, "agree-cancel")).status_code == 409  # can't finish it alone
    assert (await listing(client, "l12"))["listing"]["status"] == "reserved"
    r = await act(client, ZOYA, ex, "agree-cancel")
    assert r.json()["exchange"]["status"] == "cancelled"
    assert (await listing(client, "l12"))["listing"]["status"] == "available"
    assert (await listing(client, "l10"))["listing"]["status"] == "available"
    assert (await listing(client, "l12"))["owner"]["name"] == "Meher"


async def test_keep_going_after_ask_to_cancel(client):
    ex = (await ask(client, ZOYA, "l12", "l10")).json()["exchange"]["id"]
    await act(client, MEHER, ex, "accept")
    await act(client, MEHER, ex, "ask-cancel")
    r = await act(client, ZOYA, ex, "keep-going")
    assert r.json()["exchange"]["cancelRequestedBy"] is None
    assert (await act(client, ZOYA, ex, "confirm")).status_code == 200


async def test_report_hands_it_to_a_teacher(client):
    ex = (await ask(client, ZOYA, "l16", "l10")).json()["exchange"]["id"]
    await act(client, AARAV, ex, "accept")
    r = await act(client, AARAV, ex, "report")
    assert r.json()["exchange"]["status"] == "disputed"
    for action in ("confirm", "ask-cancel", "agree-cancel"):
        assert (await act(client, ZOYA, ex, action)).status_code == 409
    assert (await listing(client, "l16"))["listing"]["status"] == "reserved"
