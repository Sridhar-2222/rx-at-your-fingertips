# RxFingertip — build plan

## Blocker (user action needed)
Supabase is authorized but not yet linked to this project. User must open the project's Cloud page, tap "Already have a Supabase project? Connect it here", and pick their existing organization + project. Nothing is built until the user confirms "done".

## Step 1 — Inspect existing database (read-only)
- List all existing tables, columns, and row counts.
- Reuse existing tables/columns where they fit the spec; never delete, rename, or alter existing tables or data.

## Step 2 — Create only missing tables (RLS on all)
profiles, distributors, products (+ normalized search column: lowercase, no spaces/hyphens/punctuation), stock_items, orders, order_items, invoices, invoice_items, payments, missing_searches.
- Every CREATE TABLE followed by GRANTs + ENABLE RLS + policies.
- Access rules: products — signed-in read, admin write; stock_items — all read, owner distributor writes; orders/order_items — chemist sees own, distributor sees addressed-to-them; invoices/invoice_items/payments — owning distributor only; missing_searches — users insert own, admin reads all.
- Roles stored in a separate user_roles table with a has_role() security-definer function (never on profiles).

## Step 3 — Search (the core feature)
- Enable pg_trgm; trigram GIN indexes sized for ~2.5 lakh products.
- Database function search_products(q, mode) with mode all|name|composition|company.
- Handles spelling mistakes (parasitamol→Paracetamol), missing spaces/hyphens (pan40→Pan 40), partial typing from 3 letters.
- Ranking: brand starts-with first, then close brand, then composition, then company.
- Returns brand, strength, form, composition, company, pack + stocking distributors (stock_qty, rate, mrp, expiry).
- No-result searches saved to missing_searches.

## Step 4 — Mobile test screen (this milestone's deliverable)
- One simple screen at / with a big search box and result cards showing product details + stocking distributors.
- Mobile-first at 380px, large tap targets; dark teal #073b4c main, yellow #f2b705 accent.
- Anything not yet connected labelled "DEMO" / "Coming soon"; WhatsApp only via wa.me share links.

## Later milestones (not in this step)
Auth (mobile+OTP if SMS configured, else email), role pick + profile, ordering flow, GST billing, party accounts, stock upload.

## Technical notes
- TanStack Start + user's existing Supabase (no Lovable Cloud).
- Server reads via createServerFn; browser client from @/integrations/supabase/client.
- Route head() metadata on the test screen; no placeholder index left.
