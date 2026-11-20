-- Owners find staff photos (20261120090000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000b61', 'fp-owner@example.test'),
  ('00000000-0000-0000-0000-000000000b62', 'fp-staff@example.test'),
  ('00000000-0000-0000-0000-000000000b63', 'fp-staff2@example.test'),
  ('00000000-0000-0000-0000-000000000b64', 'fp-other@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-000000000b61', 'chemist', 'ZZ Find Shop'),
  ('90000000-0000-0000-0000-000000000b62', 'chemist', 'ZZ Find Other');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-000000000b61', '00000000-0000-0000-0000-000000000b61', 'owner'),
  ('90000000-0000-0000-0000-000000000b61', '00000000-0000-0000-0000-000000000b62', 'staff'),
  ('90000000-0000-0000-0000-000000000b61', '00000000-0000-0000-0000-000000000b63', 'staff'),
  ('90000000-0000-0000-0000-000000000b62', '00000000-0000-0000-0000-000000000b64', 'owner');
insert into public.chemist_capture_drafts(id, business_id, created_by, operation, photos, details) values
  ('9b600000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-000000000b61', '00000000-0000-0000-0000-000000000b62', 'product', '[]', '{"product_name":"Dolo 650"}'),
  ('9b600000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-000000000b61', '00000000-0000-0000-0000-000000000b62', 'purchase', '[]', '{"supplier":"Ramesh"}'),
  ('9b600000-0000-0000-0000-000000000003', '90000000-0000-0000-0000-000000000b61', '00000000-0000-0000-0000-000000000b62', 'sale', '[]', '{}'),
  ('9b600000-0000-0000-0000-000000000004', '90000000-0000-0000-0000-000000000b61', '00000000-0000-0000-0000-000000000b63', 'product', '[]', '{"product_name":"Pan 40"}');
insert into storage.objects(bucket_id, name) values
  ('chemist-captures', '90000000-0000-0000-0000-000000000b61/9b600000-0000-0000-0000-000000000001/front.jpg'),
  ('chemist-captures', '90000000-0000-0000-0000-000000000b61/9b600000-0000-0000-0000-000000000003/front.jpg');

select t.ok('visitors cannot call', not has_function_privilege('anon', 'public.find_capture_photos(uuid)', 'EXECUTE'));
select t.as_user('00000000-0000-0000-0000-000000000b61');
select t.ok('owner finds staff product + bill, not sale slip', (select count(*) from public.find_capture_photos('90000000-0000-0000-0000-000000000b61')) = 3
  and not exists (select 1 from public.find_capture_photos('90000000-0000-0000-0000-000000000b61') where operation = 'sale'));
select t.ok('owner sees staff product photo file', (select count(*) from storage.objects where name like '90000000-0000-0000-0000-000000000b61/9b600000-0000-0000-0000-000000000001/%') = 1);
select t.ok('owner cannot see sale slip file', (select count(*) from storage.objects where name like '90000000-0000-0000-0000-000000000b61/9b600000-0000-0000-0000-000000000003/%') = 0);
select t.ok('drafts table policy unchanged for owner', (select count(*) from public.chemist_capture_drafts where business_id = '90000000-0000-0000-0000-000000000b61') = 0);
select t.as_user('00000000-0000-0000-0000-000000000b63');
select t.ok('staff finds only own', (select count(*) from public.find_capture_photos('90000000-0000-0000-0000-000000000b61')) = 1);
select t.ok('staff cannot see other staff photo file', (select count(*) from storage.objects where name like '90000000-0000-0000-0000-000000000b61/9b600000-0000-0000-0000-000000000001/%') = 0);
select t.as_user('00000000-0000-0000-0000-000000000b64');
select t.ok('other shop owner refused', t.fails($$select * from public.find_capture_photos('90000000-0000-0000-0000-000000000b61')$$, 'not_allowed'));
select t.ok('other shop owner sees no files', (select count(*) from storage.objects where name like '90000000-0000-0000-0000-000000000b61/%') = 0);
reset role;
