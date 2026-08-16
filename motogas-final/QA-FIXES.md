# MotoGas QA Fixes — v2.4.3

## Root causes fixed

1. **Frontend JavaScript was not being served on `/order`**
   - The Express application had no static-file middleware.
   - `/app.js` therefore fell through to the SPA catch-all and returned `index.html` instead of JavaScript.
   - This prevented the order-page initialization from running.

2. **`.html` links could fall through to the home page**
   - Customer links used `order.html`, while the backend only had `/order` as an explicit route.
   - Static serving now makes standalone HTML pages available correctly, while the application also uses canonical routes such as `/order`.

3. **WhatsApp confirmation button was not being populated**
   - Because `app.js` was not loading, `/api/orders` was never called by the real order flow and `whatsappUrl` was never assigned to the success-page button.
   - The existing backend WhatsApp implementation is retained.

4. **Country field was unusable**
   - The country control depended on the failed JavaScript initialization.
   - It is now an editable worldwide country field with a datalist of the supported ISO country/territory names.
   - Kenya remains the default.
   - The region label automatically changes between `County` for Kenya and `State / Province / Region` elsewhere.

5. **Order CTAs incorrectly behaved as in-page navigation**
   - Order-specific buttons such as `Order via WhatsApp`, `Get Gas Now`, and footer `Order Gas` now open the actual order flow at `/order` instead of only scrolling to `#order`.
   - Informational links such as `Choose Your Gas` and `Delivery Information` remain in-page links.

## Design preservation

No visual redesign was introduced. Existing typography, spacing, colors, cards, buttons, and overall ordering experience are preserved.

## Verification performed

- `node --check src/server.js` — passed
- `node --check public/app.js` — passed
- `node --check lib/whatsapp.js` — passed
- `npm test` — all existing WhatsApp tests passed

## Production note

Set a real `WHATSAPP_NUMBER`, Supabase/PostgreSQL `DATABASE_URL`, strong `JWT_SECRET`, and `ADMIN_PASSWORD` in the deployment environment. Do not commit `.env` or production secrets.
