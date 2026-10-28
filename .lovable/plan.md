# Plan: move 4SAI Sai Stock into Rx Fingertip (phased, nothing cut over yet)

Status: planning only. Nothing is built, copied, or switched off. AppSheet, the 4SAI-SHOP33 Google Sheet, Drive photos and the Apps Script jobs keep running until the last gate passes.

## What I checked (read-only)
- Sai Stock code snapshot: `docs/APPSHEET-STOCK-MODEL.md` (29-column contract), `docs/RUNBOOK.md` (status "NOT cut over", gates 1–6), `docs/sql/video-clips.sql` (owner-run only, never run).
- Sai Stock uses its own Supabase (zpbpacxsmztxtgnvigto): `shops`, `members`, `invites`, `products`, `stock_items`, private bucket `shop-files`, helpers `in_shop()`, `is_shop_admin()`, `is_chief()`, plus `distributors`, `chemist_access`, and hospital `h_*` tables that must never be touched.
- Rx Fingertip Supabase (fsftbvchnifshndssowe): `businesses`, `business_members`, `distributor_stock`, `stock_uploads`, `master_products`, orders/bills tables. All empty at last check. No storage buckets.
- The OCR photo reader and Ask Fingertip are not built. No fake versions will be added.

## Decision needed: copy the data, or read it from the old database?
- **Option A (recommended): one-way copy into Rx Fingertip.** Rx Fingertip becomes the main app with its own data, and the old database stays untouched as a backup. This needs one controlled export from the source.
- **Option B: read the old database from the Rx Fingertip server.** No copy, but Rx Fingertip would depend on the old project and need a server-only key for it. It makes tenant isolation harder to prove. Only worth using for a short read-only check period.
- Either way, the Rx Fingertip Supabase connection is never swapped to the old URL.

## Phases and gates (each one needs your sign-off before the next starts)

**Phase 0: freeze facts (read-only)**
- Export the Sheet "stock" tab (17 unique entry IDs, 2 missing Shop/Bin, 6 CHECK PHOTO) and the source `stock_items` (the "15 rows imported" claim is still unverified) as dated files, plus a list of photo files with size and hash.
- Keep an independent backup outside both Supabase projects: Sheet copy, database dump and photo archive, owner-held.
- Gate 0: row counts and hashes are recorded, and you confirm the backup opens.

**Phase 1: new tables in Rx Fingertip (additive only, needs your approval)**
- `shops` (id, business_id → businesses, code 'SHOP33' / 'MEGA', name).
- `shop_staff` (shop_id, user_id, role staff|shop_admin). Roles stay in their own table.
- `stock_entries`: 29 typed columns mapped as in the contract (entry_date, shop_id, bin_no, entered_by, product_name, company, pack_size, batch_no, expiry_date, mrp, qty, front_photo, back_photo, mfg_date, ai_status, ai_processed_at, ai_error, ingredient, review_status, ocr_retry_count, ocr_raw, review_notes, reviewed_by, reviewed_at), plus `source_entry_id` (unique), `source='appsheet:<id>'`, created_at and updated_at.
- `stock_entry_source_rows` (entry_id, raw_cells jsonb with all 29 original cells exactly as exported, header_version, imported_at). Keeps the raw Photo, Source, Expiry Group, Review Status and OCR Error cells.
- `photo_transfers` (entry_id, side, legacy_ref, new_path, size_bytes, sha256, verified_at).
- `import_runs` (id, file_sha256, counts, status, run_by).
- Private bucket `shop-files`, path `<shop_id>/stock/...`. Read and write only for that shop's staff; photos open only through short-lived signed links.
- Access rules: staff see and edit only their shop's rows; no deletes, junk instead; the import tables can only be written by the server.
- Existing tables are left unchanged.

**Phase 2: dry-run reconciliation**
- Use the existing `reconcile-dry-run` logic with Sheet, source database and Rx Fingertip.
- Flag missing rows, duplicates, orphans and changed fields. Never merge quantities or guess values. Quarantined rows (missing shop or bin, unknown shop, CHECK PHOTO) come in only as unreviewed drafts.
- Gate 2: zero unexplained differences, and you sign off.

**Phase 3: import and photos**
- Import with `import_runs` as the record, safe to re-run (unique source_entry_id).
- Copy photos to `shop-files/<shop_id>/stock/legacy/<id>-<side>.jpg` without overwriting, check the hash, and only then update the photo path. Drive originals are never deleted.
- Gate 3: every count and hash matches.

**Phase 4: app screens in Rx Fingertip (signed-in only)**
- `/stock` (list, newest first), `/stock/add` (front photo required; a draft can be saved without the back photo), `/stock/$id` (detail and human verify), `/stock/check` (Needs checking), `/stock/expiry`, `/stock/reports`, `/stock/staff` (shop admin only).
- Re-read and Ask Fingertip appear as "Coming soon" and send no requests.
- Video clips stay out of scope for now.

**Phase 5: isolation and pilot (Shop 33 and Mega)**
- Direct requests with real staff logins, not just the app screens, must show that Shop 33 cannot read or change Mega rows or photos and Mega cannot reach Shop 33's, that someone outside a shop can update 0 rows, and that signed links expire.
- One real two-photo entry per shop on a phone, plus tests for failed upload, lost connection, double tap and CHECK PHOTO sign-off.

**Phase 6: cutover**
- Only after gates 0–5, and once Sales Slips and Ask Fingertip are resolved or you explicitly leave them out.
- Freeze AppSheet edits, run a final dry run, then move staff over. Pause AppSheet; do not delete it.
- Rollback: staff go back to AppSheet, which stays intact. Rows added in Rx Fingertip stay and are reconciled back by hand. Nothing is deleted.

## Acceptance tests (kept in the project)
- The header contract has exactly 29 columns in source order.
- The raw-row helper keeps every cell byte-for-byte.
- The mapper never rounds exact dates and never turns a staff name into a user ID.
- Missing shop, bin, back photo, batch, expiry or MRP gives Needs checking.
- The duplicate front-photo path is flagged, and quantities are not merged.
- Re-importing the same file changes no rows.
- Shop isolation is checked with direct requests for both shops.

## Blocked, waiting on you
- I cannot read the source Supabase (zpbpacxsmztxtgnvigto) from here. Live row counts, its schema, its access rules, the `shop-files` contents and the `products` table are all unverified. I need either an owner-run export (CSV plus a photo archive) or your choice of Option B with a server-only key added by you.
- The Google Sheet needs a Google Sheets connection, read-only.
- The real logins for Shop 33 and Mega staff, needed for the isolation tests.
- The OpenAI key "Fingertip Assistant" has no saved copy, so the photo reader stays unbuilt.
- Decisions: A or B, and whether `stock_entries` should link to the Rx Fingertip `businesses` table, as proposed.
