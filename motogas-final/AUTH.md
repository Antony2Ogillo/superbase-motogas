# MotoGas Customer Authentication

Authentication is optional. Customers can place guest orders directly through WhatsApp. Accounts are provided for customers who want saved details and faster repeat ordering.

## Routes

- `GET /signup` — customer registration UI
- `GET /login` — customer login UI
- `GET /account` — authenticated customer account
- `POST /api/auth/signup` — create account
- `POST /api/auth/login` — create session
- `POST /api/auth/logout` — destroy customer session
- `GET /api/auth/me` — current customer session
- `GET /api/auth/providers` — enabled social providers
- `GET /api/auth/google` — optional Google OAuth start
- `GET /api/auth/google/callback` — Google OAuth callback
- `POST /api/admin/login` — admin sign-in
- `GET /api/admin/me` — current admin session
- `GET /api/account` — profile + authenticated customer's orders
- `PATCH /api/account/profile` — update name/phone

## Google OAuth

Apple authentication is excluded. Google OAuth is optional. If not configured, customers can use email/password or continue as guests.

To enable Google OAuth, set:

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=https://your-domain.example/api/auth/google/callback
```

## Password policy

Customer passwords must contain at least 12 characters. Password hashes use bcrypt with a cost factor of 12.

## Session security

Customer sessions use an HTTP-only cookie named `motogas_session`, `Secure` in production, `SameSite=Lax`, and a 30-day expiry. Admin sessions use a separate HTTP-only `motogas_admin` cookie.
