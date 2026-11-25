-- Security follow-up (20261125095054 + 20261125120000). Synthetic data only.
-- O = owner of shop A, S = staff of A.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000005f001', 'sf-owner@example.test'),
  ('00000000-0000-0000-0000-00000005f002', 'sf-staff@example.test');
insert into public.businesses(id, legal_name, kind) values ('00000000-0000-0000-0000-00000005fb01', 'ZZ Security Shop', 'chemist');
insert into public.business_members(business_id, user_id, role) values
  ('00000000-0000-0000-0000-00000005fb01', '00000000-0000-0000-0000-00000005f001', 'owner'),
  ('00000000-0000-0000-0000-00000005fb01', '00000000-0000-0000-0000-00000005f002', 'staff');

-- Staff cannot mark stock checked by writing the table; they can save it for the owner's check.
select t.as_user('00000000-0000-0000-0000-00000005f002');
select t.ok('sf: staff direct verify is refused', t.fails($$insert into public.shop_stock_entries(business_id, product_name, quantity, review_status) values ('00000000-0000-0000-0000-00000005fb01', 'SF A', 1, 'verified')$$, 'verify_needs_owner'));
insert into public.shop_stock_entries(business_id, product_name, quantity, review_status) values ('00000000-0000-0000-0000-00000005fb01', 'SF B', 1, 'needs_review');
select t.ok('sf: staff saves for the owner''s check', exists(select 1 from public.shop_stock_entries where product_name = 'SF B' and review_status = 'needs_review'));
-- Inside photo Check & confirm (the flag confirm_chemist_capture sets) a staff insert may be verified.
select set_config('rxf.capture_confirm', 'on', true);
insert into public.shop_stock_entries(business_id, product_name, quantity, review_status) values ('00000000-0000-0000-0000-00000005fb01', 'SF C', 1, 'verified');
select set_config('rxf.capture_confirm', 'off', true);
select t.ok('sf: Check & confirm path still verifies for staff', exists(select 1 from public.shop_stock_entries where product_name = 'SF C' and review_status = 'verified'));
select t.ok('sf: the flag never lets staff verify an existing row', t.fails($$update public.shop_stock_entries set review_status = 'verified' where product_name = 'SF B'$$, 'verify_needs_owner'));

-- The owner can mark stock checked.
select t.as_user('00000000-0000-0000-0000-00000005f001');
update public.shop_stock_entries set review_status = 'verified' where product_name = 'SF B';
select t.ok('sf: owner marks checked', exists(select 1 from public.shop_stock_entries where product_name = 'SF B' and review_status = 'verified'));

-- Training videos: rules now check the uploader's own folder.
reset role;
select t.ok('sf: video row update keeps the file in the uploader''s folder', (select with_check from pg_policies where policyname = 'edu_update_own') ilike '%split_part(file_path%');
select t.ok('sf: bucket read checks the uploader''s folder', (select qual from pg_policies where policyname = 'edu_vid_read') ilike '%uploaded_by%');

-- Shop requests: frozen fields, owner changes status, customer only cancels.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000005f003', 'sf-bsowner@example.test'),
  ('00000000-0000-0000-0000-00000005f004', 'sf-bscustomer@example.test');
insert into public.bs_shops(id, word, name, owner_id, active) values ('00000000-0000-0000-0000-00000005fc01', 'ZZSF', 'ZZ SF Sarees', '00000000-0000-0000-0000-00000005f003', true);
select t.as_user('00000000-0000-0000-0000-00000005f004');
insert into public.bs_requests(id, shop_id, note) values ('00000000-0000-0000-0000-00000005fd01', '00000000-0000-0000-0000-00000005fc01', 'red saree');
select t.ok('sf: customer cannot mark own request done', t.fails($$update public.bs_requests set status = 'done' where id = '00000000-0000-0000-0000-00000005fd01'$$, 'not_allowed'));
select t.ok('sf: customer cannot change the note after sending', t.fails($$update public.bs_requests set note = 'x' where id = '00000000-0000-0000-0000-00000005fd01'$$, 'request_frozen'));
select t.as_user('00000000-0000-0000-0000-00000005f003');
select t.ok('sf: owner cannot move a request to another customer', t.fails($$update public.bs_requests set customer_id = '00000000-0000-0000-0000-00000005f003' where id = '00000000-0000-0000-0000-00000005fd01'$$, 'request_frozen'));
update public.bs_requests set status = 'called' where id = '00000000-0000-0000-0000-00000005fd01';
select t.ok('sf: owner changes status', (select status from public.bs_requests where id = '00000000-0000-0000-0000-00000005fd01') = 'called');
