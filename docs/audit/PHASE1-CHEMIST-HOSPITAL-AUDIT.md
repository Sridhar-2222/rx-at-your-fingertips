# Phase 1 audit: Chemist AI (8 workspaces) and Hospital AI (5 workspaces)

Date: 6 Dec 2026. Method: read the repo at main (87 route files, 169 migrations, 6 Edge Functions, 3 open PRs) and listed
public table NAMES in Supabase (no records read). Nothing was run on a phone, so "Working" below means "code and tables exist
and tests pass", not "mobile accepted". Not verified: production data, live Meta/WhatsApp settings.

## Standing constraints found in the repo
- BOT_ONLY = true (src/lib/bot-only.ts): web pages outside KEPT_PATHS/KEPT_SECTIONS show only a "use WhatsApp" screen.
  Any new home screen must be added to KEPT_SECTIONS (a one-line, reversible change) or it will not open.
- /hospital is a redirect to the old "five apps" home (src/routes/hospital.tsx); the old page (components/vertical-app.tsx) is kept.
- HARD RULE (21 Nov 2026): no medicine orders, bills, payments or medicine lists inside WhatsApp. Pharma Connectivity stays app-only.

## Chemist AI
| # | Workspace | Status | Reuse |
|---|-----------|--------|-------|
| 1 | Customers | Partial | shop_customers, bs_customers, patient_shop_links, rx-desk_.patients.tsx |
| 2 | Sales | Partial | bill-scan, bills-ledger, sales-bill route (stub, 6 lines), order_* tables |
| 3 | Inventory + Shortage Book | Working (screens) | stock-book, stock-records, stock-review, shortages, stock_* tables, special-drugs |
| 4 | Accounts | Partial | components/biz/accounts, shop_account_entries, rx-desk_.money.tsx, khata-space |
| 5 | My Tools | Partial | rx-desk_.tools.tsx, rx-desk_.tasks.tsx, rxd_* tables, rx-desk components |
| 6 | My Pharmacy | Partial | chemist_page, chemist-shop-page, shop-poster, bz_* talk page (this week) |
| 7 | Patient Vault | Working (vault routes) | vault*, patient_* (12 tables), patient-vault.tsx |
| 8 | Pharma Connectivity | Partial | distributor_* (5), order_* (4), patient_preorders, care_*; Chemist-Chemist link: no table found = Missing |

## Hospital AI
| # | Workspace | Status | Reuse |
|---|-----------|--------|-------|
| 1 | Patient Vault + departments | Partial | hospital_departments/visits/patient_page, components/hospital/*, hospital-desk.tsx |
| 2 | Emergency staff + recruitment | Partial | hj_wa_*, jz_*, mx_* (jobs), jobzone_* routes; emergency-specific roster: Missing |
| 3 | Department Circles | Partial | ic_*, stand_*, circle routes, circles components; videos/training per department: Missing |
| 4 | Hospital Vault (upload codes, revision rights, restricted retrieval) | Missing | vault_* groups, vault_.documents.tsx, pin-gate as starting points; no per-employee code/revision tables |
| 5 | Digital voice patient registration | Missing | bz voice AI + /talk page, voice-bar.tsx, patient_register |

## Common infrastructure
- Telugu-first: i18n present (useLang); voice: say-it, voice-bar, page-audio, patient-audio (chemist and, from PR #636, hospital).
- Common AI with text/voice/photo/documents: partial (bot + ocr-read, read-bill Edge Functions). Sarvam not activated.
- Jobs, Travel, Sanatana AI: working in the bot (jobzone, auto/transport, sanatana_* tables); Travel/auto stays paused by owner.
- 100-day free membership: Missing (business_plans exists; no 100-day mechanism found).

## Open PRs and overlaps
- #611 Bot v90 (mock interview etc.): conflicts, NOT deployed; v98 is live, so it needs a rebase decision, not a merge.
- #597 Chemist business intelligence (optional monthly summary): overlaps Chemist workspace 4 (Accounts).
- #577 Voice engine milestone 1: overlaps Hospital workspace 5 and the bot voice AI; decide before building registration.
- Overlap risk: old "five apps" home (five-apps.ts, PLAN-5-APPS.md) versus the new two independent homes.

## Blocked / needs owner
- Meta WhatsApp: no Flows, no paid One Essential; photo/prescription policy question not answered by Meta.
- Real-phone acceptance for every screen (owner). Hospital demo with synthetic data does not exist yet.

## Proposed sequence (non-destructive)
1. Add /chemist-home and /hospital-home as new routes (new files, no deletions), listed in KEPT_SECTIONS, each a tile grid of the 8 / 5 workspaces linking to existing screens; unbuilt ones show "coming soon".
2. Then workspace by workspace, smallest gap first: Hospital Vault tables (migration, security audit first), voice registration, 100-day membership.
3. Every DB change: dry run, security-audit.sql update, owner "Apply migration".
