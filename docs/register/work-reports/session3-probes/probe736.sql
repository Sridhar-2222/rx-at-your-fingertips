-- Session 3 probe for PR #736 (trade circles). Synthetic data only, isolated staging database.
-- Each check asserts the SAFE behaviour. A FAIL means the defect is present in the PR.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000a3001', 's3-platform@example.test'),
  ('00000000-0000-0000-0000-0000000a3002', 's3-chem-owner@example.test'),
  ('00000000-0000-0000-0000-0000000a3003', 's3-chem-staff@example.test'),
  ('00000000-0000-0000-0000-0000000a3004', 's3-dist-owner@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-0000000a3001') on conflict do nothing;
insert into public.businesses(id, kind, legal_name) values
  ('0000007c-0000-0000-0000-0000000003c1', 'chemist', 'S3 Chemist'),
  ('0000007c-0000-0000-0000-0000000003d1', 'distributor', 'S3 Distributor');
insert into public.business_members(business_id, user_id, role) values
  ('0000007c-0000-0000-0000-0000000003c1', '00000000-0000-0000-0000-0000000a3002', 'owner'),
  ('0000007c-0000-0000-0000-0000000003c1', '00000000-0000-0000-0000-0000000a3003', 'staff'),
  ('0000007c-0000-0000-0000-0000000003d1', '00000000-0000-0000-0000-0000000a3004', 'owner');
create temp table s3x(k text primary key, val text);
grant all on s3x to anon, authenticated;

select t.as_user('00000000-0000-0000-0000-0000000a3001');
insert into s3x values ('c', public.tc_create('S3 Probe Circle', 'Test')::text);
select t.as_user('00000000-0000-0000-0000-0000000a3002');
select public.tc_request_join((select val from s3x where k='c')::uuid, '0000007c-0000-0000-0000-0000000003c1', 'LIC-S3-1');
select t.as_user('00000000-0000-0000-0000-0000000a3004');
select public.tc_request_join((select val from s3x where k='c')::uuid, '0000007c-0000-0000-0000-0000000003d1', 'LIC-S3-2');
select t.as_user('00000000-0000-0000-0000-0000000a3001');
select public.tc_decide((select val from s3x where k='c')::uuid, '0000007c-0000-0000-0000-0000000003c1', true);
select public.tc_decide((select val from s3x where k='c')::uuid, '0000007c-0000-0000-0000-0000000003d1', true);

-- A distributor has been sent a one-to-one request by the chemist and has NOT answered it yet (status pending).
reset role;
insert into public.distributor_chemist_links(distributor_id, chemist_id, status)
  values ('0000007c-0000-0000-0000-0000000003d1', '0000007c-0000-0000-0000-0000000003c1', 'pending');

-- S3-1: a circle connect must not turn a PENDING request into active without the distributor's answer.
select t.as_user('00000000-0000-0000-0000-0000000a3002');
select t.ok('S3-1 circle connect does not activate a pending distributor request',
  t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from s3x where k='c'),
    '0000007c-0000-0000-0000-0000000003c1', '0000007c-0000-0000-0000-0000000003d1')));
reset role;
select t.ok('S3-1b the pending link is still pending after the attempt',
  (select status = 'pending' from public.distributor_chemist_links
    where chemist_id = '0000007c-0000-0000-0000-0000000003c1' and distributor_id = '0000007c-0000-0000-0000-0000000003d1'));

-- S3-2: STAFF of a shop must not open a company-level trade link (owner/admin only, as joining a circle is).
-- Reset the link to pending first so this check is independent of S3-1.
update public.distributor_chemist_links set status = 'pending'
  where chemist_id = '0000007c-0000-0000-0000-0000000003c1' and distributor_id = '0000007c-0000-0000-0000-0000000003d1';
select t.as_user('00000000-0000-0000-0000-0000000a3003');
select t.ok('S3-2 shop staff cannot open a circle trade link',
  t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from s3x where k='c'),
    '0000007c-0000-0000-0000-0000000003c1', '0000007c-0000-0000-0000-0000000003d1'), 'not_allowed'));
reset role;
