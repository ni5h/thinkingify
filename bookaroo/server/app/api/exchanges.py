from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError

from app.deps import Db, Me
from app.helpers import (
    close_requests_for,
    confirmed_by,
    lock_listings,
    name_of,
    notify,
    now,
    title_of,
    views_for,
)
from app.models import Exchange, ExchangeConfirmation, Student
from app.rules import allowed_actions, request_problem
from app.schemas import ActionIn, ExchangeViewOut, LeaderboardRowOut, PublicStudentOut, RequestIn

router = APIRouter(prefix="/api", tags=["exchanges"])

ALREADY_ASKED = "You have already asked for this book."


def _conflict(message: str) -> HTTPException:
    return HTTPException(status.HTTP_409_CONFLICT, message)


@router.get("/me/exchanges", response_model=list[ExchangeViewOut])
async def my_exchanges(db: Db, me: Me):
    rows = await db.execute(
        select(Exchange)
        .where(or_(Exchange.requester_id == me.id, Exchange.owner_id == me.id))
        .order_by(Exchange.created_at.desc(), Exchange.id.desc())
    )
    return await views_for(db, list(rows.scalars()))


@router.post("/exchanges", response_model=ExchangeViewOut, status_code=status.HTTP_201_CREATED)
async def request_exchange(body: RequestIn, db: Db, me: Me):
    listings = await lock_listings(db, [body.requested_listing_id, body.offered_listing_id])
    requested = listings.get(body.requested_listing_id)
    offered = listings.get(body.offered_listing_id)
    already = await db.scalar(
        select(func.count()).where(
            Exchange.status == "pending",
            Exchange.requester_id == me.id,
            Exchange.requested_listing_id == body.requested_listing_id,
        )
    )
    owner = await db.get(Student, requested.owner_id) if requested else None
    if owner and (owner.school != me.school or owner.status != "approved"):
        requested = None  # as far as this student knows, it doesn't exist
    problem = request_problem(requested, offered, me.id, bool(already))
    if problem:
        raise _conflict(problem)

    exchange = Exchange(
        requester_id=me.id,
        owner_id=requested.owner_id,
        requested_listing_id=requested.id,
        offered_listing_id=offered.id,
        status="pending",
        created_at=now(),
    )
    db.add(exchange)
    notify(db, requested.owner_id, f"{me.name} sent you a swap request for {await title_of(db, requested)}.")
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise _conflict(ALREADY_ASKED) from None
    return (await views_for(db, [exchange]))[0]


@router.post("/exchanges/{exchange_id}/actions", response_model=ExchangeViewOut)
async def act(exchange_id: str, body: ActionIn, db: Db, me: Me):
    first_look = await db.get(Exchange, exchange_id)
    if first_look is None or me.id not in (first_look.requester_id, first_look.owner_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that swap.")

    # Lock the two books first, then the swap, so clicks happen one at a time.
    listings = await lock_listings(db, [first_look.requested_listing_id, first_look.offered_listing_id])
    exchange = (await db.execute(
        select(Exchange).where(Exchange.id == exchange_id).with_for_update().execution_options(populate_existing=True)
    )).scalar_one()
    requested = listings[exchange.requested_listing_id]
    offered = listings[exchange.offered_listing_id]
    confirmations = await confirmed_by(db, exchange.id)

    action = body.action
    if action not in allowed_actions(exchange, confirmations, me.id):
        raise _conflict("You can't do that right now.")

    other_id = exchange.requester_id if me.id == exchange.owner_id else exchange.owner_id
    other = await name_of(db, other_id)
    wanted = await title_of(db, requested)

    if action == "accept":
        still_free = (
            requested.status == "available" and offered.status == "available"
            and requested.owner_id == exchange.owner_id and offered.owner_id == exchange.requester_id
        )
        if not still_free:
            raise _conflict("One of these books is not available any more.")
        requested.status = "reserved"
        offered.status = "reserved"
        exchange.status = "handover_pending"
        # Neo's rule: everyone else waiting for these books gets a kind message.
        await close_requests_for(
            db, [requested.id, offered.id], exchange.id, {exchange.owner_id, exchange.requester_id},
            lambda title: f"Sorry, {title} just got swapped!",
        )
        notify(db, other_id, f"{me.name} said yes to swapping {wanted}! Meet at a place your school has said is OK.")
        notify(db, me.id, f"You said yes to {other}. Meet at a place your school has said is OK.")

    elif action == "decline":
        exchange.status = "declined"
        exchange.closed_note = f"{me.name} said no thanks this time."
        notify(db, other_id, f"{me.name} said no thanks to swapping {wanted}.")
        notify(db, me.id, f"You said no thanks to {other}.")

    elif action == "withdraw":
        exchange.status = "withdrawn"
        exchange.closed_note = f"{me.name} took this request back."
        notify(db, other_id, f"{me.name} took back their request for {wanted}.")

    elif action == "confirm":
        db.add(ExchangeConfirmation(exchange_id=exchange.id, student_id=me.id, confirmed_at=now()))
        if len(confirmations | {me.id}) == 2:
            # ⭐ Both books change owner together, in this one database transaction.
            # If anything fails, neither moves.
            requested.owner_id = exchange.requester_id
            offered.owner_id = exchange.owner_id
            for book in (requested, offered):
                book.status = "unlisted"  # the new owner chooses if and when to offer it again
                book.received_in_exchange = exchange.id
            exchange.status = "completed"
            exchange.completed_at = now()
            notify(db, me.id, f"Swap complete with {other}! Enjoy your new book.")
            notify(db, other_id, f"Swap complete with {me.name}! Enjoy your new book.")
        else:
            exchange.status = "awaiting_confirmation"
            notify(db, other_id, f"{me.name} got their book. Did you get yours? Please confirm.")

    elif action == "ask-cancel":
        exchange.cancel_requested_by = me.id
        notify(db, other_id, f"{me.name} asked to cancel your swap.")

    elif action == "agree-cancel":
        requested.status = "available"
        offered.status = "available"
        exchange.status = "cancelled"
        exchange.cancel_requested_by = None
        exchange.closed_note = "You both agreed to cancel. Nobody swapped any books."
        notify(db, other_id, f"{me.name} agreed to cancel. Your books are available again.")
        notify(db, me.id, f"You cancelled the swap with {other}. Your books are available again.")

    elif action == "keep-going":
        exchange.cancel_requested_by = None
        notify(db, other_id, f"{me.name} wants to keep the swap going.")

    elif action == "report":
        exchange.status = "disputed"
        exchange.cancel_requested_by = None
        notify(db, other_id, f"{me.name} reported a problem with your swap. A teacher will help.")
        notify(db, me.id, "Thanks for telling us. A teacher will help with this swap.")

    await db.commit()
    return (await views_for(db, [exchange]))[0]


@router.get("/leaderboard", response_model=list[LeaderboardRowOut])
async def leaderboard(db: Db, me: Me):
    """Counts finished swaps only. Just listing books doesn't get you on the board."""
    swaps = func.count(Exchange.id)
    rows = await db.execute(
        select(Student, swaps)
        .join(Exchange, or_(Exchange.requester_id == Student.id, Exchange.owner_id == Student.id))
        .where(Exchange.status == "completed", Student.school == me.school, Student.status == "approved")
        .group_by(Student.id)
        .order_by(swaps.desc(), Student.name)
    )
    return [LeaderboardRowOut(student=PublicStudentOut.model_validate(s), swaps=n) for s, n in rows.all()]
