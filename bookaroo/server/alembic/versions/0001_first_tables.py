"""Bookaroo's first tables, with the swap safety rules built into the database.

Revision ID: 0001
Revises:
Create Date: 2026-11-12
"""

import sqlalchemy as sa
from alembic import op

S = "bookaroo"  # every object lives in Bookaroo's own schema

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

CATEGORIES = "('Adventure','Fantasy','Mystery','Funny','Animals','Science','Real Life')"
EXCHANGE_STATUSES = (
    "('pending','handover_pending','awaiting_confirmation','completed',"
    "'declined','withdrawn','cancelled','disputed')"
)
# A swap is "active" once the owner says yes, until it finishes or is cancelled.
ACTIVE = "('handover_pending','awaiting_confirmation','disputed')"


def _created_at() -> sa.Column:
    return sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False)


def upgrade() -> None:
    op.create_table(
        "students",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("name", sa.String(60), nullable=False),
        sa.Column("school", sa.String(120), nullable=False),
        sa.Column("class_name", sa.String(10), nullable=False),
        sa.Column("section", sa.String(10), nullable=False),
        sa.Column("avatar", sa.String(16), nullable=False),
        sa.Column("avatar_colour", sa.String(16)),
        sa.Column("avatar_extra", sa.String(16)),
        sa.Column("status", sa.String(10), nullable=False),
        _created_at(),
        sa.CheckConstraint("status in ('approved','waiting')", name="ck_students_status"),
        schema=S,
    )

    op.create_table(
        "books",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("author", sa.String(200), nullable=False),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("category", sa.String(20), nullable=False),
        sa.CheckConstraint(f"category in {CATEGORIES}", name="ck_books_category"),
        schema=S,
    )

    op.create_table(
        "listings",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("book_id", sa.String(40), sa.ForeignKey(f"{S}.books.id"), nullable=False),
        sa.Column("owner_id", sa.String(40), sa.ForeignKey(f"{S}.students.id"), nullable=False),
        sa.Column("status", sa.String(10), nullable=False),
        sa.Column("received_in_exchange_id", sa.String(40)),
        _created_at(),
        sa.CheckConstraint("status in ('unlisted','available','reserved')", name="ck_listings_status"),
        schema=S,
    )
    op.create_index("ix_listings_owner", "listings", ["owner_id"], schema=S)
    op.create_index("ix_listings_book_status", "listings", ["book_id", "status"], schema=S)

    op.create_table(
        "exchanges",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("requester_id", sa.String(40), sa.ForeignKey(f"{S}.students.id"), nullable=False),
        sa.Column("owner_id", sa.String(40), sa.ForeignKey(f"{S}.students.id"), nullable=False),
        sa.Column("requested_listing_id", sa.String(40), sa.ForeignKey(f"{S}.listings.id"), nullable=False),
        sa.Column("offered_listing_id", sa.String(40), sa.ForeignKey(f"{S}.listings.id"), nullable=False),
        sa.Column("status", sa.String(24), nullable=False),
        _created_at(),
        sa.Column("completed_at", sa.DateTime(timezone=True)),
        sa.Column("cancel_requested_by", sa.String(40), sa.ForeignKey(f"{S}.students.id")),
        sa.Column("closed_note", sa.Text),
        sa.CheckConstraint(f"status in {EXCHANGE_STATUSES}", name="ck_exchanges_status"),
        # Nobody can swap with themselves, or swap a book for itself.
        sa.CheckConstraint("requester_id <> owner_id", name="ck_exchanges_not_self"),
        sa.CheckConstraint("requested_listing_id <> offered_listing_id", name="ck_exchanges_two_books"),
        # A finished swap must say when it finished.
        sa.CheckConstraint("(status = 'completed') = (completed_at is not null)", name="ck_exchanges_completed_at"),
        schema=S,
    )
    op.create_index("ix_exchanges_requester", "exchanges", ["requester_id"], schema=S)
    op.create_index("ix_exchanges_owner", "exchanges", ["owner_id"], schema=S)
    # You can only have one waiting request for the same book.
    op.create_index(
        "uq_exchanges_one_pending_ask",
        "exchanges",
        ["requester_id", "requested_listing_id"],
        unique=True,
        postgresql_where=sa.text("status = 'pending'"), schema=S)
    # A book can only be in one active swap at a time.
    op.create_index(
        "uq_exchanges_requested_active",
        "exchanges",
        ["requested_listing_id"],
        unique=True,
        postgresql_where=sa.text(f"status in {ACTIVE}"), schema=S)
    op.create_index(
        "uq_exchanges_offered_active",
        "exchanges",
        ["offered_listing_id"],
        unique=True,
        postgresql_where=sa.text(f"status in {ACTIVE}"), schema=S)

    op.create_foreign_key(
        "fk_listings_received_exchange", "listings", "exchanges", ["received_in_exchange_id"], ["id"],
        source_schema=S, referent_schema=S,
    )

    op.create_table(
        "exchange_confirmations",
        sa.Column("exchange_id", sa.String(40), sa.ForeignKey(f"{S}.exchanges.id"), primary_key=True),
        sa.Column("student_id", sa.String(40), sa.ForeignKey(f"{S}.students.id"), primary_key=True),
        sa.Column("confirmed_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        schema=S,
    )

    op.create_table(
        "notifications",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("recipient_id", sa.String(40), sa.ForeignKey(f"{S}.students.id"), nullable=False),
        sa.Column("text", sa.Text, nullable=False),
        _created_at(),
        schema=S,
    )
    op.create_index("ix_notifications_recipient", "notifications", ["recipient_id", "created_at"], schema=S)

    op.create_table(
        "wishlist_items",
        sa.Column("student_id", sa.String(40), sa.ForeignKey(f"{S}.students.id"), primary_key=True),
        sa.Column("book_id", sa.String(40), sa.ForeignKey(f"{S}.books.id"), primary_key=True),
        _created_at(),
        schema=S,
    )


def downgrade() -> None:
    op.drop_table("wishlist_items", schema=S)
    op.drop_table("notifications", schema=S)
    op.drop_table("exchange_confirmations", schema=S)
    op.drop_constraint("fk_listings_received_exchange", "listings", type_="foreignkey", schema=S)
    op.drop_table("exchanges", schema=S)
    op.drop_table("listings", schema=S)
    op.drop_table("books", schema=S)
    op.drop_table("students", schema=S)
