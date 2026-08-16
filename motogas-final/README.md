# MotoGas — Supabase + Vercel Edition

MotoGas is a production-oriented LPG ordering web application. The current release uses **Supabase PostgreSQL** for persistence, **Node.js + Express** for the API, and is deployable to **Vercel**.

## Product model

- Customers can browse and order as guests.
- Authentication is **optional**, not a prerequisite to ordering.
- Accounts provide saved customer details and faster repeat ordering.
- The only customer order completion channel is **WhatsApp**.
- The website does **not** process online payments in this release.
- Orders are stored server-side before the WhatsApp conversation opens.
- Global country selection is supported; region/service coverage is confirmed through the ordering conversation.

## Stack

- Node.js 20+
- Express 5
- PostgreSQL via Supabase
- `pg`
- JWT + HTTP-only cookies
- bcryptjs
- Zod validation
- Helmet
- CORS
- Rate limiting
- Vercel deployment entry point

## Local setup

1. Install Node.js 20 or newer.
2. Create a Supabase project and obtain a PostgreSQL connection string from **Supabase → Connect**.
3. Copy the environment template:

```powershell
Copy-Item .env.example .env
```

4. Set at minimum:

```env
DATABASE_URL=postgresql://...
DATABASE_SSL=true
JWT_SECRET=your-long-random-secret
ADMIN_EMAIL=admin@motogas.co.ke
ADMIN_PASSWORD=your-strong-admin-password
WHATSAPP_NUMBER=your-destination-number
APP_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000
MPESA_ENABLED=false
```

5. Install dependencies:

```powershell
npm install
```

6. Verify Supabase:

```powershell
npm run db:check
```

7. Create the schema:

```powershell
npm run db:migrate
```

8. Seed the admin and products:

```powershell
npm run db:seed
```

9. Start the application:

```powershell
npm start
```

Open `http://localhost:3000`.

## Production deployment

Use Supabase PostgreSQL + Vercel. Do not commit `.env`.

1. Push this project to GitHub.
2. Import the repository into Vercel.
3. Configure the production environment variables from `.env.example`.
4. Set `NODE_ENV=production`.
5. Set `APP_URL` and `CORS_ORIGIN` to the real HTTPS domain.
6. Set a strong 32+ character `JWT_SECRET`.
7. Set a strong `ADMIN_PASSWORD`.
8. Configure `WHATSAPP_NUMBER`.
9. Keep `MPESA_ENABLED=false`.
10. Redeploy.

See `DEPLOYMENT.md` and `SUPABASE-MIGRATION.md` for more detail.

## Security notes

- Passwords are salted and hashed with bcrypt.
- Customer sessions use HTTP-only cookies.
- State-changing browser requests use same-origin protection.
- API inputs are validated server-side.
- Login and order endpoints are rate limited.
- Do not expose Supabase database credentials to browser code.
- Do not place secrets in frontend JavaScript.

## Important operational note

The seeded product prices are example records, not a permanent market-price source. Verify actual prices before production use.
