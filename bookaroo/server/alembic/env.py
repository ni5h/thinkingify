import asyncio

from alembic import context
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy.pool import NullPool

from app.config import settings
from app.db import POOLER_SAFE
from app.models import SCHEMA, Base

target_metadata = Base.metadata


def include_name(name, type_, parent_names):
    # Only ever look at Bookaroo's own schema. Without this, autogenerate would
    # see Supabase's system schemas and other apps' schemas (thinkingify,
    # sweetpills) and propose dropping them.
    if type_ == "schema":
        return name in (None, SCHEMA)
    return True


def do_run_migrations(connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        version_table_schema=SCHEMA,  # bookaroo.alembic_version, never another app's
        include_schemas=True,
        include_name=include_name,
    )
    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    engine = create_async_engine(
        settings.database_url,
        poolclass=NullPool,
        connect_args={**POOLER_SAFE, "server_settings": {"search_path": f"{SCHEMA}, public"}},
    )
    async with engine.connect() as connection:
        # The schema must exist before Alembic creates its version table in it.
        await connection.execute(text(f"CREATE SCHEMA IF NOT EXISTS {SCHEMA}"))
        await connection.commit()
        await connection.run_sync(do_run_migrations)
    await engine.dispose()


if context.is_offline_mode():
    context.configure(url=settings.database_url, target_metadata=target_metadata, literal_binds=True,
                      version_table_schema=SCHEMA)
    with context.begin_transaction():
        context.run_migrations()
else:
    asyncio.run(run_async_migrations())
