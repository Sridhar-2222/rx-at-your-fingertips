# Fixes that don't need Lovable — audit 2 Nov 2026

Checked: typecheck, 320 tests, build, lint, live Supabase security and performance advisors.
Result: typecheck OK, 320/320 tests pass, build OK. Issues below.

## Done on branch `claude/non-lovable-fixes` (not merged; DB items applied 2 Nov)
1. **Broken React hook rule** in /about, /contact, /terms — page components were unnamed, so React's hook rule failed. Named them (AboutPage, ContactPage, TermsPage). No visible change.
2. **36 missing database indexes** on foreign keys (orders, order_items, bills, stock, returns, payments…). Migration written: `supabase/migrations/20261102010000_fk_covering_indexes.sql`. Additive only. Applied to live project 2 Nov (owner OK).

## To do — owner action (2 minutes, Supabase dashboard)
3. **Turn on leaked-password protection**: Supabase → Authentication → Passwords → enable "Leaked password protection".
4. **Product-photo reader key**: save the Google key (GEMMA_API_KEY) in Lovable app Secrets — still the blocker from 1 Nov.

## To do — Codex (security / integration)
5. am_directory_editor() MUST stay callable signed-out: the public labs/emergency directory read rule uses it. (Revoked and restored 2 Nov — do not revoke again.) preview_join_code is also public by design.
6. **62 SECURITY DEFINER functions callable by signed-in users** — review each checks the caller's business membership inside the function; add a SQL test per money/stock function (record_payment, record_bill*, submit_order, respond_order, receive_order, decide_return, set_order_item_rates, import_distributor_stock).
7. **26 RLS policies re-check auth.uid() per row** (profiles, prescriptions, patient_records, care_profiles, edu_videos, shop_stock_entries, stock_checks, shortage_items, chemist_capture_drafts, patient_shop_links, patient_preorders/_items, patient_medicines) → wrap as `(select auth.uid())`. Same rules, faster at 100–500 chemists.
8. **Duplicate index on bills** (bills_one_per_order = bills_order_id_key) → drop one.
9. **17 tables with RLS on but no policies** (whatsapp_*, wa_*, pilot_*, trade_invites, distributor_stock*, patient_record_share*) — fine if only reached through functions; confirm intended and note it in supabase/AGENTS.md.
10. **Lint clean-up**: 5,600 formatting-only errors (prettier) + 8 `any` types in pilot-access and WhatsApp responder + 7 hook-dependency warnings. Run `eslint --fix` in one separate commit so Lovable history stays readable.

## Still open from roadmap (feature work, not fixes)
- Chemist capture: separate product / purchase / handwritten-sale flows.
- Distributor Excel import (needs sample file); GST bill generation (needs GST rules).
- Phone OTP sign-in (needs SMS provider).
