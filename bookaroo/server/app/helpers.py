"""Shared helpers: notifications, closing requests kindly, and building views."""

from collections.abc import Callable, Iterable
from datetime import UTC, datetime

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Book, Exchange, ExchangeConfirmation, Listing, Notification, Student, WishlistItem
from app.schemas import BookOut, ExchangeOut, ExchangeViewOut, ListingOut, OfferOut, PublicStudentOut


def now() -> datetime:
    return datetime.now(UTC)


async def title_of(db: AsyncSession, listing: Listing) -> str:
    book = await db.get(Book, listing.book_id)
    return book.title if book else "That book"


async def name_of(db: AsyncSession, student_id: str) -> str:
    student = await db.get(Student, student_id)
    return student.name if student else "Someone"


def notify(db: AsyncSession, recipient_id: str, text: str) -> None:
    db.add(Notification(recipient_id=recipient_id, text=text, created_at=now()))


async def lock_listings(db: AsyncSession, ids: Iterable[str]) -> dict[str, Listing]:
    """Lock these copies so nobody else can change them until we finish.
    Always lock copies first, in id order, so two students clicking at once take
    turns instead of getting stuck waiting for each other."""
    wanted = sorted(set(ids))
    rows = await db.execute(select(Listing).where(Listing.id.in_(wanted)).order_by(Listing.id).with_for_update().execution_options(populate_existing=True))
    return {listing.id: listing for listing in rows.scalars()}


async def close_requests_for(
    db: AsyncSession,
    listing_ids: list[str],
    keep_open_id: str | None,
    people_to_skip: set[str],
    message: Callable[[str], str],
) -> None:
    """Closes every waiting request involving these copies, with a kind message (Neo's rule)."""
    rows = await db.execute(
        select(Exchange)
        .where(
            Exchange.status == "pending",
            or_(Exchange.requested_listing_id.in_(listing_ids), Exchange.offered_listing_id.in_(listing_ids)),
        )
        .order_by(Exchange.id)
        .with_for_update()
        .execution_options(populate_existing=True)
    )
    for exchange in rows.scalars():
        if exchange.id == keep_open_id:
            continue
        hit_id = exchange.requested_listing_id if exchange.requested_listing_id in listing_ids else exchange.offered_listing_id
        note = message(await title_of(db, await db.get(Listing, hit_id)))
        exchange.status = "declined"
        exchange.closed_note = note
        for person in (exchange.requester_id, exchange.owner_id):
            if person not in people_to_skip:
                notify(db, person, note)


async def announce_listed(db: AsyncSession, listing: Listing) -> None:
    """💙 When an owner chooses to offer a book, tell EVERY student at their
    school who wished for it. No queue."""
    title = await title_of(db, listing)
    owner = await db.get(Student, listing.owner_id)
    wishers = await db.execute(
        select(WishlistItem.student_id).join(Student, Student.id == WishlistItem.student_id)
        .where(WishlistItem.book_id == listing.book_id, Student.id != owner.id, Student.school == owner.school)
    )
    for student_id in wishers.scalars():
        notify(db, student_id, f"Good news! {title} from your wishlist is now up for a swap.")


async def confirmed_by(db: AsyncSession, exchange_id: str) -> set[str]:
    rows = await db.execute(select(ExchangeConfirmation.student_id).where(ExchangeConfirmation.exchange_id == exchange_id))
    return set(rows.scalars())


async def offer_for(db: AsyncSession, listing: Listing) -> OfferOut:
    book = await db.get(Book, listing.book_id)
    owner = await db.get(Student, listing.owner_id)
    return OfferOut(
        listing=ListingOut.model_validate(listing),
        book=BookOut.model_validate(book),
        owner=PublicStudentOut.model_validate(owner),
    )


async def views_for(db: AsyncSession, exchanges: list[Exchange]) -> list[ExchangeViewOut]:
    """Joins swaps up with their books, students and confirmations, in a few queries."""
    if not exchanges:
        return []
    listing_ids = {e.requested_listing_id for e in exchanges} | {e.offered_listing_id for e in exchanges}
    listings = {l.id: l for l in (await db.execute(select(Listing).where(Listing.id.in_(listing_ids)))).scalars()}
    books = {b.id: b for b in (await db.execute(select(Book).where(Book.id.in_({l.book_id for l in listings.values()})))).scalars()}
    student_ids = {e.requester_id for e in exchanges} | {e.owner_id for e in exchanges}
    students = {s.id: s for s in (await db.execute(select(Student).where(Student.id.in_(student_ids)))).scalars()}
    confirmations: dict[str, list[str]] = {}
    rows = await db.execute(
        select(ExchangeConfirmation).where(ExchangeConfirmation.exchange_id.in_([e.id for e in exchanges])).order_by(ExchangeConfirmation.confirmed_at)
    )
    for c in rows.scalars():
        confirmations.setdefault(c.exchange_id, []).append(c.student_id)

    return [
        ExchangeViewOut(
            exchange=ExchangeOut.model_validate(e).model_copy(update={"confirmed_by": confirmations.get(e.id, [])}),
            requested_book=BookOut.model_validate(books[listings[e.requested_listing_id].book_id]),
            offered_book=BookOut.model_validate(books[listings[e.offered_listing_id].book_id]),
            requester=PublicStudentOut.model_validate(students[e.requester_id]),
            owner=PublicStudentOut.model_validate(students[e.owner_id]),
        )
        for e in exchanges
    ]
