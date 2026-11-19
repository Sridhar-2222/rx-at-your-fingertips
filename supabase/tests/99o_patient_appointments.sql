-- Patient appointments (20261119090000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000fe81', 'ap-p1@example.test'),
  ('00000000-0000-0000-0000-00000000fe82', 'ap-p2@example.test');

select t.ok('visitors have no access', not has_table_privilege('anon', 'public.patient_appointments', 'SELECT')
  and not has_table_privilege('anon', 'public.patient_appointments', 'INSERT'));
select t.ok('RLS is on', (select relrowsecurity from pg_class where oid = 'public.patient_appointments'::regclass));

select t.as_user('00000000-0000-0000-0000-00000000fe81');
select t.ok('adds a doctor visit', not t.fails($$insert into public.patient_appointments(id, kind, title, place, starts_at, purpose, prepare)
  values ('fe800000-0000-0000-0000-000000000001', 'doctor', 'Dr Rao', 'City Clinic', now() + interval '1 day', 'Sugar review', 'Bring sugar notes')$$));
select t.ok('owner is the caller', (select user_id = '00000000-0000-0000-0000-00000000fe81' from public.patient_appointments));
select t.ok('adds a test with only the needed fields', not t.fails($$insert into public.patient_appointments(kind, title, starts_at) values ('test', 'HbA1c', now() + interval '10 days')$$));
select t.ok('empty title refused', t.fails($$insert into public.patient_appointments(kind, title, starts_at) values ('test', '  ', now())$$));
select t.ok('unknown kind refused', t.fails($$insert into public.patient_appointments(kind, title, starts_at) values ('surgery', 'X', now())$$));
select t.ok('far future refused', t.fails($$insert into public.patient_appointments(kind, title, starts_at) values ('doctor', 'X', now() + interval '3 years')$$));
select t.ok('cannot add for someone else', t.fails($$insert into public.patient_appointments(user_id, kind, title, starts_at) values ('00000000-0000-0000-0000-00000000fe82', 'doctor', 'X', now())$$));
update public.patient_appointments set status = 'done', user_id = '00000000-0000-0000-0000-00000000fe82' where id = 'fe800000-0000-0000-0000-000000000001';
select t.ok('status changes; owner stays', (select status = 'done' and user_id = '00000000-0000-0000-0000-00000000fe81' from public.patient_appointments where id = 'fe800000-0000-0000-0000-000000000001'));

select t.as_user('00000000-0000-0000-0000-00000000fe82');
select t.ok('another patient sees none', (select count(*) = 0 from public.patient_appointments));
update public.patient_appointments set title = 'hack';
delete from public.patient_appointments;

select t.as_user('00000000-0000-0000-0000-00000000fe81');
select t.ok('another patient changed nothing', (select count(*) = 2 and bool_and(title <> 'hack') from public.patient_appointments));
delete from public.patient_appointments where kind = 'test';
select t.ok('owner can delete', (select count(*) = 1 from public.patient_appointments));
