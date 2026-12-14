# SkillSwap — Local Full-Stack App

SkillSwap is a local-first peer skill-exchange web application. It runs on your computer at **http://localhost:3000** and does not require Supabase, Firebase, a cloud database, an API key, online authentication or a sign-in form.

**Landing-page requirement:** Roll No. / Enrollment ID **2601040014** is displayed in the first viewport.

## What runs locally

- Next.js frontend and backend API routes.
- SQLite database stored at `./data/skillswap.sqlite`.
- Local anonymous demo session using an opaque HttpOnly browser cookie (no account, password or login page).
- Six fictional demo members with a member switcher.
- 12 skill offers, slot availability, search, combined filters and sorting.
- PostgreSQL-style double-entry credit ledger implemented with SQLite transactions.
- Atomic booking, cancellation, completion and rating operations.
- Workspace-scoped demo data so each browser profile gets its own sample workspace.
- Persistence after refresh and a reset-demo action.

## Requirements

- Node.js **22.16.0 or newer**. This project uses Node's built-in `node:sqlite` module, so no separate database server or SQLite binary needs to be installed. Node may print an ExperimentalWarning for the built-in SQLite API; the application uses it locally and does not require a separate SQLite installation.
- npm 10 or newer.

## Run locally

1. Extract the ZIP file.
2. Open a terminal in the `skillswap-fullstack` project folder.
3. Install the JavaScript dependencies:

   ```bash
   npm install
   ```

4. Start the local website:

   ```bash
   npm run dev
   ```

5. Open **http://localhost:3000** in your browser.

The first visit automatically creates a local demo session and SQLite database. There is no sign-in screen and no cloud setup.

## Local database

The database is created automatically at:

```text
data/skillswap.sqlite
```

You may change the location by setting `SKILLSWAP_DB_PATH` in `.env.local`. The database file is local to this computer and persists when the server restarts. It is intentionally excluded from Git.

To reset all local demo data, stop the development server and run:

```bash
npm run db:reset
```

Then restart `npm run dev`. The app will recreate its schema and seeded demo workspace.

## Useful commands

```bash
npm run dev          # start localhost development server
npm run typecheck    # TypeScript check
npm run lint         # ESLint
npm run test         # unit tests
npm run test:e2e     # Playwright browser tests (install Chromium first)
npm run build        # production build
npm run start        # run the production build locally
npm run db:reset     # delete local SQLite database and start fresh next run
```

## Demo members and fixtures

The first demo workspace contains six fictional members: Priya Sharma, Aarav Mehta, Isha Patel, Kabir Joshi, Mira Shah and Dev Malhotra.

Seeded cases make it possible to demonstrate:

- A session that has already started and can be completed by its mentor.
- A cancellation inside the two-hour window (50% refund, rounded down).
- A cancellation outside the two-hour window (full refund).
- A learner with exactly three active bookings.
- An overlapping session attempt.
- A fully booked offer.
- A completed session with an existing rating.

All fixtures are real records in the local database and have matching ledger movements.

## Credit accounting

- Every member receives a recorded 10-credit starting grant.
- Booking moves learner credits to session escrow.
- Completion moves escrow credits to the mentor.
- Full cancellation returns all escrow credits to the learner.
- Late cancellation refunds `floor(cost / 2)` and moves the remainder to a non-spendable reserve account. This is an explicit PRD assumption because the official brief does not define where the retained amount goes.
- Every non-grant ledger transaction balances to zero.

## Architecture

- `src/app`: pages and API route handlers.
- `src/server/local-db.ts`: SQLite schema, seeded data, workspace sessions, queries and transactional domain operations.
- `src/server/http.ts`: local session resolution and consistent API responses.
- `src/features` / `src/components`: interface modules and reusable UI.
- `data/skillswap.sqlite`: generated local database file.

No external API or cloud integration is used by the running application. The local demo session cookie is only a visitor-isolation mechanism; it is not student identity verification or production authentication.

## Important boundary

This version is designed for **localhost development and local demonstrations**. Its SQLite database is a file on your computer. It is not a cloud server and cannot be reached by judges on another computer unless you separately deploy/host it and move to a production database architecture. Do not describe this local-only version as a live public deployment.
