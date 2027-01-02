-- Read bills saved to the shop's account (20261208130000_read_bills). Synthetic data only.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000008b001', 'rb-owner@example.test'),
  ('00000000-0000-0000-0000-00000008b002', 'rb-staff@example.test'),
  ('00000000-0000-0000-0000-00000008b003', 'rb-other-owner@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('0000008b-0000-0000-0000-0000000000c1', 'chemist', 'RB Chemist One'),
  ('0000008b-0000-0000-0000-0000000000c2', 'chemist', 'RB Chemist Two');
insert into public.business_members(business_id, user_id, role) values
  ('0000008b-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000008b001', 'owner'),
  ('0000008b-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000008b002', 'staff'),
  ('0000008b-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000008b003', 'owner');

-- staff may save what they read, but cannot list it
select t.as_user('00000000-0000-0000-0000-00000008b002');
select t.ok('rb: staff saves two sale bills', public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'sale',
  '[{"bill_no":"S-101","bill_date":"2026-12-01","total":250.5,"items":[{"name":"Item A","qty":2,"amount":250.5,"extra":"x"}],"unsure":false,"photo_taken":"2026-12-01T10:00:00.000Z","party":"Should not be kept"},
    {"bill_no":null,"bill_date":"2026-12-02","total":90,"items":[]}]'::jsonb) = 2);
select t.ok('rb: staff cannot list saved bills', t.rows('select * from public.read_bills') = 0);
select t.ok('rb: the same numbered bill is kept once', public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'sale',
  '[{"bill_no":"s-101","bill_date":"2026-12-01","total":250.50,"items":[]}]'::jsonb) = 0);
select t.ok('rb: a bill with no number is always kept', public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'sale',
  '[{"bill_no":null,"bill_date":"2026-12-02","total":90,"items":[]}]'::jsonb) = 1);
select t.ok('rb: a bill needs a total', t.fails($$select public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'sale', '[{"bill_no":"S-9","total":null}]'::jsonb)$$, 'bad_bill'));
select t.ok('rb: a negative total is refused', t.fails($$select public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'sale', '[{"bill_no":"S-9","total":-5}]'::jsonb)$$, 'bad_total'));
select t.ok('rb: an empty list is refused', t.fails($$select public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'sale', '[]'::jsonb)$$, 'bad_bills'));
select t.ok('rb: only sale or purchase', t.fails($$select public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'label', '[{"total":1}]'::jsonb)$$, 'bad_kind'));
select t.ok('rb: staff cannot insert into the table directly', t.fails($$insert into public.read_bills(business_id, kind, total, created_by) values ('0000008b-0000-0000-0000-0000000000c1', 'sale', 1, '00000000-0000-0000-0000-00000008b002')$$));
select t.ok('rb: a purchase bill keeps the supplier and a wrong date becomes empty', public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'purchase',
  '[{"bill_no":"P-7","bill_date":"2026-02-31","total":1200,"party":"  Sri Balaji Agencies ","items":[{"name":"Item B","qty":10,"amount":1200}]}]'::jsonb) = 1);

-- another shop cannot save into or see this shop
select t.as_user('00000000-0000-0000-0000-00000008b003');
select t.ok('rb: another shop cannot save here', t.fails($$select public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'sale', '[{"total":1}]'::jsonb)$$, 'not_allowed'));
select t.ok('rb: another shop sees nothing', t.rows('select * from public.read_bills') = 0);
select t.as_user(null);
select t.ok('rb: a visitor cannot read the table', t.fails('select 1 from public.read_bills'));
select t.ok('rb: a visitor cannot save', t.fails($$select public.save_read_bills('0000008b-0000-0000-0000-0000000000c1', 'sale', '[{"total":1}]'::jsonb)$$));

-- the owner lists, and what was stored is only what the reader returns
select t.as_user('00000000-0000-0000-0000-00000008b001');
select t.ok('rb: owner sees 3 sale bills and 1 purchase bill', (select count(*) filter (where kind = 'sale') = 3 and count(*) filter (where kind = 'purchase') = 1 from public.read_bills));
select t.ok('rb: sale bills never keep a party name', (select bool_and(party is null) from public.read_bills where kind = 'sale'));
select t.ok('rb: item lines keep only name, qty and amount', (select items = '[{"name":"Item A","qty":2,"amount":250.5}]'::jsonb from public.read_bills where bill_no = 'S-101'));
select t.ok('rb: purchase supplier is trimmed and the impossible date is empty', (select party = 'Sri Balaji Agencies' and bill_date is null from public.read_bills where bill_no = 'P-7'));
select t.ok('rb: the owner cannot edit a saved bill', t.fails($$update public.read_bills set total = 1 where bill_no = 'S-101'$$));
select t.ok('rb: the log holds counts only', (select bool_and(not (details ? 'items') and not (details::text like '%Item A%')) from (select details from public.audit_logs where entity_type = 'read_bills') a));

-- removing one
select t.as_user('00000000-0000-0000-0000-00000008b002');
reset role;
create temp table rbx as select id from public.read_bills where bill_no = 'S-101';
grant all on rbx to anon, authenticated;
select t.as_user('00000000-0000-0000-0000-00000008b002');
select t.ok('rb: staff cannot remove a bill', t.fails(format('select public.delete_read_bill(%L)', (select id from rbx)), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000008b003');
select t.ok('rb: another shop cannot remove it', t.fails(format('select public.delete_read_bill(%L)', (select id from rbx)), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000008b001');
select public.delete_read_bill((select id from rbx));
select t.ok('rb: the owner removed it', t.rows($$select * from public.read_bills where bill_no = 'S-101'$$) = 0);
reset role;
