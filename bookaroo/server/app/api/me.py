from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.avatar_pieces import ANIMALS, COLOURS, EXTRAS
from app.deps import Db, Me
from app.helpers import announce_listed, close_requests_for, lock_listings, now, offer_for
from app.models import Book, Listing, Notification, Student, WishlistItem
from app.schemas import (
    AddBookIn,
    AvatarIn,
    BookOut,
    ListingOut,
    NotificationOut,
    OfferOut,
    PublicStudentOut,
    SetListedIn,
    StudentOut,
    WishViewOut,
)

router = APIRouter(prefix="/api/me", tags=["me"])


@router.get("", response_model=StudentOut)
async def who_am_i(me: Me):
    return StudentOut.model_validate(me)


@router.patch("/avatar", response_model=StudentOut)
async def save_avatar(body: AvatarIn, db: Db, me: Me):
    if body.avatar not in ANIMALS or body.avatar_colour not in COLOURS or body.avatar_extra not in EXTRAS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Please pick pieces from the Avatar Builder.")
    me.avatar = body.avatar
    me.avatar_colour = body.avatar_colour
    me.avatar_extra = body.avatar_extra or None
    await db.commit()
    return StudentOut.model_validate(me)


@router.post("/books", response_model=OfferOut, status_code=status.HTTP_201_CREATED)
async def add_book(body: AddBookIn, db: Db, me: Me):
    if await db.get(Book, body.book_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that book. Please try again!")
    duplicate = await db.scalar(select(Listing.id).where(Listing.book_id == body.book_id, Listing.owner_id == me.id))
    if duplicate:
        raise HTTPException(status.HTTP_409_CONFLICT, "You've already added this book.")
    listing = Listing(book_id=body.book_id, owner_id=me.id, status="available", created_at=now())
    db.add(listing)
    await db.flush()
    await announce_listed(db, listing)
    await db.commit()
    return await offer_for(db, listing)


@router.patch("/books/{listing_id}", response_model=ListingOut)
async def set_listed(listing_id: str, body: SetListedIn, db: Db, me: Me):
    """Only a book's current owner can choose to offer it or stop offering it."""
    listing = (await lock_listings(db, [listing_id])).get(listing_id)
    if listing is None or listing.owner_id != me.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the owner can change this book.")
    if listing.status == "reserved":
        raise HTTPException(status.HTTP_409_CONFLICT, "This book is in the middle of a swap.")

    was_offered = listing.status == "available"
    listing.status = "available" if body.listed else "unlisted"
    if not body.listed:
        await close_requests_for(db, [listing.id], None, {me.id}, lambda title: f"Sorry, {title} is no longer up for a swap.")
    elif not was_offered:
        await announce_listed(db, listing)
    await db.commit()
    return ListingOut.model_validate(listing)


@router.get("/notifications", response_model=list[NotificationOut])
async def my_notifications(db: Db, me: Me):
    rows = await db.execute(
        select(Notification).where(Notification.recipient_id == me.id).order_by(Notification.created_at.desc(), Notification.id).limit(50)
    )
    return [NotificationOut.model_validate(n) for n in rows.scalars()]


@router.get("/wishlist", response_model=list[WishViewOut])
async def my_wishlist(db: Db, me: Me):
    wishes = (await db.execute(
        select(WishlistItem, Book).join(Book, Book.id == WishlistItem.book_id)
        .where(WishlistItem.student_id == me.id)
        .order_by(WishlistItem.created_at.desc(), Book.title)
    )).all()
    book_ids = [book.id for _, book in wishes]
    copies = (await db.execute(
        select(Listing, Student).join(Student, Student.id == Listing.owner_id)
        .where(Student.school == me.school, Student.status == "approved", Listing.book_id.in_(book_ids), (Listing.status == "available") | (Listing.owner_id == me.id))
        .order_by(Listing.created_at.desc())
    )).all()
    views = []
    for _, book in wishes:
        offers = [
            OfferOut(listing=ListingOut.model_validate(l), book=BookOut.model_validate(book), owner=PublicStudentOut.model_validate(s))
            for l, s in copies if l.book_id == book.id and l.owner_id != me.id and l.status == "available"
        ]
        i_own_it = any(l.book_id == book.id and l.owner_id == me.id for l, _ in copies)
        views.append(WishViewOut(book=BookOut.model_validate(book), offers=offers, i_own_it=i_own_it))
    return views


@router.put("/wishlist/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def add_wish(book_id: str, db: Db, me: Me):
    if await db.get(Book, book_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "We couldn't find that book.")
    if await db.get(WishlistItem, (me.id, book_id)):
        raise HTTPException(status.HTTP_409_CONFLICT, "That book is already on your wishlist.")
    if await db.scalar(select(Listing.id).where(Listing.book_id == book_id, Listing.owner_id == me.id)):
        raise HTTPException(status.HTTP_409_CONFLICT, "You already have this book!")
    db.add(WishlistItem(student_id=me.id, book_id=book_id, created_at=now()))
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "That book is already on your wishlist.") from None
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/wishlist/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_wish(book_id: str, db: Db, me: Me):
    wish = await db.get(WishlistItem, (me.id, book_id))
    if wish:
        await db.delete(wish)
        await db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
