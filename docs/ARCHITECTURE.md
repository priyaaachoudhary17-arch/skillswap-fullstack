# SkillSwap Local Architecture

## Runtime

One Next.js 16 process serves the React UI and `/api/v1/*` backend routes. The backend uses Node.js 22.16+ and the built-in `node:sqlite` synchronous SQLite API. There are no cloud services, third-party authentication providers or external API keys.

## Local visitor session

`POST /api/v1/demo/bootstrap` creates or resumes a local workspace using a random 256-bit token. Only the SHA-256 token hash is stored in SQLite; the opaque token is held in an HttpOnly, SameSite=Lax cookie. No sign-in or registration UI exists. The cookie selects a local demo workspace, and the member switcher selects one fictional member within it.

## Data isolation

Each browser session has its own workspace. Every query and mutation receives the workspace ID resolved from the server-side cookie. The client never submits a workspace ID as authority. The member selector updates the active member in that workspace.

## Persistence

SQLite file: `data/skillswap.sqlite` (override with `SKILLSWAP_DB_PATH`). The schema is created automatically when the server starts/handles the first DB operation. Foreign keys, checks, indexes and a partial unique index enforce core constraints.

## Atomic operations

Booking, cancellation, completion, rating and offer creation run inside SQLite transactions. `BEGIN IMMEDIATE` serializes local write transactions. Booking/cancellation/completion use idempotency keys. Wallet balances are calculated from ledger entries; the browser does not calculate or write credit balances.

## Accounting

Member, escrow, reserve and issuance accounts are maintained per workspace. A booking debits learner and credits escrow. Completion debits escrow and credits mentor. Cancellation debits escrow, refunds the learner and sends the retained late-cancellation amount to reserve. Initial grants are balanced against the issuance account.

## Local-only caveat

The SQLite file lives on the host computer. This is suitable for localhost use and a single local server. It is not shared across devices and should not be deployed to ephemeral/serverless hosting as a multi-user production database. A public launch would require a managed database and permanent account authentication.
