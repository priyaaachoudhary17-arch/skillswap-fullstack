# Local database

The SQLite schema is initialized automatically by `src/server/local-db.ts` when the local Node.js server first accesses the database. The generated database file is `data/skillswap.sqlite`.

This local edition intentionally does not contain Supabase SQL migrations or require a separate database service. Node.js 22.16+ includes the `node:sqlite` module used by the application.
