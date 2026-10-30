-- Prescription reading access and safety rules (existing tables from 20261028172216). Synthetic data only.
-- PA = patient A, PB = patient B, SO = shop owner, SS = shop staff, XO = other shop owner.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000007a1', 'rx-patient-a@example.test'),
  ('00000000-0000-0000-0000-0000000007b1', 'rx-patient-b@example.test'),
  ('00000000-0000-0000-0000-0000000007c1', 'rx-shop-owner@example.test'),
  ('00000000-0000-0000-0000-0000000007c2', 'rx-shop-staff@example.test'),
  ('00000000-0000-0000-0000-0000000007e1', 'rx-other-owner@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('70000000-0000-0000-0000-00000000000c', 'chemist', 'ZZ Rx Shop'),
  ('70000000-0000-0000-0000-00000000000e', 'chemist', 'ZZ Rx Other Shop');
insert into public.business_members(business_id, user_id, role) values
  ('70000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000007c1', 'owner'),
  ('70000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000007c2', 'staff'),
  ('70000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-0000000007e1', 'owner');
insert into public.master_products(id, catalog_key, product_name, normalized_name, catalog_status) values
  ('7a000000-0000-0000-0000-000000000001', 'zz-unverified-1', 'ZZ Unverified Product', 'zzunverifiedproduct', 'unverified');
create temp table rxv(k text primary key, val text);
grant all on rxv to anon, authenticated;

-- Patient A: private prescription.
select t.as_user('00000000-0000-0000-0000-0000000007a1');
select t.ok('consent is required', t.fails($q$insert into public.prescriptions(title, consent_at, file_sha256, page_count) values ('x', null, repeat('a',64), 1)$q$));
with n as (insert into public.prescriptions(title, consent_at, file_sha256, page_count, status)
  values ('ZZ synthetic A', now(), repeat('a', 64), 1, 'reviewed') returning id, status)
insert into rxv select 'pa', id::text from n;
select t.ok('a new prescription always starts as needs_review', (select status = 'needs_review' from public.prescriptions where id = (select val::uuid from rxv where k='pa')));
select t.ok('same file twice in the same space is refused', t.fails($q$insert into public.prescriptions(title, consent_at, file_sha256, page_count) values ('dup', now(), repeat('a',64), 1)$q$, 'duplicate'));
insert into public.prescription_lines(prescription_id, line_no, raw_text, medicine_name, source, verify_status)
  values ((select val::uuid from rxv where k='pa'), 1, 'Tab Dolo 650', 'Dolo', 'ocr', 'confirmed');
select t.ok('an OCR line is always stored as unverified, even if sent as confirmed',
  (select verify_status = 'unverified' and confirmed_by is null from public.prescription_lines where prescription_id = (select val::uuid from rxv where k='pa') and line_no = 1));
select t.ok('a line cannot be confirmed without a medicine name', t.fails(format($q$insert into public.prescription_lines(prescription_id, line_no, raw_text, verify_status) values (%L, 2, '??', 'confirmed')$q$, (select val from rxv where k='pa')), 'needs medicine name'));
update public.prescription_lines set verify_status = 'confirmed' where prescription_id = (select val::uuid from rxv where k='pa') and line_no = 1;
select t.ok('confirming records who confirmed and when (set by the database)',
  (select confirmed_by = '00000000-0000-0000-0000-0000000007a1' and confirmed_at is not null from public.prescription_lines where prescription_id = (select val::uuid from rxv where k='pa') and line_no = 1));
select t.ok('only verified catalogue products can be matched', t.fails(format($q$update public.prescription_lines set matched_product_id = '7a000000-0000-0000-0000-000000000001' where prescription_id = %L$q$, (select val from rxv where k='pa')), 'verified catalogue'));
with d as (delete from public.prescription_lines where prescription_id = (select val::uuid from rxv where k='pa') and line_no = 1 returning 1)
select t.ok('a confirmed line cannot be deleted', count(*) = 0) from d;

-- Other people cannot see it.
select t.as_user('00000000-0000-0000-0000-0000000007b1');
select t.ok('another patient sees none of it', t.rows($q$select 1 from public.prescriptions$q$) = 0 and t.rows($q$select 1 from public.prescription_lines$q$) = 0);
select t.ok('another patient cannot add lines to it', t.fails(format($q$insert into public.prescription_lines(prescription_id, line_no, raw_text) values (%L, 5, 'x')$q$, (select val from rxv where k='pa'))));
select t.as_user('00000000-0000-0000-0000-0000000007c1');
select t.ok('a shop cannot see a patient''s private prescription', t.rows(format($q$select 1 from public.prescriptions where id = %L$q$, (select val from rxv where k='pa'))) = 0);

-- Shop prescriptions: members only; kept for audit.
select t.as_user('00000000-0000-0000-0000-0000000007c2');
with n as (insert into public.prescriptions(title, business_id, consent_at, file_sha256, page_count)
  values ('ZZ synthetic shop', '70000000-0000-0000-0000-00000000000c', now(), repeat('b', 64), 1) returning id)
insert into rxv select 'shop', id::text from n;
insert into public.prescription_lines(prescription_id, line_no, raw_text, medicine_name, source)
  values ((select val::uuid from rxv where k='shop'), 1, 'Cap Amoxyclav 625 BD', 'Amoxyclav', 'manual');
select t.as_user('00000000-0000-0000-0000-0000000007c1');
select t.ok('the shop owner sees the staff''s shop prescription', t.rows(format($q$select 1 from public.prescription_lines where prescription_id = %L$q$, (select val from rxv where k='shop'))) = 1);
with d as (delete from public.prescriptions where id = (select val::uuid from rxv where k='shop') returning 1)
select t.ok('shop prescriptions cannot be deleted (audit trail)', count(*) = 0) from d;
select t.ok('cannot create a prescription for a shop you do not belong to', t.fails($q$insert into public.prescriptions(title, business_id, consent_at, file_sha256, page_count) values ('x', '70000000-0000-0000-0000-00000000000e', now(), repeat('c',64), 1)$q$));
select t.as_user('00000000-0000-0000-0000-0000000007e1');
select t.ok('another shop sees none of it', t.rows($q$select 1 from public.prescriptions$q$) = 0 and t.rows($q$select 1 from public.prescription_lines$q$) = 0);
select t.as_user(null);
select t.ok('visitors cannot read prescriptions (no rows, or no access once grants are hardened)', t.fails($q$select 1 from public.prescriptions$q$) or t.rows($q$select 1 from public.prescriptions$q$) = 0);
reset role;
select t.ok('audit rows for prescription lines hold no medicine text',
  not exists (select 1 from public.audit_logs where entity_type in ('prescriptions','prescription_lines') and (details::text ilike '%dolo%' or details::text ilike '%amoxyclav%' or details::text ilike '%synthetic%'))
  and exists (select 1 from public.audit_logs where entity_type = 'prescription_lines'));
