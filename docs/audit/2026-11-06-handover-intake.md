# Handover intake check — 6 Nov 2026

Scope: first pass by the incoming developer after the "Fingertip Control Centre" handover. This builds on
`COMPLETE-IMPLEMENTATION-REGISTER.md` (same date). It does not replace it.

## Baseline (branch `claude/audit-migration-parity`, from `main` d95edc4)

| Check | Result |
|---|---|
| `bun run test` | PASS, 553 tests, 0 failures |
| `bun run typecheck` | PASS |
| `bun run build` | PASS |
| SQL access tests on a fresh local Postgres 16 (`scripts/local-db-test.sh`) | **FAIL on `main`** (migration replay broke at file 47). **PASS after this branch**: 50 migrations applied, 374 PASS, 0 FAIL, concurrency race passed |
| Live Supabase security advisor | No unexpected findings. 22 "RLS on, no policy" tables are RPC-only by design; 3 anon-callable functions are intentional (`am_directory_editor`, `preview_join_code`, `request_pilot_access`). Leaked-password protection is OFF (owner setting in Supabase Auth). |

## Defects found and fixed in this branch

1. **FAIL → fixed: the repo could not rebuild the live database.** 14 migrations applied on live
   (2–6 Nov) were missing from the repo, including the tables the app already uses:
   `order_attachments`, `care_inquiries`, `pilot_access_requests`, `platform_owners`
   (owner module switch), `special_watch_*` (special-drug watch), vital-check provenance/sleep,
   `get_connect_contacts`, FK indexes and the shop-accounts grant hardening. They were recovered from
   the live ledger read-only, and every file was checked against an MD5 of the live statement.
2. **FAIL → fixed: migration order.** `owner_observations` was filed as `20261106150000` but is
   `20261106075332` on live, so the hardening migration ran before the table existed. The file was renamed
   to its live version. The content was already byte-identical.
3. **FAIL → fixed and LIVE (20261106173648): storage buckets outside migrations.**
   `chemist-captures` (the Photo Desk bucket) and `account-bills` existed only on live, and `shop-photos`
   and `chemist-captures` limits had been changed by hand. New migration `20261106190000_storage_bucket_parity.sql`
   records them. **Security:** live `account-bills` accepts any file type. The migration restricts it to
   photos + PDF, which is all the app uploads. The owner approved it and it was applied on 6 Nov 2026.
4. Stale test: `90_uploads_care_verification.sql` expected the pre-2 Nov 10 MB limits. It now matches live.

Known remaining limit: on a brand-new empty Supabase project, `20261102044652` still expects
`chemist-captures` to already exist (the local stub provides it). Restoring from a full backup is unaffected.
A clean-room bootstrap needs the bucket created first. This is documented and not fixed, because live
migration versions cannot be reordered.

## Chemist Photo Desk pilot — status against the handover spec

| Requirement | Status | Evidence |
|---|---|---|
| Independent chemist login | PASS (code) / live acceptance pending | pilot access codes, `create_my_workspace`, business-scoped RLS |
| Take or upload product photo | PASS (code) | `/shop-stock`, private `chemist-captures` bucket, path checked against shop + draft |
| OCR reads details | PASS (code) | on-phone Tesseract with glare correction; optional Gemma or Meta AI handoff, both consented |
| Chemist reviews/corrects | PASS (code) | editable fields; OCR only fills empty fields |
| Chemist confirms | PASS (code) | `confirm_chemist_capture` refuses unless the confirm box is ticked |
| Submission history | PASS (own drafts) | History step lists the person's own drafts per shop |
| Authorised reviewer approves or requests correction | BUILT, database LIVE (7 Nov) | `/photo-review` + migration `20261106200000_photo_desk_review.sql` (24 SQL tests). Shop owner/admin or platform owner reviews, never the submitter |
| Fields: name, brand, strength, pack, image ref, extracted text, date, review status | PASS (code) | brand and strength fields added; the on-phone read text is stored (max 4,000 characters) and shown to the reviewer |
| Pilot data separate from production | PARTIAL | pilot users get their own pilot businesses (tenant = `business_id`), but there is no explicit pilot flag to filter or purge |

Tenant model note: the handover asks for `tenant_id`. This codebase uses `business_id` for the same
purpose, enforced by RLS (`is_business_member`) and by security-definer RPCs that check membership with
`auth.uid()`. No browser-supplied ID is trusted on its own. Renaming the column would be churn with no
security benefit.

## Still open

1. Database part of the reviewer step is live (owner ran it in the SQL Editor on 7 Nov; all columns, functions, triggers and the photo policy verified). Still to do: add its row (version 20261106200000) to `supabase_migrations.schema_migrations` so the ledger matches the repo.
2. Merge this branch to `main` so Lovable publishes the new screens.
3. Add an explicit pilot flag on businesses if pilot data must be filtered or purged separately.
4. Turn on leaked-password protection in Supabase Auth settings.
