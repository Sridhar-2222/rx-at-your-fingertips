-- Session 3 probe for PR #738 (chemist codes). Synthetic data only, isolated staging database.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000a3201', 's3c-platform@example.test'),
  ('00000000-0000-0000-0000-0000000a3202', 's3c-chem@example.test'),
  ('00000000-0000-0000-0000-0000000a3203', 's3c-customer@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-0000000a3201') on conflict do nothing;
insert into public.businesses(id, kind, legal_name) values ('0000007c-0000-0000-0000-0000000023c1', 'chemist', 'Mega Pharmacy S3');
insert into public.business_members(business_id, user_id, role) values ('0000007c-0000-0000-0000-0000000023c1', '00000000-0000-0000-0000-0000000a3202', 'owner');
select t.as_user('00000000-0000-0000-0000-0000000a3201');
select t.ok('S3c-1 platform owner issues a code', public.cc_issue('0000007c-0000-0000-0000-0000000023c1', 'mega') ~ '^MEGA-[0-9]{4}$');
reset role;
select t.as_user('00000000-0000-0000-0000-0000000a3203');
select t.ok('S3c-3 a customer cannot read the codes table', t.fails('select 1 from public.chemist_codes'));
select t.ok('S3c-4 a customer cannot see the list of customers using a code', t.fails('select * from public.customer_chemists'));
-- S3c-5: a cancelled code cannot be activated
select t.as_user('00000000-0000-0000-0000-0000000a3201');
select public.cc_cancel('0000007c-0000-0000-0000-0000000023c1');
select t.as_user('00000000-0000-0000-0000-0000000a3203');
select t.ok('S3c-5 a cancelled code cannot be activated', t.fails(format('select public.cc_activate(%L)', 'MEGA-0000'), 'bad_code'));
-- S3c-6: a chemist member cannot list the customers of the shop (no such function for shops)
select t.as_user('00000000-0000-0000-0000-0000000a3202');
select t.ok('S3c-6 a chemist cannot list customers who used the code', t.fails('select * from public.customer_chemists', null));
reset role;
