-- Chemist / distributor desk in WhatsApp (20261129182311_wa_chemist_desk, bot v35). Synthetic data only.
-- CO = chemist owner (linked 919000008001), CS = chemist staff (linked 919000008002), XO = another shop's owner,
-- NEW = a person who signed in once (staff add target). 919000008009 is not linked.
reset role;
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = 'email_confirmed_at') then
    alter table auth.users add column email_confirmed_at timestamptz; -- local stub only; live auth.users has it
  end if;
end $$;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000c8001', 'desk-chem-owner@example.test'),
  ('00000000-0000-0000-0000-0000000c8002', 'desk-chem-staff@example.test'),
  ('00000000-0000-0000-0000-0000000c8003', 'desk-other-owner@example.test'),
  ('00000000-0000-0000-0000-0000000c8004', 'desk-new-person@example.test');
update auth.users set email_confirmed_at = now() where id::text like '00000000-0000-0000-0000-0000000c800%';
insert into public.businesses(id, kind, legal_name) values
  ('c8000000-0000-0000-0000-00000000000c', 'chemist', 'ZZ Desk Chemist'),
  ('c8000000-0000-0000-0000-00000000000d', 'distributor', 'ZZ Desk Distributor'),
  ('c8000000-0000-0000-0000-00000000000e', 'chemist', 'ZZ Desk Other Chemist'),
  ('c8000000-0000-0000-0000-00000000000f', 'hospital', 'ZZ Desk Hospital');
insert into public.business_members(business_id, user_id, role) values
  ('c8000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000c8001', 'owner'),
  ('c8000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000c8002', 'staff'),
  ('c8000000-0000-0000-0000-00000000000f', '00000000-0000-0000-0000-0000000c8001', 'owner'),
  ('c8000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000c8003', 'owner'),
  ('c8000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-0000000c8003', 'owner');
insert into public.distributor_chemist_links(distributor_id, chemist_id, status) values
  ('c8000000-0000-0000-0000-00000000000d', 'c8000000-0000-0000-0000-00000000000c', 'active');
insert into public.wa_links(user_id, wa_number) values
  ('00000000-0000-0000-0000-0000000c8001', '919000008001'),
  ('00000000-0000-0000-0000-0000000c8002', '919000008002');
insert into public.shop_stock_entries(id, business_id, product_name, quantity, mrp, expiry_date, entered_by) values
  ('c8000000-0000-0000-0000-0000000005a1', 'c8000000-0000-0000-0000-00000000000c', 'TEST Desk Syrup 100ml', 0, 30, (now() + interval '200 days')::date, '00000000-0000-0000-0000-0000000c8001'),
  ('c8000000-0000-0000-0000-0000000005a2', 'c8000000-0000-0000-0000-00000000000c', 'TEST Desk  syrup 100ML ', 4, 50, (now() - interval '10 days')::date, '00000000-0000-0000-0000-0000000c8001'),
  ('c8000000-0000-0000-0000-0000000005a3', 'c8000000-0000-0000-0000-00000000000e', 'TEST Other Shop Item', 9, 10, null, '00000000-0000-0000-0000-0000000c8003');

-- Only the bot (service role) may call the desk.
select t.as_user(null);
select t.ok('desk: visitors cannot list shops', t.fails($$select * from public.wa_chem_shops('919000008001')$$));
select t.ok('desk: visitors cannot read a shop', t.fails($$select public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000c')$$));
select t.as_user('00000000-0000-0000-0000-0000000c8001');
select t.ok('desk: even the owner cannot call it from the page', t.fails($$select public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000c')$$));
select t.ok('desk: signed-in people cannot add staff through it', t.fails($$select public.wa_chem_add_staff('919000008001', 'c8000000-0000-0000-0000-00000000000c', 'desk-new-person@example.test', 'staff')$$));

reset role;
set role service_role;
select t.ok('desk: an unlinked number is refused', t.fails($$select * from public.wa_chem_shops('919000008009')$$, 'not_linked'));
select t.ok('desk: the owner sees the medical shop, not the hospital',
  (select count(*) = 1 and min(name) = 'ZZ Desk Chemist' and min(role) = 'owner' from public.wa_chem_shops('919000008001')));
select t.ok('desk: a shop the person is not in is refused',
  t.fails($$select public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000e')$$, 'not_allowed'));
select t.ok('desk: a hospital is not a desk shop',
  t.fails($$select public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000f')$$, 'not_allowed'));
select t.ok('desk: staff can read their shop''s list',
  (public.wa_chem_inputs('919000008002', 'c8000000-0000-0000-0000-00000000000c') ->> 'name') = 'ZZ Desk Chemist');
select t.ok('desk: no product name ever leaves the database',
  position('Syrup' in public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000c')::text) = 0);
select t.ok('desk: products are grouped like the page (case and spaces ignored)',
  (select count(distinct e ->> 'k') = 1 from jsonb_array_elements(public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000c') -> 'stock') e));
select t.ok('desk: only this shop''s stock is read',
  jsonb_array_length(public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000c') -> 'stock') = 2);
select t.ok('desk: the linked distributor shows as a party the chemist deals with',
  (public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000c') -> 'balances' -> 0 ->> 'i_am') = 'chemist');
select t.ok('desk: money totals are numbers (zero when nothing is entered)',
  (public.wa_chem_inputs('919000008001', 'c8000000-0000-0000-0000-00000000000c') -> 'money' ->> 'month_sale')::numeric = 0);

select t.ok('desk: staff cannot see the staff list', t.fails($$select * from public.wa_chem_staff('919000008002', 'c8000000-0000-0000-0000-00000000000c')$$, 'not_allowed'));
select t.ok('desk: the owner sees owner first, then staff',
  (select array_agg(role) = array['owner', 'staff'] from public.wa_chem_staff('919000008001', 'c8000000-0000-0000-0000-00000000000c')));
select t.ok('desk: staff cannot add staff', t.fails($$select public.wa_chem_add_staff('919000008002', 'c8000000-0000-0000-0000-00000000000c', 'desk-new-person@example.test', 'staff')$$, 'not_allowed'));
select t.ok('desk: the owner adds a person who signed in once',
  public.wa_chem_add_staff('919000008001', 'c8000000-0000-0000-0000-00000000000c', 'desk-new-person@example.test', 'staff') is not null);
reset role;
select t.ok('desk: the added person is staff of that shop',
  exists (select 1 from public.business_members where business_id = 'c8000000-0000-0000-0000-00000000000c' and user_id = '00000000-0000-0000-0000-0000000c8004' and role = 'staff'));
set role service_role;
select t.ok('desk: adding the same person twice is refused', t.fails($$select public.wa_chem_add_staff('919000008001', 'c8000000-0000-0000-0000-00000000000c', 'desk-new-person@example.test', 'staff')$$, 'already_member'));
select t.ok('desk: an unknown email is refused', t.fails($$select public.wa_chem_add_staff('919000008001', 'c8000000-0000-0000-0000-00000000000c', 'nobody@example.test', 'staff')$$, 'user_not_found'));
select t.ok('desk: staff cannot be added to a hospital through the desk', t.fails($$select public.wa_chem_add_staff('919000008001', 'c8000000-0000-0000-0000-00000000000f', 'desk-other-owner@example.test', 'staff')$$, 'not_allowed'));
reset role;
insert into public.wa_pending(wa_number, action, payload, expires_at) values ('919000008001', 'chem', '{"a":"open","paths":["/today"]}', now() + interval '15 minutes');
select t.ok('desk: the waiting step is allowed', exists (select 1 from public.wa_pending where wa_number = '919000008001' and action = 'chem'));
delete from public.wa_pending where wa_number = '919000008001';
