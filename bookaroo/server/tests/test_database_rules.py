"""The database itself must refuse anything that breaks Bookaroo's rules,
even if a bug in the server code tried to do it."""

import pytest
from sqlalchemy.exc import IntegrityError

from app.models import Exchange, Listing, WishlistItem


async def _refused(db, thing) -> bool:
    db.add(thing)
    try:
        await db.flush()
    except IntegrityError:
        await db.rollback()
        return True
    await db.rollback()
    return False


async def test_cannot_swap_with_yourself(db):
    assert await _refused(db, Exchange(requester_id="s1", owner_id="s1", requested_listing_id="l1",
                                       offered_listing_id="l6", status="pending"))


async def test_cannot_swap_a_book_for_itself(db):
    assert await _refused(db, Exchange(requester_id="s2", owner_id="s1", requested_listing_id="l1",
                                       offered_listing_id="l1", status="pending"))


async def test_only_one_waiting_request_per_book(db):
    db.add(Exchange(id="x1", requester_id="s2", owner_id="s1", requested_listing_id="l1",
                    offered_listing_id="l2", status="pending"))
    await db.flush()
    assert await _refused(db, Exchange(requester_id="s2", owner_id="s1", requested_listing_id="l1",
                                       offered_listing_id="l7", status="pending"))


async def test_a_book_can_only_be_in_one_active_swap(db):
    # l11 (The London Eye Mystery) is already in Aarav and Tara's starting swap.
    assert await _refused(db, Exchange(requester_id="s2", owner_id="s1", requested_listing_id="l11",
                                       offered_listing_id="l2", status="handover_pending"))


async def test_finished_swaps_must_say_when(db):
    assert await _refused(db, Exchange(requester_id="s2", owner_id="s1", requested_listing_id="l1",
                                       offered_listing_id="l2", status="completed"))


@pytest.mark.parametrize("bad", ["lent", "", "AVAILABLE"])
async def test_listing_status_must_be_known(db, bad):
    assert await _refused(db, Listing(book_id="b2", owner_id="s1", status=bad))


async def test_unknown_exchange_status_refused(db):
    assert await _refused(db, Exchange(requester_id="s2", owner_id="s1", requested_listing_id="l1",
                                       offered_listing_id="l2", status="borrowed"))


async def test_no_double_wishes(db):
    assert await _refused(db, WishlistItem(student_id="s2", book_id="b1"))
