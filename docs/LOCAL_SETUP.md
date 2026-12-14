# Local Setup (No Supabase / No Cloud)

1. Install Node.js 22.16 or newer.
2. Extract the project folder.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

The backend creates `data/skillswap.sqlite` automatically. No Supabase project, API key, cloud account, database service, sign-in or password is required.

Optional `.env.local`:

```dotenv
SKILLSWAP_DB_PATH=./data/skillswap.sqlite
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Reset sample data:

```bash
npm run db:reset
npm run dev
```

Keep the same browser profile to resume the same local demo workspace. Clearing cookies causes a fresh workspace to be generated; old workspace data remains in the local database until the database is reset.
