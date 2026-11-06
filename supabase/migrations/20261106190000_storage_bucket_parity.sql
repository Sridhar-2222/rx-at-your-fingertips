-- Storage bucket parity (audit 6 Nov 2026). NOT YET APPLIED TO PRODUCTION: listed in
-- supabase/tests/pending-migrations.txt; rename to the ledger version after an approved apply.
--
-- 1. chemist-captures (Photo Desk / purchase / sale photos) and account-bills (shop accounts) were
--    created on the live project outside any migration, so a database rebuilt from this repo had
--    no bucket for chemist photo capture. Create them here with the live settings (no-op on live).
-- 2. shop-photos and chemist-captures were raised to 20 MB (shop-photos also HEIC/HEIF) on live outside migrations; record the same values.
-- 3. account-bills accepted ANY file type on live. The app uploads only compressed photos or PDFs
--    (src/lib/shop-accounts-data.ts uploadBill), so the server now enforces the same list,
--    matching the rule that every bucket limits types to what the app accepts.
-- No objects, rows or policies change.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values
  ('chemist-captures', 'chemist-captures', false, 20971520, array[
    'application/msword','application/pdf','application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/heic','image/heif','image/jpeg','image/png','image/webp','text/csv']),
  ('account-bills', 'account-bills', false, 20971520, null)
on conflict (id) do nothing;

update storage.buckets
set file_size_limit = 20971520,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/heic','image/heif']
where id = 'shop-photos';

update storage.buckets set file_size_limit = 20971520 where id = 'chemist-captures';

update storage.buckets
set public = false,
    allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif']
where id = 'account-bills';
