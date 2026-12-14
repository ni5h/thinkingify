from typing import Annotated

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import Select, func, select

from app.deps import Db, Me
from app.models import Book, Exchange, Listing, Student, WishlistItem
from app.schemas import BookOut, ListingOut, OfferOut, PublicStudentOut

router = APIRouter(prefix="/api", tags=["books"])


def _offers(me: Student) -> Select:
    """Copies owned by approved students at your own school. You never see other schools."""
    return (
        select(Listing, Book, Student)
        .join(Book, Book.id == Listing.book_id)
        .join(Student, Student.id == Listing.owner_id)
        .where(Student.school == me.school, Student.status == "approved")
    )


def _to_offer(row) -> OfferOut:
    listing, book, owner = row
    return OfferOut(
        listing=ListingOut.model_validate(listing),
        book=BookOut.model_validate(book),
        owner=PublicStudentOut.model_validate(owner),
    )


@router.get("/books/offers", response_model=list[OfferOut])
async def list_offers(db: Db, me: Me):
    """Every copy that's up for a swap, newest first."""
    rows = await db.execute(_offers(me).where(Listing.status == "available").order_by(Listing.created_at.desc(), Listing.id))
    return [_to_offer(r) for r in rows.all()]


@router.get("/books/popular", response_model=list[OfferOut])
async def list_popular(db: Db, me: Me):
    """Copies up for a swap, most wanted first. "Wanted" = wishlists + swap requests."""
    wishes = (
        select(WishlistItem.book_id, func.count().label("n"))
        .join(Student, Student.id == WishlistItem.student_id)
        .where(Student.school == me.school)
        .group_by(WishlistItem.book_id)
        .subquery()
    )
    asks = (
        select(Listing.book_id, func.count(Exchange.id).label("n"))
        .join(Exchange, Exchange.requested_listing_id == Listing.id)
        .join(Student, Student.id == Exchange.requester_id)
        .where(Student.school == me.school)
        .group_by(Listing.book_id)
        .subquery()
    )
    score = func.coalesce(wishes.c.n, 0) + func.coalesce(asks.c.n, 0)
    rows = await db.execute(
        _offers(me)
        .outerjoin(wishes, wishes.c.book_id == Book.id)
        .outerjoin(asks, asks.c.book_id == Book.id)
        .where(Listing.status == "available", score > 0)
        .order_by(score.desc(), Listing.created_at.desc(), Listing.id)
    )
    return [_to_offer(r) for r in rows.all()]


@router.get("/books/offers/{listing_id}", response_model=OfferOut)
async def get_offer(listing_id: str, db: Db, me: Me):
    row = (await db.execute(_offers(me).where(Listing.id == listing_id))).first()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that book.")
    return _to_offer(row)


@router.get("/books/catalogue", response_model=list[BookOut])
async def search_catalogue(db: Db, _me: Me, title: Annotated[str, Query(max_length=100)] = ""):
    """Finds books by title, for Add a Book and the wishlist."""
    words = title.strip()
    if not words:
        return []
    escaped = words.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    rows = await db.execute(select(Book).where(Book.title.ilike(f"%{escaped}%", escape="\\")).order_by(Book.title))
    return [BookOut.model_validate(b) for b in rows.scalars()]


@router.get("/me/books", response_model=list[OfferOut])
async def list_mine(db: Db, me: Me):
    """Every copy the signed-in student owns, offered or not."""
    rows = await db.execute(_offers(me).where(Listing.owner_id == me.id).order_by(Listing.created_at.desc(), Listing.id))
    return [_to_offer(r) for r in rows.all()]
