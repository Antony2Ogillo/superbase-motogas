# MotoGas — Supabase + UX hardening release

- Migrated persistence from MySQL to Supabase PostgreSQL.
- Added Vercel-compatible Express entry point.
- Made customer authentication optional for ordering.
- Preserved nullable `orders.user_id` for guest orders.
- Added optional account prefill on the order form without blocking guests.
- Made WhatsApp the only customer order-completion channel.
- Removed M-Pesa initiation/callback functionality from the current release.
- Removed misleading payment UI and replaced it with WhatsApp confirmation language.
- Improved admin metrics to show order value and active order value.
- Added password show/hide and confirmation validation in authentication forms.
- Added clearer authentication and ordering UX copy while preserving the existing visual design.
- Removed the non-functional newsletter interaction from the footer.
- Updated documentation for Supabase, Vercel and the optional-auth product model.

## 2.4.2 — QA and WhatsApp hardening
- Fixed WhatsApp order completion so the action uses direct navigation after order creation and avoids popup-blocker failures.
- Prevented orders from being created when the WhatsApp destination is not configured.
- Added `/api/whatsapp/config` for deployment diagnostics.
- Added Kenya as the default country while keeping worldwide country selection.
- Dynamically labels the Kenya location field as County and other countries as State / Province / Region.
- Added automated unit tests for WhatsApp number normalization and message URL generation.
- Preserved the existing UI, styling and guest-ordering model.
