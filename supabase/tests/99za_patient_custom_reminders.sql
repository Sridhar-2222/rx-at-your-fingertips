-- Custom medicine reminders (20261121130000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000fe21', 'cr-p1@example.test'),
  ('00000000-0000-0000-0000-00000000fe22', 'cr-p2@example.test');

select t.ok('nobody but the server touches the reminder log', not has_table_privilege('authenticated', 'public.push_dose_sent', 'SELECT')
  and not has_table_privilege('authenticated', 'public.push_dose_sent', 'INSERT') and not has_table_privilege('anon', 'public.push_dose_sent', 'SELECT'));
select t.ok('reminder log has RLS on', (select relrowsecurity from pg_class where oid = 'public.push_dose_sent'::regclass));

select t.as_user('00000000-0000-0000-0000-00000000fe21');
select t.ok('older medicine without reminder fields still saves', not t.fails($$insert into public.patient_medicines(id, user_id, name) values ('fe200000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000fe21', 'Tablet A')$$));
select t.ok('new rows default to every day', (select repeat = 'daily' and weekday is null from public.patient_medicines where id = 'fe200000-0000-0000-0000-000000000001'));
select t.ok('take time, reminder time and own words save', not t.fails($$update public.patient_medicines set take_at = '21:00', remind_at = '20:50', remind_note = 'After dinner with water' where id = 'fe200000-0000-0000-0000-000000000001'$$));
select t.ok('weekly with a day saves', not t.fails($$update public.patient_medicines set repeat = 'weekly', weekday = 0 where id = 'fe200000-0000-0000-0000-000000000001'$$));
select t.ok('weekly without a day refused', t.fails($$update public.patient_medicines set weekday = null where id = 'fe200000-0000-0000-0000-000000000001'$$));
select t.ok('unknown repeat refused', t.fails($$update public.patient_medicines set repeat = 'monthly' where id = 'fe200000-0000-0000-0000-000000000001'$$));
select t.ok('day outside 0-6 refused', t.fails($$update public.patient_medicines set weekday = 7 where id = 'fe200000-0000-0000-0000-000000000001'$$));
select t.ok('empty message refused', t.fails($$update public.patient_medicines set remind_note = '   ' where id = 'fe200000-0000-0000-0000-000000000001'$$));
select t.ok('over-long message refused', t.fails($$update public.patient_medicines set remind_note = repeat('a', 161) where id = 'fe200000-0000-0000-0000-000000000001'$$));
select t.ok('only times, no message, saves', not t.fails($$update public.patient_medicines set repeat = 'daily', weekday = null, remind_note = null, take_at = null where id = 'fe200000-0000-0000-0000-000000000001'$$));

select t.as_user('00000000-0000-0000-0000-00000000fe22');
select t.ok('another patient cannot see the reminder', (select count(*) = 0 from public.patient_medicines where id = 'fe200000-0000-0000-0000-000000000001'));
update public.patient_medicines set remind_note = 'changed' where id = 'fe200000-0000-0000-0000-000000000001';
select t.as_user('00000000-0000-0000-0000-00000000fe21');
select t.ok('another patient changed nothing', (select remind_note is null from public.patient_medicines where id = 'fe200000-0000-0000-0000-000000000001'));
