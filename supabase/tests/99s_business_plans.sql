-- Free / Premium plan per business (20261120073000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000009b51', 'bp-staff@example.test'),
  ('00000000-0000-0000-0000-000000009b52', 'bp-other@example.test'),
  ('00000000-0000-0000-0000-000000009b53', 'bp-platform@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-000000009b53');
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-0000000000d1', 'chemist', 'ZZ Plan Shop A'),
  ('90000000-0000-0000-0000-0000000000d2', 'distributor', 'ZZ Plan Dist B');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-000000009b51', 'staff'),
  ('90000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-000000009b52', 'owner');

select t.ok('plan table closed to clients',
  not has_table_privilege('authenticated', 'public.business_plans', 'SELECT')
  and not has_table_privilege('authenticated', 'public.business_plans', 'INSERT')
  and not has_table_privilege('anon', 'public.business_plans', 'SELECT'));
select t.ok('plan_of is internal only', not has_function_privilege('authenticated', 'public.business_plan_of(uuid)', 'EXECUTE'));
select t.ok('visitors cannot read plans', not has_function_privilege('anon', 'public.my_business_plan(uuid)', 'EXECUTE'));

select t.as_user('00000000-0000-0000-0000-000000009b51');
select t.ok('new shop is free', (select plan from public.my_business_plan('90000000-0000-0000-0000-0000000000d1')) = 'free');
select t.ok('member cannot read another shop plan', t.fails($$select * from public.my_business_plan('90000000-0000-0000-0000-0000000000d2')$$, 'not_allowed'));
select t.ok('member cannot set plan', t.fails($$select public.set_business_plan('90000000-0000-0000-0000-0000000000d1', 'premium')$$, 'not_allowed'));
select t.ok('member cannot list plans', t.fails($$select * from public.list_business_plans()$$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-000000009b53');
select t.ok('owner sets premium', public.set_business_plan('90000000-0000-0000-0000-0000000000d1', 'premium') = 'premium');
select t.ok('bad plan refused', t.fails($$select public.set_business_plan('90000000-0000-0000-0000-0000000000d1', 'gold')$$, 'bad_plan'));
select t.ok('expired premium counts as free', public.set_business_plan('90000000-0000-0000-0000-0000000000d2', 'premium', date '2020-01-01') = 'premium'
  and (select plan from public.list_business_plans() where business_id = '90000000-0000-0000-0000-0000000000d2') = 'free');
select t.ok('owner lists both', (select count(*) from public.list_business_plans() where business_name like 'ZZ Plan%') = 2);

select t.as_user('00000000-0000-0000-0000-000000009b51');
select t.ok('member now sees premium', (select plan from public.my_business_plan('90000000-0000-0000-0000-0000000000d1')) = 'premium');
reset role;
select t.ok('plan changes are audited', (select count(*) from public.audit_logs where entity_type = 'business_plan') = 2);
