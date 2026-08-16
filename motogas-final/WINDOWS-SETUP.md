# MotoGas — Windows + VS Code Setup

This edition uses **Supabase PostgreSQL**. PostgreSQL does not need to be installed locally.

## Setup

1. Install Node.js 20+.
2. Open this folder in VS Code.
3. Create `.env` from the template:

```powershell
Copy-Item .env.example .env
```

4. Put your Supabase PostgreSQL connection string in `DATABASE_URL`.
5. Set `DATABASE_SSL=true` and the required application secrets.
6. Install dependencies:

```powershell
npm install
```

7. Verify the database:

```powershell
npm run db:check
```

8. Create the schema:

```powershell
npm run db:migrate
```

9. Seed the admin/products:

```powershell
npm run db:seed
```

10. Start MotoGas:

```powershell
npm start
```

Open `http://localhost:3000`.

## Important

Do not install PostgreSQL locally just for this project. Supabase hosts the PostgreSQL database.

Do not commit `.env` or database credentials.
