import uuid
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import NullPool

from app.config import settings

# Supabase's pooler can't keep prepared statements between requests, so turn
# asyncpg's statement cache off (the same settings Thinkingify's API uses).
POOLER_SAFE = {
    "statement_cache_size": 0,
    "prepared_statement_cache_size": 0,
    "prepared_statement_name_func": lambda: f"__asyncpg_{uuid.uuid4()}__",
}

engine = create_async_engine(
    settings.database_url,
    connect_args=POOLER_SAFE,
    **({} if settings.db_pool else {"poolclass": NullPool}),
)
SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_db() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        yield session
