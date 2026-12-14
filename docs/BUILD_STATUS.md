# Build Status — Local SQLite Edition

## Source changes
- Removed Supabase client/server integrations and Supabase migrations.
- Removed Supabase environment variables and cloud setup steps.
- Added a built-in SQLite database using Node.js `node:sqlite`.
- Added local visitor workspaces and an opaque HttpOnly cookie; no sign-in UI.
- Added automatic database schema initialization and demo seeding.
- Implemented server-side queries and transactional booking, cancellation, completion, rating and wallet operations.
- Added a local database reset script and local-only documentation.
- Preserved the PRD requirements and landing-page identifier 2601040014.

## Runtime verification performed
Using Node.js 22.16 and isolated temporary SQLite files, direct server-domain smoke checks passed for:
- Creating two isolated visitor workspaces.
- Six seeded members and twelve skill offers.
- Creating an offer and adding valid slots.
- Successful three-credit booking and wallet deduction.
- Idempotent booking retry (no duplicate debit).
- One active learner per slot.
- Three-booking cap.
- Overlapping booking rejection.
- One-credit late cancellation refund for a three-credit session, with two credits moved to reserve.
- Full cancellation refund.
- Mentor completion and earning transfer.
- One-time rating enforcement.
- Ledger reconciliation.
- Resetting the workspace to six members and twelve offers.

## Verification not completed
The npm registry timed out during dependency installation in the authoring environment. Therefore the Next.js build, TypeScript project check with installed framework types, lint, Vitest runner and Playwright browser suite have not been run here. Run the commands in README.md on your computer after `npm install`.

## Important
This edition is deliberately localhost-only. It does not connect to Supabase, Firebase, Vercel, any cloud database or external identity provider. `data/skillswap.sqlite` is created on the local machine at runtime.
