# MotoGas Product & UX Decisions

## Ordering
- Authentication is optional. Guests can order without creating an account.
- Accounts exist for faster repeat ordering and saved customer details.
- The only customer order completion channel is WhatsApp.
- The website does not process online payment in the current release.
- Orders are created server-side before WhatsApp opens so the operations team can see the request.

## UX principles
- Preserve the existing visual design and hierarchy.
- Avoid duplicate calls to action and repeated explanations.
- Never block a first-time customer with account creation.
- Show actionable validation and loading states.
- Do not claim an order or payment is completed until it actually is.

## Data model
- `orders.user_id` is nullable to support guest ordering.
- `payment_method` is `WhatsApp` for new orders. Payment columns remain for backward-compatible reporting and future integrations.
