# MotoGas UX & Functional Hardening

This release keeps the existing MotoGas visual design intact while improving usability and reducing ambiguity.

## Implemented

### Authentication
- Added independent show/hide password controls on login and signup.
- Added immediate confirm-password matching feedback.
- Added password strength guidance while preserving the existing compact form.
- Prevented duplicate signup/login submissions with a visible busy state.
- Added client-side email validation and clearer validation messages.
- Preserved entered form values after server-side failures.
- Added accessible labels/ARIA attributes for password controls and busy states.

### Ordering
- WhatsApp is now the only customer-facing order completion action.
- Removed the M-Pesa payment button from the customer order UI.
- Changed payment copy to clearly state that order confirmation happens through WhatsApp.
- WhatsApp opens in a new tab/window with the prepared order message.
- Kept the existing order review, customer details, global country selector and visual design.

### Content consistency
- Updated the Terms page to describe WhatsApp-based order/payment confirmation rather than website checkout/payment.

## Deliberately unchanged
- Existing colors, typography, layout, cards, hero treatment and overall visual identity.
- Existing Supabase/PostgreSQL backend architecture.
- Existing admin dashboard and order persistence.

## Verification

Run:

```powershell
npm install
npm run db:check
npm run db:migrate
npm run db:seed
npm start
```

Then manually verify:

1. Signup: show/hide both passwords.
2. Signup: mismatch feedback appears before submission.
3. Signup: repeated clicks do not create duplicate requests.
4. Login: password can be shown/hidden.
5. Login/signup errors do not clear entered fields.
6. Order review shows WhatsApp confirmation only.
7. Step 4 has only the WhatsApp action and Edit Order.
8. WhatsApp opens with the prepared order message.
