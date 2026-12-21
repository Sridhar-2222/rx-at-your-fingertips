# Fingertip AI Store — Pharmacy Pack staging slice

Date: 20 December 2026 (IST)
Branch: `codex/fingertip-ai-store-pharmacy-staging-20261220`
Repository: `Sridhar-2222/rx-at-your-fingertips`

## What is included

- A responsive, Telugu-ready layout direction for the Pharmacy Pack.
- Role switcher for Chemist, Patient, Distributor, Doctor/Clinic and Promoter.
- Four first-level work areas: Stock Box, Drug Bank, Expiry & reminders, Accounts/ERP.
- Action queue for uploads, shortage review and Device AI.
- Bottom owner navigation: Data Store, Tools, Add/composer, Circles and Owner.
- Local-only interactions in the preview: role switching, card search and toast confirmations.

Preview file: `docs/previews/fingertip-ai-store-pharmacy-pack-2026-12-20.html`

## Intended next implementation

1. Convert this visual slice into a route/component inside the existing TanStack app.
2. Connect cards to existing routes and verified Supabase tables.
3. Add the generic Store Box owner console: Apps, Data Store, AI Packages, Tools Catalog, Roles, Work, Releases and Settings.
4. Keep `Excluded_Banned_Info` out of all user-facing pharmacy queries.
5. Add RLS and pharmacist sign-off before exposing Knowledge sheets.
6. Run tests/build on a staging branch and open a draft PR only; no production merge or database migration is included here.

## Data boundary

The preview uses display-only counts from the dated master context. It does not import medicine data, call Supabase, or make clinical claims. Live counts and tables must be verified before wiring them into the UI.
