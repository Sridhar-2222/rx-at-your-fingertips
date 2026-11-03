-- Tenant foundation (20261103100000): status/suspension, departments, settings, domains. Synthetic data only.
-- AO = shop A owner, AA = shop A admin, AS = shop A staff, AS2 = second shop A staff, BO = shop B owner.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000096a1', 'tf-a-owner@example.test'),
  ('00000000-0000-0000-0000-0000000096a2', 'tf-a-admin@example.test'),
  ('00000000-0000-0000-0000-0000000096a3', 'tf-a-staff@example.test'),
  ('00000000-0000-0000-0000-0000000096a4', 'tf-a-staff2@example.test'),
  ('00000000-0000-0000-0000-0000000096b1', 'tf-b-owner@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('96000000-0000-0000-0000-00000000000a', 'chemist', 'ZZ TF Shop A'),
  ('96000000-0000-0000-0000-00000000000b', 'distributor', 'ZZ TF Shop B');
insert into public.business_members(business_id, user_id, role) values
  ('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a1', 'owner'),
  ('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a2', 'admin'),
  ('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a3', 'staff'),
  ('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a4', 'staff'),
  ('96000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000096b1', 'owner');
create temp table tf(k text primary key, val uuid);
grant all on tf to anon, authenticated;

select t.ok('new businesses and members start active',
  (select bool_and(status = 'active') from public.businesses where legal_name like 'ZZ TF%')
  and (select bool_and(status = 'active') from public.business_members where business_id = '96000000-0000-0000-0000-00000000000a'));

-- Departments
select t.as_user('00000000-0000-0000-0000-0000000096a3');
select t.ok('staff cannot create a department', t.fails($q$select public.save_department('96000000-0000-0000-0000-00000000000a', null, 'Billing')$q$, 'not_allowed'));
select t.ok('departments table is not writable directly', t.fails($q$insert into public.departments(business_id, name) values ('96000000-0000-0000-0000-00000000000a', 'X')$q$));
select t.as_user('00000000-0000-0000-0000-0000000096b1');
select t.ok('another shop owner cannot create a department in shop A', t.fails($q$select public.save_department('96000000-0000-0000-0000-00000000000a', null, 'Billing')$q$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000096a2');
insert into tf values ('billing', public.save_department('96000000-0000-0000-0000-00000000000a', null, ' Billing '));
insert into tf values ('stores', public.save_department('96000000-0000-0000-0000-00000000000a', null, 'Stores'));
select t.ok('admin creates departments with trimmed names', (select name = 'Billing' from public.departments where id = (select val from tf where k = 'billing')));
select t.ok('duplicate department name (any case) refused', t.fails($q$select public.save_department('96000000-0000-0000-0000-00000000000a', null, 'BILLING')$q$, 'duplicate_name'));
select t.ok('blank department name refused', t.fails($q$select public.save_department('96000000-0000-0000-0000-00000000000a', null, '   ')$q$, 'bad_name'));
select t.ok('admin assigns staff to Billing',
  public.set_member_department('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a3', (select val from tf where k = 'billing'), true) = 'ok');
select t.ok('assigning a non-member of the shop is refused',
  t.fails($q$select public.set_member_department('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096b1', (select val from tf where k = 'billing'), true)$q$, 'not_member'));
select t.as_user('00000000-0000-0000-0000-0000000096b1');
insert into tf values ('b_dept', public.save_department('96000000-0000-0000-0000-00000000000b', null, 'Dispatch'));
select t.ok('a shop B department cannot be used in shop A',
  t.fails($q$select public.set_member_department('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a3', (select val from tf where k = 'b_dept'), true)$q$));
select t.ok('shop B owner sees no shop A departments or assignments',
  t.rows($q$select 1 from public.departments where business_id = '96000000-0000-0000-0000-00000000000a'$q$) = 0
  and t.rows($q$select 1 from public.member_departments where business_id = '96000000-0000-0000-0000-00000000000a'$q$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000096a3');
select t.ok('staff sees own shop departments and assignments',
  t.rows($q$select 1 from public.departments where business_id = '96000000-0000-0000-0000-00000000000a'$q$) = 2
  and t.rows($q$select 1 from public.member_departments where business_id = '96000000-0000-0000-0000-00000000000a'$q$) = 1);
select t.ok('in_department: assigned staff yes, other department no',
  public.in_department('96000000-0000-0000-0000-00000000000a', (select val from tf where k = 'billing'))
  and not public.in_department('96000000-0000-0000-0000-00000000000a', (select val from tf where k = 'stores')));
select t.as_user('00000000-0000-0000-0000-0000000096a2');
select public.save_department('96000000-0000-0000-0000-00000000000a', (select val from tf where k = 'billing'), 'Billing', false);
select t.as_user('00000000-0000-0000-0000-0000000096a3');
select t.ok('switched-off department no longer counts', not public.in_department('96000000-0000-0000-0000-00000000000a', (select val from tf where k = 'billing')));
select t.as_user('00000000-0000-0000-0000-0000000096a2');
select t.ok('cannot assign to a switched-off department',
  t.fails($q$select public.set_member_department('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a4', (select val from tf where k = 'billing'), true)$q$, 'inactive_department'));
select public.save_department('96000000-0000-0000-0000-00000000000a', (select val from tf where k = 'billing'), 'Billing', true);

-- Settings
select t.as_user('00000000-0000-0000-0000-0000000096a3');
select t.ok('staff cannot change settings', t.fails($q$select public.set_business_settings('96000000-0000-0000-0000-00000000000a', '{"lang":"te"}')$q$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000096a1');
select t.ok('owner saves settings', public.set_business_settings('96000000-0000-0000-0000-00000000000a', '{"lang":"te","tiles":["orders"]}') = 'ok');
select t.ok('settings must be a JSON object', t.fails($q$select public.set_business_settings('96000000-0000-0000-0000-00000000000a', '[1,2]')$q$, 'bad_settings'));
select t.ok('settings over 16 KB refused',
  t.fails($q$select public.set_business_settings('96000000-0000-0000-0000-00000000000a', jsonb_build_object('x', repeat('a', 17000)))$q$, 'bad_settings'));
select t.as_user('00000000-0000-0000-0000-0000000096a3');
select t.ok('staff reads own shop settings', (select settings->>'lang' = 'te' from public.business_settings where business_id = '96000000-0000-0000-0000-00000000000a'));
select t.ok('settings table is not writable directly',
  t.fails($q$update public.business_settings set settings = '{}' where business_id = '96000000-0000-0000-0000-00000000000a'$q$)
  or t.rows($q$select 1 from public.business_settings where settings = '{}'::jsonb and business_id = '96000000-0000-0000-0000-00000000000a'$q$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000096b1');
select t.ok('another shop cannot read shop A settings', t.rows($q$select 1 from public.business_settings where business_id = '96000000-0000-0000-0000-00000000000a'$q$) = 0);

-- Domains
select t.as_user('00000000-0000-0000-0000-0000000096a3');
select t.ok('staff cannot request a domain', t.fails($q$select public.request_business_domain('96000000-0000-0000-0000-00000000000a', 'shop-a.example.com')$q$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000096a1');
insert into tf values ('dom', public.request_business_domain('96000000-0000-0000-0000-00000000000a', ' Shop-A.Example.com. '));
select t.ok('owner requests a domain; stored lower-case, pending',
  (select domain_name = 'shop-a.example.com' and verification_status = 'pending' from public.business_domains where id = (select val from tf where k = 'dom')));
select t.ok('malformed domains refused', t.fails($q$select public.request_business_domain('96000000-0000-0000-0000-00000000000a', 'not a domain')$q$, 'bad_domain')
  and t.fails($q$select public.request_business_domain('96000000-0000-0000-0000-00000000000a', '-bad.example.com')$q$, 'bad_domain'));
select t.ok('owner cannot mark own domain verified', t.fails($q$update public.business_domains set verification_status = 'verified'$q$)
  or t.rows($q$select 1 from public.business_domains where verification_status = 'verified'$q$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000096b1');
select t.ok('another shop cannot take the same domain', t.fails($q$select public.request_business_domain('96000000-0000-0000-0000-00000000000b', 'shop-a.example.com')$q$, 'domain_taken'));
select t.ok('another shop cannot see shop A domains', t.rows($q$select 1 from public.business_domains where business_id = '96000000-0000-0000-0000-00000000000a'$q$) = 0);
select t.as_user(null);
select t.ok('pending domain does not resolve', t.rows($q$select 1 from public.resolve_business_domain('shop-a.example.com')$q$) = 0);
reset role;
update public.business_domains set verification_status = 'verified', verified_at = now() where id = (select val from tf where k = 'dom');
select t.as_user(null);
select t.ok('visitor resolves a verified domain to the shop identity only',
  (select legal_name = 'ZZ TF Shop A' and kind = 'chemist' from public.resolve_business_domain('SHOP-A.example.com.')));
select t.ok('resolving a domain grants no data access', t.fails($q$select 1 from public.business_settings$q$));
select t.as_user('00000000-0000-0000-0000-0000000096b1');
select t.ok('a verified domain gives another shop owner no access to shop A',
  t.rows($q$select 1 from public.businesses where id = '96000000-0000-0000-0000-00000000000a'$q$) = 0);

-- Member suspension
select t.as_user('00000000-0000-0000-0000-0000000096a2');
select t.ok('admin cannot suspend the owner', t.fails($q$select public.set_business_member_status('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a1', 'suspended')$q$, 'not_allowed'));
select t.ok('admin cannot suspend themself', t.fails($q$select public.set_business_member_status('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a2', 'suspended')$q$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000096a4');
select t.ok('staff cannot suspend anyone', t.fails($q$select public.set_business_member_status('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a3', 'suspended')$q$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000096a2');
select t.ok('admin suspends a staff member', public.set_business_member_status('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a3', 'suspended') = 'ok');
select t.as_user('00000000-0000-0000-0000-0000000096a3');
select t.ok('suspended staff loses shop, departments and settings access',
  not public.is_business_member('96000000-0000-0000-0000-00000000000a')
  and t.rows($q$select 1 from public.businesses where id = '96000000-0000-0000-0000-00000000000a'$q$) = 0
  and t.rows($q$select 1 from public.business_members where business_id = '96000000-0000-0000-0000-00000000000a'$q$) = 0
  and t.rows($q$select 1 from public.departments$q$) = 0
  and t.rows($q$select 1 from public.business_settings$q$) = 0
  and not public.in_department('96000000-0000-0000-0000-00000000000a', (select val from tf where k = 'billing')));
select t.as_user('00000000-0000-0000-0000-0000000096a1');
select t.ok('owner suspends the admin; admin loses admin rights',
  public.set_business_member_status('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a2', 'suspended') = 'ok');
select t.as_user('00000000-0000-0000-0000-0000000096a2');
select t.ok('suspended admin cannot manage staff or departments',
  not public.is_business_admin('96000000-0000-0000-0000-00000000000a')
  and t.fails($q$select public.save_department('96000000-0000-0000-0000-00000000000a', null, 'Accounts')$q$, 'not_allowed')
  and t.fails($q$select public.set_business_member_status('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a4', 'suspended')$q$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000096a1');
select public.set_business_member_status('96000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000096a3', 'active');
select t.as_user('00000000-0000-0000-0000-0000000096a3');
select t.ok('restored staff regains access', public.is_business_member('96000000-0000-0000-0000-00000000000a'));
reset role;
select t.ok('status changes, departments, settings and domains were audited',
  (select count(*) from public.audit_logs where business_id = '96000000-0000-0000-0000-00000000000a' and entity_type = 'business_member' and action = 'set_status') = 3
  and (select count(*) from public.audit_logs where business_id = '96000000-0000-0000-0000-00000000000a' and entity_type = 'department') >= 4
  and exists (select 1 from public.audit_logs where business_id = '96000000-0000-0000-0000-00000000000a' and entity_type = 'business_settings')
  and exists (select 1 from public.audit_logs where business_id = '96000000-0000-0000-0000-00000000000a' and entity_type = 'business_domain' and action = 'request'));

-- Business suspension (set by the server only)
select t.as_user('00000000-0000-0000-0000-0000000096a1');
select t.ok('owner cannot change their business status directly',
  t.fails($q$update public.businesses set status = 'closed' where id = '96000000-0000-0000-0000-00000000000a'$q$));
reset role;
update public.businesses set status = 'suspended' where id = '96000000-0000-0000-0000-00000000000a';
select t.as_user('00000000-0000-0000-0000-0000000096a1');
select t.ok('suspended business: owner loses member and admin access',
  not public.is_business_member('96000000-0000-0000-0000-00000000000a') and not public.is_business_admin('96000000-0000-0000-0000-00000000000a')
  and public.member_role('96000000-0000-0000-0000-00000000000a') is null
  and t.fails($q$select public.set_business_settings('96000000-0000-0000-0000-00000000000a', '{}')$q$, 'not_allowed'));
select t.as_user(null);
select t.ok('suspended business domain no longer resolves', t.rows($q$select 1 from public.resolve_business_domain('shop-a.example.com')$q$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000096b1');
select t.ok('other businesses are unaffected', public.is_business_admin('96000000-0000-0000-0000-00000000000b'));
reset role;
update public.businesses set status = 'active' where id = '96000000-0000-0000-0000-00000000000a';
