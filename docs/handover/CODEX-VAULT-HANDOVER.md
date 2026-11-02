# Codex handover — Patient vault (2 Nov 2026)

Repo: Sridhar-2222/rx-at-your-fingertips · Branch: `claude/chemist-patient-vault` (built on `claude/non-lovable-fixes`). Not merged to main.
Supabase project: fsftbvchnifshndssowe. Read AGENTS.md, supabase/AGENTS.md first.

## Owner rules
No merge to main, no deploy, no live DB change without Sridhar's OK. Never force-push (Lovable sync). Keep EN/TE text in src/lib/*-content.ts. Simple for laymen.

## Done (tested, NOT live)
- Migration `supabase/migrations/20261102020000_shop_patient_vault.sql`: table shop_patient_files, private bucket shop-patient-files (<business>/<patient>/<file>), RPCs list_shop_patients, add_shop_patient_file, delete_shop_patient_file (owner/admin), list_my_shop_files (patient), helper shop_patient_upload_ok. RLS: shop members + that patient only; new files only while patient is joined.
- Page `/shop-vault` (src/routes/_authenticated/shop-vault.tsx, text in src/lib/shop-vault-content.ts): patient list + search, open file (60 s signed URL), add photo/PDF, remove (owner/admin).
- Home tiles: "Patient vault" first on chemist home; "My vault" on patient home (→ /my-health).
- Tests: `bun test src/lib` 324/324; `PGURL=postgres://...localhost... scripts/local-db-test.sh` all pass (incl. supabase/tests/95_shop_patient_vault.sql, 21 checks). Build + typecheck OK.

## Already live today
- 36 FK indexes (20261102010000). am_directory_editor anon access was revoked then RESTORED (20261102011500) — it MUST stay anon: public care_listings read policy calls it.

## Next job (owner decided 2 Nov): same vault for ALL business partners
Owner wants the identical vault on chemist, distributor, doctor (clinic) and hospital pages. Waiting for his final "yes" on this plan:
1. Allow patients to join any business kind: remove/relax `kind = 'chemist'` checks in join_shop, shop_join_code, rotate_shop_join_code, preview_join_code (migration 20261029152020 lines ~84,108,127,138). Keep pre-orders (submit_preorder etc.) chemist-only.
2. /shop-vault: show all the user's businesses, not only kind "chemist"; rename UI text from "shop" to neutral "business" where needed (EN/TE).
3. Add shopVault tile to distributor, hospital, clinic in src/lib/role-home.ts TASKS; update role-home.test.ts; add join-code screen access for those kinds (currently /patient-orders, chemist-only).
4. Extend supabase/tests/95_shop_patient_vault.sql with a clinic and a distributor case + cross-business isolation.
5. Then ask owner for "apply"; apply 20261102020000 + the new migration together; re-run Supabase security advisor.

## Other open items
See docs/handover/NON-LOVABLE-FIXES.md (#6–10) and HANDOVER-2-NOV.md. Owner tasks: enable leaked-password protection; save GEMMA_API_KEY for photo reader.
