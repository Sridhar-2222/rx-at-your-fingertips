-- Chemist activation codes (20261208140000_chemist_codes). Synthetic data only.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000009c001', 'cc-platform@example.test'),
  ('00000000-0000-0000-0000-00000009c002', 'cc-chem1-owner@example.test'),
  ('00000000-0000-0000-0000-00000009c003', 'cc-chem2-owner@example.test'),
  ('00000000-0000-0000-0000-00000009c004', 'cc-customer-a@example.test'),
  ('00000000-0000-0000-0000-00000009c005', 'cc-customer-b@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-00000009c001') on conflict do nothing;
insert into public.businesses(id, kind, legal_name) values
  ('0000009c-0000-0000-0000-0000000000c1', 'chemist', 'CC Mega Pharmacy'),
  ('0000009c-0000-0000-0000-0000000000c2', 'chemist', 'CC Second Chemist'),
  ('0000009c-0000-0000-0000-0000000000d1', 'distributor', 'CC Distributor');
insert into public.business_members(business_id, user_id, role) values
  ('0000009c-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000009c002', 'owner'),
  ('0000009c-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000009c003', 'owner');
create temp table ccx(k text primary key, val text);
grant all on ccx to anon, authenticated;

select t.ok('cc: typed codes are tidied to one shape', public.cc_norm(' mega 4821 ') = 'MEGA-4821' and public.cc_norm('Mega-4821') = 'MEGA-4821' and public.cc_norm('MEGA4821') = 'MEGA-4821');
select t.ok('cc: nonsense is not a code', public.cc_norm('ab12') is null and public.cc_norm('') is null and public.cc_norm('MEGA-48211') is null);

-- only the platform owner issues a code
select t.as_user('00000000-0000-0000-0000-00000009c002');
select t.ok('cc: a chemist cannot issue a code for himself', t.fails($$select public.cc_issue('0000009c-0000-0000-0000-0000000000c1', 'MEGA')$$, 'not_allowed'));
select t.ok('cc: a chemist with no code sees none', t.rows($$select * from public.cc_my_code('0000009c-0000-0000-0000-0000000000c1')$$) = 0);
select t.as_user('00000000-0000-0000-0000-00000009c001');
select t.ok('cc: the word needs 3 to 10 letters', t.fails($$select public.cc_issue('0000009c-0000-0000-0000-0000000000c1', 'M1')$$, 'bad_word'));
select t.ok('cc: only chemist shops get a code', t.fails($$select public.cc_issue('0000009c-0000-0000-0000-0000000000d1', 'DIST')$$, 'not_chemist'));
insert into ccx values ('c1', public.cc_issue('0000009c-0000-0000-0000-0000000000c1', 'mega'));
insert into ccx values ('c2', public.cc_issue('0000009c-0000-0000-0000-0000000000c2', 'Second'));
select t.ok('cc: the code is the word plus four digits', (select val ~ '^MEGA-[0-9]{4}$' from ccx where k = 'c1'));

-- the chemist sees his own code and nothing else
select t.as_user('00000000-0000-0000-0000-00000009c002');
select t.ok('cc: the chemist sees his own code', (select code = (select val from ccx where k = 'c1') and status = 'active' from public.cc_my_code('0000009c-0000-0000-0000-0000000000c1')));
select t.ok('cc: he cannot see another shop''s code', t.rows($$select * from public.cc_my_code('0000009c-0000-0000-0000-0000000000c2')$$) = 0);
select t.ok('cc: he cannot read the codes table', t.fails('select 1 from public.chemist_codes'));
select t.ok('cc: he cannot read who used his code', t.fails('select 1 from public.customer_chemists'));
select t.ok('cc: the owner''s list is empty for him', t.rows('select * from public.cc_list()') = 0);

-- a customer uses it
select t.as_user(null);
select t.ok('cc: a visitor cannot look a code up', t.fails(format('select * from public.cc_preview(%L)', (select val from ccx where k = 'c1'))));
select t.as_user('00000000-0000-0000-0000-00000009c004');
select t.ok('cc: the customer sees whose code it is', (select business_name = 'CC Mega Pharmacy' from public.cc_preview(lower(replace((select val from ccx where k = 'c1'), '-', ' ')))));
select t.ok('cc: a wrong code is refused', t.fails($$select public.cc_activate('ZZZZ-0000')$$, 'bad_code'));
select t.ok('cc: activating returns the shop name', public.cc_activate((select val from ccx where k = 'c1')) = 'CC Mega Pharmacy');
select t.ok('cc: using the same code again is harmless', public.cc_activate((select val from ccx where k = 'c1')) = 'CC Mega Pharmacy');
select t.ok('cc: my page shows one chemist', (select count(*) = 1 and bool_and(showing) and min(business_name) = 'CC Mega Pharmacy' from public.cc_mine()));
select public.cc_activate((select val from ccx where k = 'c2'));
select t.ok('cc: a second chemist is added; the one used last comes first', (select business_name = 'CC Second Chemist' from public.cc_mine() limit 1) and t.rows('select * from public.cc_mine()') = 2);
select public.cc_use('0000009c-0000-0000-0000-0000000000c1');
select t.ok('cc: the customer can switch back', (select business_name = 'CC Mega Pharmacy' from public.cc_mine() limit 1));

-- the chemist gains no right over that customer
reset role;
select t.ok('cc: activation adds no shop link (the shop sees no patient)', not exists(select 1 from public.patient_shop_links where patient_id = '00000000-0000-0000-0000-00000009c004'));
select t.as_user('00000000-0000-0000-0000-00000009c005');
select t.ok('cc: another customer sees none of this', t.rows('select * from public.cc_mine()') = 0);
select t.ok('cc: a customer cannot switch to a chemist they never added', t.fails($$select public.cc_use('0000009c-0000-0000-0000-0000000000c1')$$, 'not_found'));

-- the platform owner sees a number, and can cancel
select t.as_user('00000000-0000-0000-0000-00000009c001');
select t.ok('cc: the owner sees one customer per code, as a count', (select bool_and(customers = 1) and count(*) = 2 from public.cc_list() where code is not null));
select public.cc_cancel('0000009c-0000-0000-0000-0000000000c1');
select t.as_user('00000000-0000-0000-0000-00000009c005');
select t.ok('cc: a cancelled code can no longer be used', t.fails(format('select public.cc_activate(%L)', (select val from ccx where k = 'c1')), 'bad_code'));
select t.as_user('00000000-0000-0000-0000-00000009c004');
select t.ok('cc: the cancelled shop no longer shows its name; the customer keeps the other', (select count(*) filter (where showing) = 1 and count(*) = 2 from public.cc_mine()));
select public.cc_remove('0000009c-0000-0000-0000-0000000000c1');
select t.ok('cc: the customer can remove a chemist from their page', t.rows('select * from public.cc_mine()') = 1);
select t.as_user('00000000-0000-0000-0000-00000009c001');
insert into ccx values ('c1b', public.cc_issue('0000009c-0000-0000-0000-0000000000c1', 'MEGA'));
select t.ok('cc: reissuing gives an active code again', (select status = 'active' from public.cc_list() where business_name = 'CC Mega Pharmacy'));
reset role;
