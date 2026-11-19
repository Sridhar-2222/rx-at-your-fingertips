-- Patient profile (20261119110000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000fe91', 'pf-p1@example.test'),
  ('00000000-0000-0000-0000-00000000fe92', 'pf-p2@example.test');

select t.ok('visitors have no access', not has_table_privilege('anon', 'public.patient_profile', 'SELECT')
  and not has_table_privilege('anon', 'public.patient_profile', 'INSERT'));
select t.ok('RLS is on', (select relrowsecurity from pg_class where oid = 'public.patient_profile'::regclass));

select t.as_user('00000000-0000-0000-0000-00000000fe91');
select t.ok('starts with only a name', not t.fails($$insert into public.patient_profile(preferred_name) values ('Lakshmamma')$$));
select t.ok('owner is the caller', (select user_id = '00000000-0000-0000-0000-00000000fe91' from public.patient_profile));
select t.ok('upsert of a section works', not t.fails($$insert into public.patient_profile(user_id, food, budget, conditions, breakfast_at) values ('00000000-0000-0000-0000-00000000fe91', 'veg', 'low', '{diabetes,bp}', '08:00')
  on conflict (user_id) do update set food = excluded.food, budget = excluded.budget, conditions = excluded.conditions, breakfast_at = excluded.breakfast_at$$));
select t.ok('earlier section kept after a later one', (select preferred_name = 'Lakshmamma' and food = 'veg' and conditions = '{diabetes,bp}' from public.patient_profile));
select t.ok('bad food refused', t.fails($$update public.patient_profile set food = 'junk'$$));
select t.ok('bad phone refused', t.fails($$update public.patient_profile set emergency_phone = 'call me'$$));
select t.ok('bad condition id refused', t.fails($$update public.patient_profile set conditions = '{"<script>"}'$$));
select t.ok('birth year in the future refused', t.fails($$update public.patient_profile set birth_year = 2090$$));
select t.ok('cannot create a row for someone else', t.fails($$insert into public.patient_profile(user_id, preferred_name) values ('00000000-0000-0000-0000-00000000fe92', 'X')$$));
update public.patient_profile set user_id = '00000000-0000-0000-0000-00000000fe92';
select t.ok('owner cannot be changed', (select user_id = '00000000-0000-0000-0000-00000000fe91' from public.patient_profile));

select t.as_user('00000000-0000-0000-0000-00000000fe92');
select t.ok('another person sees nothing', (select count(*) = 0 from public.patient_profile));
update public.patient_profile set preferred_name = 'hack';
delete from public.patient_profile;
select t.as_user('00000000-0000-0000-0000-00000000fe91');
select t.ok('another person changed nothing', (select count(*) = 1 and bool_and(preferred_name = 'Lakshmamma') from public.patient_profile));
