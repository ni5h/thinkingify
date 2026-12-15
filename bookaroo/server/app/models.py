"""📓 Bookaroo's database tables.

Each class below is one table, like one page of a spreadsheet. The safety rules
(like "nobody can swap with themselves") live in the migration file in
alembic/versions, so the database itself refuses anything that breaks them.
"""

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, MetaData, String, Text, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def new_id() -> str:
    return uuid.uuid4().hex


# Bookaroo lives in its own Postgres schema (its own "apartment"), so it can
# share a database with other apps, like Thinkingify and sweetpills, without
# ever touching their tables.
SCHEMA = "bookaroo"


class Base(DeclarativeBase):
    metadata = MetaData(schema=SCHEMA)


class School(Base):
    """A school whose students can swap with each other."""

    __tablename__ = "schools"

    name: Mapped[str] = mapped_column(String(120), primary_key=True)
    is_practice: Mapped[bool] = mapped_column(Boolean, default=False)  # only for pretend students


class Parent(Base):
    """A grown-up who signed in with Google."""

    __tablename__ = "parents"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, default=new_id)
    google_sub: Mapped[str] = mapped_column(String(255), unique=True)  # Google's permanent id for them
    email: Mapped[str] = mapped_column(String(255))
    name: Mapped[str] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Student(Base):
    """One student at the school."""

    __tablename__ = "students"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(60))
    school: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.schools.name", onupdate="CASCADE"))
    class_name: Mapped[str] = mapped_column(String(10))
    section: Mapped[str] = mapped_column(String(10))
    avatar: Mapped[str] = mapped_column(String(16))
    avatar_colour: Mapped[str | None] = mapped_column(String(16))
    avatar_extra: Mapped[str | None] = mapped_column(String(16))
    status: Mapped[str] = mapped_column(String(10))  # approved | waiting | declined
    # Pretend students have no parent. A real child always has one, and their consent.
    parent_id: Mapped[str | None] = mapped_column(ForeignKey(f"{SCHEMA}.parents.id"))
    consent_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    consent_version: Mapped[str | None] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ParentSession(Base):
    """One device where a parent is signed in, and which child is using it."""

    __tablename__ = "sessions"

    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    parent_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.parents.id", ondelete="CASCADE"))
    student_id: Mapped[str | None] = mapped_column(ForeignKey(f"{SCHEMA}.students.id", ondelete="SET NULL"))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Book(Base):
    """A book in the catalogue, like "Matilda". Many students can own a copy."""

    __tablename__ = "books"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, default=new_id)
    title: Mapped[str] = mapped_column(String(200))
    author: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(20))


class Listing(Base):
    """One real copy of a book, owned by one student."""

    __tablename__ = "listings"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, default=new_id)
    book_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.books.id"))
    owner_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.students.id"))
    status: Mapped[str] = mapped_column(String(10))  # unlisted | available | reserved
    received_in_exchange: Mapped[str | None] = mapped_column(
        "received_in_exchange_id",
        ForeignKey(f"{SCHEMA}.exchanges.id", use_alter=True, name="fk_listings_received_exchange"),
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Exchange(Base):
    """One swap between two students."""

    __tablename__ = "exchanges"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, default=new_id)
    requester_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.students.id"))
    owner_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.students.id"))
    requested_listing_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.listings.id"))
    offered_listing_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.listings.id"))
    status: Mapped[str] = mapped_column(String(24))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    cancel_requested_by: Mapped[str | None] = mapped_column(ForeignKey(f"{SCHEMA}.students.id"))
    closed_note: Mapped[str | None] = mapped_column(Text)


class ExchangeConfirmation(Base):
    """A student saying "I got my book" for a swap."""

    __tablename__ = "exchange_confirmations"

    exchange_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.exchanges.id"), primary_key=True)
    student_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.students.id"), primary_key=True)
    confirmed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(40), primary_key=True, default=new_id)
    recipient_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.students.id"))
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class WishlistItem(Base):
    __tablename__ = "wishlist_items"

    student_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.students.id"), primary_key=True)
    book_id: Mapped[str] = mapped_column(ForeignKey(f"{SCHEMA}.books.id"), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
