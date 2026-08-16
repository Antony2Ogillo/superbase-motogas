# Production deployment checklist

## Architecture

```text
Customer browser
      |
      v
Vercel (Express + static frontend)
      |
      v
Supabase PostgreSQL
      |
      +-- users
      +-- admins
      +-- products
      +-- orders

Customer order completion -> WhatsApp
```

## Before go-live

- [ ] Create a Supabase project.
- [ ] Use the Supabase PostgreSQL connection string suitable for Vercel/server-side use.
- [ ] Set `NODE_ENV=production`.
- [ ] Set `APP_URL` and `CORS_ORIGIN` to the real HTTPS domain.
- [ ] Use a 32+ character random `JWT_SECRET`.
- [ ] Set a strong production `ADMIN_PASSWORD`.
- [ ] Configure the real WhatsApp destination number.
- [ ] Keep `MPESA_ENABLED=false`.
- [ ] Verify global location handling and confirm actual delivery coverage with customers through WhatsApp.
- [ ] Run `npm run db:check` against Supabase.
- [ ] Run `npm run db:migrate` on a new database.
- [ ] Run `npm run db:seed` only when intentionally creating/updating the admin and seeded products.
- [ ] Test signup, login, logout and guest ordering.
- [ ] Test WhatsApp order generation on desktop and mobile.
- [ ] Test `/api/health` after deployment.
- [ ] Configure application monitoring and backups in the chosen Supabase plan.

## Supabase + Vercel deployment

1. Create a Supabase project.
2. In Supabase → Connect, copy a PostgreSQL connection string suitable for server-side/Vercel use.
3. Copy `.env.example` to `.env` locally and configure the secrets.
4. Install dependencies: `npm install`.
5. Verify the database: `npm run db:check`.
6. Create the schema: `npm run db:migrate`.
7. Seed products/admin: `npm run db:seed`.
8. Start locally: `npm start`.
9. Push the project to GitHub and import it into Vercel.
10. Add production environment variables in Vercel.
11. Set `NODE_ENV=production`, `APP_URL`, `CORS_ORIGIN`, `DATABASE_URL`, `JWT_SECRET`, `ADMIN_PASSWORD`, and `WHATSAPP_NUMBER`.
12. Keep `MPESA_ENABLED=false`.
13. Redeploy and run the production smoke tests.

## Ordering policy

Authentication is optional. Guest customers can complete an order without an account. Customer accounts are a convenience for repeat ordering and saved details.

The website does not initiate or report online payment. A server-side order record is created, then the customer is given a WhatsApp link containing the order summary. MotoGas confirms the order, delivery and payment arrangements directly through WhatsApp.
