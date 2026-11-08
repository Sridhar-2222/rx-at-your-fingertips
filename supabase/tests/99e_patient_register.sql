-- Patient register (20261108064727). Synthetic data only.
-- S1 = staff of hospital A, O1 = owner of hospital A, X2 = owner of shop B.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000f9e1', 'pr-staff@example.test'),
  ('00000000-0000-0000-0000-00000000f9e2', 'pr-owner@example.test'),
  ('00000000-0000-0000-0000-00000000f9e3', 'pr-other@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-00000000f0e1', 'hospital', 'ZZ Register Hospital A'),
  ('90000000-0000-0000-0000-00000000f0e2', 'chemist', 'ZZ Register Shop B');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-00000000f0e1', '00000000-0000-0000-0000-00000000f9e1', 'staff'),
  ('90000000-0000-0000-0000-00000000f0e1', '00000000-0000-0000-0000-00000000f9e2', 'owner'),
  ('90000000-0000-0000-0000-00000000f0e2', '00000000-0000-0000-0000-00000000f9e3', 'owner');

select t.ok('visitors have no access', not has_table_privilege('anon', 'public.patient_register', 'SELECT')
  and not has_table_privilege('anon', 'public.patient_register', 'INSERT'));
select t.ok('RLS is on', (select relrowsecurity from pg_class where oid = 'public.patient_register'::regclass));

select t.as_user('00000000-0000-0000-0000-00000000f9e1');
select t.ok('staff registers a patient with only a name', not t.fails($$insert into public.patient_register(id, business_id, name) values ('9e000000-0000-0000-0000-00000000f001', '90000000-0000-0000-0000-00000000f0e1', 'Ravi')$$));
select t.ok('consent is recorded as the staff member', (select consent_by = '00000000-0000-0000-0000-00000000f9e1' and consent_at is not null from public.patient_register where id = '9e000000-0000-0000-0000-00000000f001'));
select t.ok('every detail optional but one is needed', t.fails($$insert into public.patient_register(business_id) values ('90000000-0000-0000-0000-00000000f0e1')$$));
select t.ok('conditions and age alone are enough', not t.fails($$insert into public.patient_register(business_id, conditions, age) values ('90000000-0000-0000-0000-00000000f0e1', '{diabetes,bp}', 55)$$));
select t.ok('bad values refused', t.fails($$insert into public.patient_register(business_id, age) values ('90000000-0000-0000-0000-00000000f0e1', 300)$$));
select t.ok('cannot register for another shop', t.fails($$insert into public.patient_register(business_id, name) values ('90000000-0000-0000-0000-00000000f0e2', 'X')$$));
select t.ok('cannot record consent as someone else', t.fails($$insert into public.patient_register(business_id, name, consent_by) values ('90000000-0000-0000-0000-00000000f0e1', 'Y', '00000000-0000-0000-0000-00000000f9e2')$$));
update public.patient_register set weight_kg = 70, consent_by = '00000000-0000-0000-0000-00000000f9e2' where id = '9e000000-0000-0000-0000-00000000f001';
select t.ok('staff edits details; consent record unchanged', (select weight_kg = 70 and consent_by = '00000000-0000-0000-0000-00000000f9e1' from public.patient_register where id = '9e000000-0000-0000-0000-00000000f001'));
delete from public.patient_register where id = '9e000000-0000-0000-0000-00000000f001';
select t.ok('staff cannot delete', (select count(*) = 1 from public.patient_register where id = '9e000000-0000-0000-0000-00000000f001'));

select t.as_user('00000000-0000-0000-0000-00000000f9e3');
select t.ok('another shop sees nothing', (select count(*) = 0 from public.patient_register));
update public.patient_register set name = 'hack';

select t.as_user('00000000-0000-0000-0000-00000000f9e2');
select t.ok('another shop could not edit', (select name = 'Ravi' from public.patient_register where id = '9e000000-0000-0000-0000-00000000f001'));
select t.ok('owner sees both rows', (select count(*) = 2 from public.patient_register));
delete from public.patient_register where id = '9e000000-0000-0000-0000-00000000f001';
select t.ok('owner can delete', (select count(*) = 1 from public.patient_register));
select t.as_user('00000000-0000-0000-0000-00000000f9e1');
select t.ok('food habit alone is enough', not t.fails($$insert into public.patient_register(business_id, food) values ('90000000-0000-0000-0000-00000000f0e1', 'veg')$$));
select t.ok('unknown food habit refused', t.fails($$insert into public.patient_register(business_id, food) values ('90000000-0000-0000-0000-00000000f0e1', 'vegan')$$));
