-- Weekly special-category WhatsApp count (20261205090000): STOP is respected and a chemist is handed over once.
-- Synthetic data only; fake numbers in the 9190000059xx range.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000005a1', 'swa-on@example.test'),
  ('00000000-0000-0000-0000-0000000005a2', 'swa-stop@example.test'),
  ('00000000-0000-0000-0000-0000000005a3', 'swa-nocontact@example.test'),
  ('00000000-0000-0000-0000-0000000005a4', 'swa-restart@example.test');
insert into public.businesses(id, kind, legal_name) values ('000005a0-0000-0000-0000-0000000000b1', 'chemist', 'Swa Test Shop');
insert into public.business_members(business_id, user_id, role) values
  ('000005a0-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000005a1', 'owner'),
  ('000005a0-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000005a2', 'staff'),
  ('000005a0-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000005a3', 'staff'),
  ('000005a0-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000005a4', 'staff');
insert into public.wa_links(user_id, wa_number) values
  ('00000000-0000-0000-0000-0000000005a1', '919000005901'),
  ('00000000-0000-0000-0000-0000000005a2', '919000005902'),
  ('00000000-0000-0000-0000-0000000005a3', '919000005903'),
  ('00000000-0000-0000-0000-0000000005a4', '919000005904');
insert into public.wa_contacts(wa_number, opted_in, opted_out_at) values
  ('919000005901', true, null),
  ('919000005902', false, now()),            -- sent STOP
  ('919000005904', true, now() - interval '3 days'); -- sent STOP, then START (opted_out_at is kept by the bot)
insert into public.special_watch_items(id, business_id, product_name, category) values
  ('000005a0-0000-0000-0000-0000000000c1', '000005a0-0000-0000-0000-0000000000b1', 'Synthetic item A', 'schedule_h1');
insert into public.special_watch_purchases(business_id, item_id, qty_bought) values
  ('000005a0-0000-0000-0000-0000000000b1', '000005a0-0000-0000-0000-0000000000c1', 5);

create temporary table swa_first as select * from public.special_wa_due_svc();
select t.ok('special weekly: opted-in chemist is handed over', exists (select 1 from swa_first where phone = '919000005901' and open_count = 1));
select t.ok('special weekly: a number that sent STOP is never handed over', not exists (select 1 from swa_first where phone = '919000005902'));
select t.ok('special weekly: a number that never wrote to the bot is not messaged', not exists (select 1 from swa_first where phone = '919000005903'));
select t.ok('special weekly: STOP then START gets messages again', exists (select 1 from swa_first where phone = '919000005904'));
select t.ok('special weekly: a retried call the same day sends nothing again', not exists (select 1 from public.special_wa_due_svc()));
select t.ok('special weekly: STOP numbers get no "told" claim either', not exists (select 1 from public.special_wa_told where user_id = '00000000-0000-0000-0000-0000000005a2'));

-- A claim already made by another overlapping call (same day) must not be returned a second time.
delete from public.special_wa_told where user_id = '00000000-0000-0000-0000-0000000005a1';
create temporary table swa_race as select * from public.special_wa_due_svc();
select t.ok('special weekly: re-claim after the told row is gone works once', (select count(*) from swa_race where phone = '919000005901') = 1);
select t.ok('special weekly: only service role may call it',
  not has_function_privilege('anon', 'public.special_wa_due_svc()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.special_wa_due_svc()', 'EXECUTE'));
