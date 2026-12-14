# Bookaroo server

Bookaroo's database (PostgreSQL) and the FastAPI server that answers the app's
questions. It's separate from Thinkingify's `api/` and has its own database.
It runs **locally only** for now, filled with pretend students and books.

## First-time setup

```bash
# A local Postgres role and two databases (dev + tests)
sudo -u postgres psql -c "CREATE ROLE bookaroo LOGIN PASSWORD 'bookaroo';"
sudo -u postgres createdb -O bookaroo bookaroo_dev
sudo -u postgres createdb -O bookaroo bookaroo_test

cd bookaroo/server
cp .env.example .env
poetry install --no-root
poetry run alembic upgrade head   # build the tables
poetry run python -m app.seed     # fill them with pretend data (wipes first)
```

## Run and test

```bash
poetry run uvicorn app.main:app --port 8100   # http://localhost:8100/docs
poetry run pytest                              # uses bookaroo_test, never bookaroo_dev
```

## Signing in

Parents sign in with Google. Bookaroo checks with Google directly and shares only
the public Google client id with Thinkingify, never its secrets. Sessions are
random tokens in an HttpOnly cookie, and only their hashes are stored.

- `BOOKAROO_ADMIN_EMAILS`: who can add schools and approve children.
- `BOOKAROO_SECURE_COOKIES=false`: only for `http://localhost`. Leave it out anywhere else.
- In Google Cloud Console, the OAuth client's "Authorized JavaScript origins" must
  include every address Bookaroo runs on (`http://localhost:4200`, and later the
  real domain). Otherwise the Google button won't work.

If the words on the consent box change, change `CONSENT_VERSION` in
`app/api/session.py` too.

## Practice mode (important)

With `BOOKAROO_PRACTICE_MODE=true`, the app can say which pretend student it is with
an `X-Student-Id` header, and the server trusts it. It only ever works for pretend
students at a practice school, never for a real child. It defaults to **off** and
should stay off in production.

## Its own schema

Every Bookaroo table lives in a Postgres schema called `bookaroo`, including
Alembic's version table (`bookaroo.alembic_version`). That way Bookaroo can share
the sweet_pills Supabase project with the `thinkingify` and `sweetpills` schemas
without touching them. It mirrors how Thinkingify isolates itself (see
`api/docs/schema-migration-runbook.md`). `tests/test_schema_isolation.py` checks
this. The engine uses the same pooler-safe asyncpg settings as Thinkingify.

### Running on Supabase (done 2026-11-13)

The `bookaroo` schema now exists in the sweet_pills project. `.env` points at it,
with the local database kept as a commented-out line. Tests always use the local
`bookaroo_test` database. Careful: `python -m app.seed` wipes `bookaroo.*`
wherever `.env` points. It refuses to run once real
parents have signed up.

How it was set up:

1. In the sweet_pills SQL editor, create a role that can only touch Bookaroo:
   ```sql
   create role bookaroo_app login password '<a strong password>';
   create schema if not exists bookaroo authorization bookaroo_app;
   ```
2. Put the pooler URL in `bookaroo/server/.env` (never in chat or git):
   `BOOKAROO_DATABASE_URL=postgresql+asyncpg://bookaroo_app.<project-ref>:<password>@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres`
3. `poetry run alembic upgrade head`, then `poetry run python -m app.seed`.

Keep `BOOKAROO_PRACTICE_MODE` in mind: the server still runs only on this
computer, but the data now sits in a shared, hosted database.

## Where the rules live

- `alembic/versions/0001_first_tables.py` contains the tables and the rules the
  database itself enforces: no swapping with yourself, one waiting request per
  book, a book in only one active swap, and known statuses only.
- `tests/test_database_rules.py` proves the database refuses rule-breaking rows.

## Built so far

- Step 1 (done): tables, pretend data, and read endpoints.
- Step 2 (done): write endpoints for adding books, offering them or stopping
  (`/api/me/books`), the whole swap (`/api/exchanges`, `/api/exchanges/{id}/actions`),
  wishlist (`/api/me/wishlist`), notifications, leaderboard and avatar. Rules
  live in `app/rules.py` (matching the app's `exchange-rules.ts`). Each change is
  one transaction. Books are locked first, in id order, then the swap, so
  simultaneous clicks take turns. The final confirmation moves both books in the
  same transaction. Covered by `tests/test_swaps.py` and `tests/test_me.py`,
  including race tests.
- Step 3 (done): the Angular app uses this server for everything. `npm start` in
  `bookaroo/` runs both.
- Step 4 (done): parent sign-in, consent, approval, and each school kept separate
  (`app/accounts.py`, `app/api/session.py`, `app/api/admin.py`,
  `tests/test_accounts.py`).
- Next: deleting a child's data, and an admin page for reported swaps.
