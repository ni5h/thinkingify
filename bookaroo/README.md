# Bookaroo — an independent Thinkingify product

Neo's product. A standalone Angular 20 app that mirrors the main Thinkingify
stack and design system, built so a 9-year-old can **design** it (deciding what
to build and how it should feel) while Claude handles the **coding**.

It's a real product environment on purpose — same Angular version, same Tailwind
tokens, same fonts as `ui/` — so Neo learns the real thing, and so it can ship on
its own later with no rewrite (see the [architecture review](../)).

- **Kid-facing guide:** [`NEO-PRODUCT-WORKBOOK.md`](./NEO-PRODUCT-WORKBOOK.md) — the product-designer workbook.
- **This file:** grown-up setup, run, and deploy notes.

## Run it

```bash
cd bookaroo
npm install      # first time only
npm start        # starts the server (8100) and the app at http://localhost:4200
npm run build    # production build → dist/bookaroo
```

Requires Node 20+, plus a one-time server setup (see
[`server/README.md`](./server/README.md)). The app sends `/api` calls through
`proxy.conf.json` to the server, so only port 4200 needs forwarding.

Books and swaps are saved in whichever database `server/.env` points to. To use
the local one without editing that file, set `BOOKAROO_DATABASE_URL` first.

### Signing in

A parent signs in with Google (the same Google sign-in as Thinkingify), adds a
child and gives consent. An admin approves the child at `/admin`, and then the
parent picks who's reading. Children only ever see their own school. Setup is in
[`server/README.md`](./server/README.md#signing-in).

**Not ready for real families yet:** there's no way to delete a child's data or to
handle a reported swap, and the privacy wording needs a proper check.

## How it's built

A deliberately small, real Angular app — standalone components, signals, lazy
routes, the Thinkingify design tokens:

```
bookaroo/
  scripts/start.sh            # what `npm start` runs: server + app together
  server/                     # FastAPI + Postgres; has the final say on every rule
  src/app/
    app.routes.ts             # every screen; unfinished ones show Coming Soon
    layout/                   # the frame: menu, activity panel, banners
    features/                 # one folder per screen
    shared/                   # book covers, cards, avatars
    core/
      models/                 # the shapes of a Book, Student, Swap...
      domain/                 # swap rules and badges
      data/                   # what screens can ask for (repositories)
      data/http/              # how the answers are fetched from the server
  tailwind.config.js          # same palette as ui/tailwind.config.js; keep them in step
```

Everything a kid edits is commented in plain language. Screens only talk to the
repositories in `core/data/`, never to the server directly.

## How Neo and Claude work together

Neo is the product designer; Claude is the builder. Neo describes a change in
plain words ("each book should show Available or Swapped"), and Claude Code
implements it in this repo. The workbook teaches Neo how to frame those asks.

## Deploy (grown-up)

Bookaroo runs on Render as one service, `bookaroo` in the repo's `render.yaml`.
`bookaroo/Dockerfile` builds the app, and the server hands out its pages as well
as `/api`, so both share one address and the sign-in cookie just works.

- Set `BOOKAROO_DATABASE_URL` (the Supabase pooler address, as in `server/.env`)
  and `BOOKAROO_ADMIN_EMAILS` in Render. Never put them in git.
- Each start applies any new database changes (`alembic upgrade head`, the
  `bookaroo` schema only). The seed never runs there: it wipes the tables.
- Practice mode is off and secure cookies are on. Keep it that way.
- Add the site's address (for example `https://bookaroo.onrender.com`, later
  `https://bookaroo.thinkingify.com`) to the Google OAuth client's
  "Authorized JavaScript origins", or the sign-in button won't appear.
- The free plan sleeps when idle, so the first visit can take about a minute.
