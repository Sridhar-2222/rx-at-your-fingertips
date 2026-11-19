-- Patient medicine times + dose log (20261119050000). Synthetic data only.
-- P1 and P2 are two patients.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000fd71', 'mt-p1@example.test'),
  ('00000000-0000-0000-0000-00000000fd72', 'mt-p2@example.test');

select t.ok('visitors have no access to dose log', not has_table_privilege('anon', 'public.patient_dose_log', 'SELECT')
  and not has_table_privilege('anon', 'public.patient_dose_log', 'INSERT'));
select t.ok('RLS is on', (select relrowsecurity from pg_class where oid = 'public.patient_dose_log'::regclass));

select t.as_user('00000000-0000-0000-0000-00000000fd71');
select t.ok('old-style medicine (no times) still saves', not t.fails($$insert into public.patient_medicines(id, user_id, name) values ('fd700000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000fd71', 'Tablet A')$$));
select t.ok('times, food, prescriber and dates save', not t.fails($$update public.patient_medicines set times = '{morning,night}', food = 'after_food', prescriber = 'Dr Rao', start_on = current_date, end_on = current_date + 30 where id = 'fd700000-0000-0000-0000-000000000001'$$));
select t.ok('unknown time slot refused', t.fails($$update public.patient_medicines set times = '{midnight}' where id = 'fd700000-0000-0000-0000-000000000001'$$));
select t.ok('unknown food rule refused', t.fails($$update public.patient_medicines set food = 'sometimes' where id = 'fd700000-0000-0000-0000-000000000001'$$));
select t.ok('end before start refused', t.fails($$update public.patient_medicines set start_on = current_date, end_on = current_date - 1 where id = 'fd700000-0000-0000-0000-000000000001'$$));

select t.ok('marks a dose taken today', not t.fails($$insert into public.patient_dose_log(medicine_id, day, slot, status) values ('fd700000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date, 'morning', 'taken')$$));
select t.ok('owner is the caller', (select user_id = '00000000-0000-0000-0000-00000000fd71' from public.patient_dose_log limit 1));
select t.ok('same slot twice is refused (update instead)', t.fails($$insert into public.patient_dose_log(medicine_id, day, slot, status) values ('fd700000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date, 'morning', 'unsure')$$));
update public.patient_dose_log set status = 'unsure', slot = 'night', day = day - 1 where slot = 'morning';
select t.ok('answer changes; day and slot stay', (select status = 'unsure' and slot = 'morning' and day = (now() at time zone 'Asia/Kolkata')::date from public.patient_dose_log));
insert into public.patient_dose_log(medicine_id, day, slot, status) values ('fd700000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date, 'morning', 'taken')
  on conflict (medicine_id, day, slot) do update set status = excluded.status;
select t.ok('the app''s upsert (insert or update) changes the same row', (select count(*) = 1 and bool_and(status = 'taken') from public.patient_dose_log));
update public.patient_dose_log set status = 'unsure';
select t.ok('future day refused', t.fails($$insert into public.patient_dose_log(medicine_id, day, slot, status) values ('fd700000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date + 1, 'night', 'taken')$$));
select t.ok('older than 7 days refused', t.fails($$insert into public.patient_dose_log(medicine_id, day, slot, status) values ('fd700000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date - 8, 'night', 'taken')$$));
select t.ok('bad status refused', t.fails($$insert into public.patient_dose_log(medicine_id, day, slot, status) values ('fd700000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date, 'night', 'double')$$));
select t.ok('cannot write as someone else', t.fails($$insert into public.patient_dose_log(user_id, medicine_id, day, slot, status) values ('00000000-0000-0000-0000-00000000fd72', 'fd700000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date, 'night', 'taken')$$));

select t.as_user('00000000-0000-0000-0000-00000000fd72');
select t.ok('another patient sees no doses', (select count(*) = 0 from public.patient_dose_log));
select t.ok('another patient cannot log on my medicine', t.fails($$insert into public.patient_dose_log(medicine_id, day, slot, status) values ('fd700000-0000-0000-0000-000000000001', (now() at time zone 'Asia/Kolkata')::date, 'night', 'taken')$$));
update public.patient_dose_log set status = 'taken';
delete from public.patient_dose_log;

select t.as_user('00000000-0000-0000-0000-00000000fd71');
select t.ok('another patient changed nothing', (select count(*) = 1 and bool_and(status = 'unsure') from public.patient_dose_log));
delete from public.patient_medicines where id = 'fd700000-0000-0000-0000-000000000001';
select t.ok('deleting the medicine removes its doses', (select count(*) = 0 from public.patient_dose_log));
