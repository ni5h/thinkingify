"""Real sign-in: parents, their sessions, and an approved list of schools.

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-14
"""

import sqlalchemy as sa
from alembic import op

S = "bookaroo"

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "schools",
        sa.Column("name", sa.String(120), primary_key=True),
        sa.Column("is_practice", sa.Boolean, nullable=False, server_default=sa.false()),
        schema=S,
    )
    # Until now every student was a pretend one, so their schools are practice schools.
    op.execute(f"insert into {S}.schools (name, is_practice) select distinct school, true from {S}.students")
    op.create_foreign_key(
        "fk_students_school", "students", "schools", ["school"], ["name"],
        source_schema=S, referent_schema=S, onupdate="CASCADE",
    )
    op.create_index("ix_students_school", "students", ["school"], schema=S)

    op.create_table(
        "parents",
        sa.Column("id", sa.String(40), primary_key=True),
        sa.Column("google_sub", sa.String(255), nullable=False, unique=True),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        schema=S,
    )

    op.add_column("students", sa.Column("parent_id", sa.String(40), sa.ForeignKey(f"{S}.parents.id")), schema=S)
    op.add_column("students", sa.Column("consent_at", sa.DateTime(timezone=True)), schema=S)
    op.add_column("students", sa.Column("consent_version", sa.String(20)), schema=S)
    op.create_index("ix_students_parent", "students", ["parent_id"], schema=S)
    # A real child can't be stored without a record of their parent's consent.
    op.create_check_constraint(
        "ck_students_consent", "students",
        "parent_id is null or (consent_at is not null and consent_version is not null)", schema=S,
    )
    op.drop_constraint("ck_students_status", "students", schema=S)
    op.create_check_constraint("ck_students_status", "students", "status in ('approved','waiting','declined')", schema=S)

    op.create_table(
        "sessions",
        sa.Column("token_hash", sa.String(64), primary_key=True),
        sa.Column("parent_id", sa.String(40), sa.ForeignKey(f"{S}.parents.id", ondelete="CASCADE"), nullable=False),
        sa.Column("student_id", sa.String(40), sa.ForeignKey(f"{S}.students.id", ondelete="SET NULL")),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        schema=S,
    )
    op.create_index("ix_sessions_parent", "sessions", ["parent_id"], schema=S)


def downgrade() -> None:
    op.drop_table("sessions", schema=S)
    op.drop_constraint("ck_students_status", "students", schema=S)
    op.execute(f"update {S}.students set status = 'waiting' where status = 'declined'")
    op.create_check_constraint("ck_students_status", "students", "status in ('approved','waiting')", schema=S)
    op.drop_constraint("ck_students_consent", "students", schema=S)
    op.drop_index("ix_students_parent", "students", schema=S)
    for column in ("consent_version", "consent_at", "parent_id"):
        op.drop_column("students", column, schema=S)
    op.drop_table("parents", schema=S)
    op.drop_index("ix_students_school", "students", schema=S)
    op.drop_constraint("fk_students_school", "students", type_="foreignkey", schema=S)
    op.drop_table("schools", schema=S)
