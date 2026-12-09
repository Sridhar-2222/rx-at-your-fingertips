-- Session 3 probe for PR #737 (read bills). Synthetic data only, isolated staging database.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000a3101', 's3b-owner@example.test'),
  ('00000000-0000-0000-0000-0000000a3102', 's3b-staff@example.test'),
  ('00000000-0000-0000-0000-0000000a3103', 's3b-other@example.test');
insert into public.businesses(id, kind, legal_name) values ('0000007c-0000-0000-0000-0000000013c1', 'chemist', 'S3 Bills Chemist');
insert into public.business_members(business_id, user_id, role) values
  ('0000007c-0000-0000-0000-0000000013c1', '00000000-0000-0000-0000-0000000a3101', 'owner'),
  ('0000007c-0000-0000-0000-0000000013c1', '00000000-0000-0000-0000-0000000a3102', 'staff');
-- S3b-1: staff may save a read bill
select t.as_user('00000000-0000-0000-0000-0000000a3102');
select t.ok('S3b-1 staff can save a read bill',
  public.save_read_bills('0000007c-0000-0000-0000-0000000013c1', 'sale',
    '[{"bill_no":"B-100","bill_date":"2026-12-08","total":250.5,"items":[{"name":"Paracetamol","qty":2,"amount":20}]}]'::jsonb) = 1);
-- S3b-2: the same numbered bill is kept once (dedupe)
select t.ok('S3b-2 the same bill number, date and total is kept once',
  public.save_read_bills('0000007c-0000-0000-0000-0000000013c1', 'sale',
    '[{"bill_no":"B-100","bill_date":"2026-12-08","total":250.5}]'::jsonb) = 0);
-- S3b-3: a bad unsure value is refused, not silently stored
select t.ok('S3b-3 a non-boolean unsure value is refused',
  t.fails(format('select public.save_read_bills(%L, %L, %L)', '0000007c-0000-0000-0000-0000000013c1', 'sale',
    '[{"bill_no":"B-101","total":10,"unsure":"maybe"}]')));
-- S3b-4: staff cannot read the stored bills (owner/admin only)
select t.ok('S3b-4 staff cannot read saved bills directly',
  t.rows('select id from public.read_bills') = 0);
-- S3b-5: staff cannot delete a saved bill
reset role;
select t.as_user('00000000-0000-0000-0000-0000000a3102');
select t.ok('S3b-5 staff cannot delete a read bill',
  t.fails(format('select public.delete_read_bill(%L)', (select id from public.read_bills limit 1)), 'not_allowed'));
-- S3b-6: a non-member cannot save into the shop
select t.as_user('00000000-0000-0000-0000-0000000a3103');
select t.ok('S3b-6 a non-member cannot save bills into the shop',
  t.fails(format('select public.save_read_bills(%L, %L, %L)', '0000007c-0000-0000-0000-0000000013c1', 'purchase',
    '[{"bill_no":"P-1","total":5}]'), 'not_allowed'));
-- S3b-7: an item line beyond 80 lines and a non-object item are cleaned, not stored raw
select t.as_user('00000000-0000-0000-0000-0000000a3102');
select public.save_read_bills('0000007c-0000-0000-0000-0000000013c1', 'sale', '[{"bill_no":"B-200","total":1,"items":["junk",{"name":"X"}]}]'::jsonb);
reset role;
select t.ok('S3b-7 non-object item lines are dropped',
  (select jsonb_array_length(items) = 1 from public.read_bills where bill_no = 'B-200'));
