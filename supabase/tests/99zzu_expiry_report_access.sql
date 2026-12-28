-- Pharmacy Pack expiry report (/expiry-report, 21 Dec 2026; ChatGPT review 5 must-fix 3): the report's query on
-- shop_stock_entries shows a chemist only their own shop's stock. One shop, staff, no shop, another shop and anon.
-- Synthetic data only. EO = expiry-test owner, ES = staff, EN = no shop, EX = other shop's owner.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000e0a1', 'exp-owner@example.test'),
  ('00000000-0000-0000-0000-00000000e0a2', 'exp-staff@example.test'),
  ('00000000-0000-0000-0000-00000000e0a3', 'exp-noshop@example.test'),
  ('00000000-0000-0000-0000-00000000e0a4', 'exp-other@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('e0000000-0000-0000-0000-0000000000a1', 'chemist', 'ZZ Expiry Chemist'),
  ('e0000000-0000-0000-0000-0000000000a2', 'chemist', 'ZZ Expiry Other Chemist');
insert into public.business_members(business_id, user_id, role) values
  ('e0000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e0a1', 'owner'),
  ('e0000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000e0a2', 'staff'),
  ('e0000000-0000-0000-0000-0000000000a2', '00000000-0000-0000-0000-00000000e0a4', 'owner');

select t.as_user('00000000-0000-0000-0000-00000000e0a1');
insert into public.shop_stock_entries(business_id, product_name, quantity, expiry_date, mrp) values
  ('e0000000-0000-0000-0000-0000000000a1', 'TEST Expired syrup', 3, current_date - 10, 60),
  ('e0000000-0000-0000-0000-0000000000a1', 'TEST Soon tablet', 4, current_date + 40, 120),
  ('e0000000-0000-0000-0000-0000000000a1', 'TEST Empty shelf', 0, current_date + 40, 50),
  ('e0000000-0000-0000-0000-0000000000a1', 'TEST Far tablet', 9, current_date + 400, 10);
select t.as_user('00000000-0000-0000-0000-00000000e0a4');
insert into public.shop_stock_entries(business_id, product_name, quantity, expiry_date, mrp) values
  ('e0000000-0000-0000-0000-0000000000a2', 'TEST Other shop tablet', 7, current_date + 20, 30);

-- The report's own query (expiry-report.tsx): quantity > 0, a date, within the next six months.
create temp view t_exp_q as
  select business_id, product_name from public.shop_stock_entries
  where quantity > 0 and expiry_date is not null and expiry_date <= (current_date + interval '6 months')::date;
grant select on t_exp_q to anon, authenticated;

select t.as_user('00000000-0000-0000-0000-00000000e0a1');
select t.ok('expiry report: owner sees their 2 stock rows due within six months (empty shelf and far dates left out)',
  t.rows($$select 1 from public.shop_stock_entries where business_id = 'e0000000-0000-0000-0000-0000000000a1' and quantity > 0 and expiry_date <= (current_date + interval '6 months')::date$$) = 2);
select t.ok('expiry report: owner never sees another shop''s stock, even when asking for it by id',
  t.rows($$select 1 from public.shop_stock_entries where business_id = 'e0000000-0000-0000-0000-0000000000a2'$$) = 0);
select t.ok('expiry report: review_status and verified_at can be read for the Checked / Needs review split',
  t.rows($$select review_status, verified_at from public.shop_stock_entries where business_id = 'e0000000-0000-0000-0000-0000000000a1'$$) = 4);

select t.as_user('00000000-0000-0000-0000-00000000e0a2');
select t.ok('expiry report: staff of the same shop see the same rows',
  t.rows($$select 1 from public.shop_stock_entries where business_id = 'e0000000-0000-0000-0000-0000000000a1' and quantity > 0$$) = 3);

select t.as_user('00000000-0000-0000-0000-00000000e0a3');
select t.ok('expiry report: a signed-in person with no shop sees no stock at all',
  t.rows($$select 1 from public.shop_stock_entries where business_id in ('e0000000-0000-0000-0000-0000000000a1','e0000000-0000-0000-0000-0000000000a2')$$) = 0);
select t.ok('expiry report: a person with no shop has no chemist shop in their membership list (page shows No chemist shop)',
  t.rows($$select 1 from public.business_members where user_id = '00000000-0000-0000-0000-00000000e0a3'$$) = 0);

select t.as_user('00000000-0000-0000-0000-00000000e0a4');
select t.ok('expiry report: the other shop sees only its own row',
  t.rows($$select 1 from t_exp_q where business_id in ('e0000000-0000-0000-0000-0000000000a1','e0000000-0000-0000-0000-0000000000a2')$$) = 1);

select t.as_user(null);
select t.ok('expiry report: visitors (not signed in) read no stock',
  t.fails($$select 1 from public.shop_stock_entries limit 1$$) or t.rows($$select 1 from public.shop_stock_entries$$) = 0);
reset role;
