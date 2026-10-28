# RxFingertip roadmap

- [x] Connect existing Supabase project (ref fsftbvchnifshndssowe) — done
- [x] Read-only inspection of existing tables, policies, buckets, functions, migrations
- [ ] AWAITING USER APPROVAL of Stage 1 schema before any database change
- [ ] Stage 1: enable pg_trgm, add search columns/indexes to master_products, add missing_searches table, create search_products(q, mode)
- [ ] Load real product catalogue (no demo data) — needs a file from the user
- [ ] Test screen: search box showing results (brand, strength, form, composition, company, pack + stocking distributors)
- [ ] Auth: mobile+OTP if SMS provider configured, else email login; role pick (Chemist/Stockist) + short profile
- [ ] Later: ordering flow, GST billing, party accounts/payments, stock upload
- [ ] Design: dark teal #073b4c main, yellow #f2b705 accent, mobile-first 380px, large tap targets
- [ ] Label anything not connected as DEMO / Coming soon; WhatsApp only via wa.me share links
- [x] Sai Stock Phase 1: Pharmacy Stock section (/stock, /stock/status, /stock/checklist), info only, no DB access
- [ ] Sai Stock later stages — blocked: source Supabase export, Google Sheet access, owner schema approval, staff logins
- [x] Six role dashboard preview shells (/dashboards, /dashboards/$role), fixed statuses only
- [ ] Secure role-based dashboards — blocked: sign-in method, role/profile tables approval, access rules per role
