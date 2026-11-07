-- Per-shop Claude reading share (20261107114707). Synthetic data only.
-- S1 = staff of shop A, O2 = owner of shop B, PO = platform owner.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000009c1', 'cq-staff@example.test'),
  ('00000000-0000-0000-0000-0000000009c2', 'cq-other@example.test'),
  ('00000000-0000-0000-0000-0000000009c3', 'cq-platform@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-0000000009c3');
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-0000000000c1', 'chemist', 'ZZ Quota Shop A'),
  ('90000000-0000-0000-0000-0000000000c2', 'chemist', 'ZZ Quota Shop B');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000009c1', 'staff'),
  ('90000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-0000000009c2', 'owner');
insert into public.chemist_capture_drafts(id, business_id, created_by, operation, photos, details) values
  ('9c000000-0000-0000-0000-000000000001', '90000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000009c1', 'product', '[]', '{}'),
  ('9c000000-0000-0000-0000-000000000002', '90000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000009c1', 'purchase', '[]', '{}');

select t.ok('tables are closed to signed-in users and visitors',
  not has_table_privilege('authenticated', 'public.claude_read_usage', 'SELECT')
  and not has_table_privilege('authenticated', 'public.claude_read_usage', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.claude_read_limits', 'INSERT')
  and not has_table_privilege('anon', 'public.claude_read_usage', 'SELECT'));
select t.ok('visitors cannot claim reads', not has_function_privilege('anon', 'public.claim_claude_read(uuid)', 'EXECUTE'));

select t.as_user('00000000-0000-0000-0000-0000000009c1');
select t.ok('default share is 500 with nothing used', (select used = 0 and monthly_limit = 500 from public.my_claude_read_share('90000000-0000-0000-0000-0000000000c1')));
select t.ok('staff claims a read for own product draft', public.claim_claude_read('9c000000-0000-0000-0000-000000000001'));
select t.ok('use is counted', (select used from public.my_claude_read_share('90000000-0000-0000-0000-0000000000c1')) = 1);
select t.ok('purchase drafts cannot use Claude', t.fails($$select public.claim_claude_read('9c000000-0000-0000-0000-000000000002')$$, 'not_allowed'));
select t.ok('staff cannot set limits', t.fails($$select public.set_claude_read_limit('90000000-0000-0000-0000-0000000000c1', 9999)$$, 'not_allowed'));
select t.ok('staff cannot list all shops', t.fails('select * from public.list_claude_read_shares()', 'not_allowed'));
select t.ok('staff cannot read the counter table', t.fails('select * from public.claude_read_usage'));
select t.ok('staff cannot see another shop share', t.fails($$select * from public.my_claude_read_share('90000000-0000-0000-0000-0000000000c2')$$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000009c2');
select t.ok('another shop cannot claim on this shop draft', t.fails($$select public.claim_claude_read('9c000000-0000-0000-0000-000000000001')$$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000009c3');
select t.ok('platform owner sets shop A to 2 a month', public.set_claude_read_limit('90000000-0000-0000-0000-0000000000c1', 2) = 2);
select t.ok('limit must be sensible', t.fails($$select public.set_claude_read_limit('90000000-0000-0000-0000-0000000000c1', -1)$$, 'bad_limit'));
select t.ok('platform owner sees both shops with use and limit',
  (select count(*) from public.list_claude_read_shares() where shop_name like 'ZZ Quota%') = 2
  and (select used = 1 and monthly_limit = 2 from public.list_claude_read_shares() where business_id = '90000000-0000-0000-0000-0000000000c1'));

select t.as_user('00000000-0000-0000-0000-0000000009c1');
select t.ok('second read fits the share', public.claim_claude_read('9c000000-0000-0000-0000-000000000001'));
select t.ok('third read is refused once the share is used', not public.claim_claude_read('9c000000-0000-0000-0000-000000000001'));
select t.ok('refused reads are not counted', (select used from public.my_claude_read_share('90000000-0000-0000-0000-0000000000c1')) = 2);
reset role;
select t.ok('limit change is audited', (select count(*) from public.audit_logs where entity_type = 'claude_read_limit' and business_id = '90000000-0000-0000-0000-0000000000c1') = 1);
select t.ok('shop B share untouched', not exists (select 1 from public.claude_read_usage where business_id = '90000000-0000-0000-0000-0000000000c2'));
