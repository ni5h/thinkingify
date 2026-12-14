"""Bookaroo must live only in its own `bookaroo` schema, so it can share a
database with other apps without ever touching their tables."""

from sqlalchemy import text


async def test_everything_lives_in_the_bookaroo_schema(db):
    rows = await db.execute(text(
        "select table_schema, table_name from information_schema.tables "
        "where table_schema not in ('pg_catalog', 'information_schema')"
    ))
    found = rows.all()
    assert found, "expected Bookaroo's tables"
    assert {schema for schema, _ in found} == {"bookaroo"}
    assert {"students", "books", "listings", "exchanges", "alembic_version"} <= {t for _, t in found}


async def test_seed_only_touches_bookaroo(db):
    await db.execute(text("create schema if not exists neighbour"))
    await db.execute(text("create table if not exists neighbour.students (id text)"))
    await db.execute(text("insert into neighbour.students values ('keep-me')"))
    await db.commit()
    from app.seed import reset_and_seed
    await reset_and_seed(db)
    kept = (await db.execute(text("select count(*) from neighbour.students"))).scalar_one()
    await db.execute(text("drop schema neighbour cascade"))
    await db.commit()
    assert kept == 1
