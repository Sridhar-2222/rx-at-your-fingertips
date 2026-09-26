# RxFingertip roadmap

- [ ] Wait for user to connect their existing Supabase project (Project Settings → Connectors → Supabase) — BLOCKED on user
- [ ] List existing tables and their contents; reuse where they fit, never delete/rename/change existing tables or data
- [ ] Create missing tables (profiles, distributors, products, stock_items, orders, order_items, invoices, invoice_items, payments, missing_searches) with RLS per access rules
- [ ] Enable pg_trgm; create search_products(q, mode) function + trigram GIN indexes; brand-first ranking
- [ ] Auth: mobile+OTP if SMS provider configured, else email login; role pick (Chemist/Stockist) + short profile after first login
- [ ] Test screen: search box showing results (brand, strength, form, composition, company, pack + stocking distributors) for phone testing
- [ ] Design: dark teal #073b4c main, yellow #f2b705 accent, mobile-first 380px, large tap targets
- [ ] Label anything not connected as DEMO / Coming soon; WhatsApp only via wa.me share links
