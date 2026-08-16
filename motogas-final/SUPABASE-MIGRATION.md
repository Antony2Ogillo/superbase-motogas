# MotoGas: MySQL -> Supabase PostgreSQL

This build has been converted from MySQL to PostgreSQL for Supabase and prepared for Vercel.

## What changed

- Removed `mysql2`.
- Added `pg` PostgreSQL driver.
- Replaced the MySQL database adapter with a PostgreSQL pool.
- Added `db/schema.pg.sql`.
- Reworked migrations for PostgreSQL.
- Reworked seed operations using PostgreSQL `ON CONFLICT`.
- Converted MySQL `?` query placeholders through the database adapter to PostgreSQL `$1`, `$2`, etc.
- Converted the admin search to PostgreSQL `ILIKE`.
- Converted admin pending statistics to PostgreSQL `FILTER` syntax.
- Refactored Express so Vercel can import the app without calling `app.listen()`.
- Added `api/index.js` as the Vercel serverless entry point.
- Added `vercel.json`.
- Added `npm run db:check`.
- M-Pesa remains disabled with `MPESA_ENABLED=false`.
- Existing frontend, customer authentication, admin authentication, products, orders and UI are preserved.

## Important

This build assumes the Supabase database is being created fresh. If the current MySQL database contains production customer/order data that must be preserved, do not run the migration against production before performing a data export and validation.

## Commands

```powershell
npm install
Copy-Item .env.example .env
# Edit .env
npm run db:check
npm run db:migrate
npm run db:seed
npm start
```

## Environment

At minimum:

```env
DATABASE_URL=postgresql://...
DATABASE_SSL=true
JWT_SECRET=long-random-secret-at-least-32-characters
ADMIN_EMAIL=admin@motogas.co.ke
ADMIN_PASSWORD=strong-password-at-least-12-characters
APP_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000
MPESA_ENABLED=false
```

For Vercel, set `APP_URL` and `CORS_ORIGIN` to the production domain. Add the environment variables in Vercel Project Settings rather than committing `.env`.
