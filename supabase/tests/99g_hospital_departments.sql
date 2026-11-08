-- Hospital departments, visits and orders (20261108140000). Synthetic data only.
-- O = owner of hospital H, D = doctor in OP, L = lab staff, N = staff with no department, X = owner of hospital Y.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000f1a1', 'hd-owner@example.test'),
  ('00000000-0000-0000-0000-00000000f1a2', 'hd-doctor@example.test'),
  ('00000000-0000-0000-0000-00000000f1a3', 'hd-lab@example.test'),
  ('00000000-0000-0000-0000-00000000f1a4', 'hd-none@example.test'),
  ('00000000-0000-0000-0000-00000000f1a5', 'hd-other@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-00000000f1b1', 'hospital', 'ZZ Dept Hospital H'),
  ('90000000-0000-0000-0000-00000000f1b2', 'hospital', 'ZZ Dept Hospital Y'),
  ('90000000-0000-0000-0000-00000000f1b3', 'chemist', 'ZZ Dept Shop C');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-00000000f1b1', '00000000-0000-0000-0000-00000000f1a1', 'owner'),
  ('90000000-0000-0000-0000-00000000f1b1', '00000000-0000-0000-0000-00000000f1a2', 'staff'),
  ('90000000-0000-0000-0000-00000000f1b1', '00000000-0000-0000-0000-00000000f1a3', 'staff'),
  ('90000000-0000-0000-0000-00000000f1b1', '00000000-0000-0000-0000-00000000f1a4', 'staff'),
  ('90000000-0000-0000-0000-00000000f1b2', '00000000-0000-0000-0000-00000000f1a5', 'owner'),
  ('90000000-0000-0000-0000-00000000f1b3', '00000000-0000-0000-0000-00000000f1a1', 'owner');

select t.ok('visitors have no access', not has_table_privilege('anon', 'public.hospital_visits', 'SELECT')
  and not has_table_privilege('anon', 'public.hospital_orders', 'SELECT')
  and not has_table_privilege('anon', 'public.hospital_departments', 'SELECT'));
select t.ok('RLS is on', (select bool_and(relrowsecurity) from pg_class where oid in (
  'public.hospital_departments'::regclass, 'public.department_staff'::regclass,
  'public.hospital_visits'::regclass, 'public.hospital_orders'::regclass)));

-- Owner sets up departments and staff.
select t.as_user('00000000-0000-0000-0000-00000000f1a1');
select t.ok('owner adds OP, Lab and IP', not t.fails($$insert into public.hospital_departments(id, business_id, kind, name) values
  ('d0000000-0000-0000-0000-00000000f101', '90000000-0000-0000-0000-00000000f1b1', 'op', 'OP'),
  ('d0000000-0000-0000-0000-00000000f102', '90000000-0000-0000-0000-00000000f1b1', 'lab', 'Lab'),
  ('d0000000-0000-0000-0000-00000000f103', '90000000-0000-0000-0000-00000000f1b1', 'ip', 'Ward A'),
  ('d0000000-0000-0000-0000-00000000f104', '90000000-0000-0000-0000-00000000f1b1', 'pharmacy', 'Pharmacy')$$));
select t.ok('a chemist shop cannot have departments', t.fails($$insert into public.hospital_departments(business_id, kind, name)
  values ('90000000-0000-0000-0000-00000000f1b3', 'op', 'OP')$$));
select t.ok('owner places doctor in OP and lab staff in Lab', not t.fails($$insert into public.department_staff(department_id, user_id, business_id) values
  ('d0000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f1a2', '90000000-0000-0000-0000-00000000f1b2'),
  ('d0000000-0000-0000-0000-00000000f102', '00000000-0000-0000-0000-00000000f1a3', '90000000-0000-0000-0000-00000000f1b1')$$));
select t.ok('business is taken from the department, not the request',
  (select business_id = '90000000-0000-0000-0000-00000000f1b1' from public.department_staff
   where user_id = '00000000-0000-0000-0000-00000000f1a2'));
select t.ok('cannot place someone who is not staff', t.fails($$insert into public.department_staff(department_id, user_id, business_id)
  values ('d0000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f1a5', '90000000-0000-0000-0000-00000000f1b1')$$));
insert into public.patient_register(id, business_id, name, age) values
  ('9e000000-0000-0000-0000-00000000f1c1', '90000000-0000-0000-0000-00000000f1b1', 'Test Patient', 50);

-- Staff without a department cannot set things up or see visits.
select t.as_user('00000000-0000-0000-0000-00000000f1a4');
select t.ok('staff cannot add departments', t.fails($$insert into public.hospital_departments(business_id, kind, name)
  values ('90000000-0000-0000-0000-00000000f1b1', 'other', 'X')$$));
select t.ok('staff cannot place people', t.fails($$insert into public.department_staff(department_id, user_id, business_id)
  values ('d0000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f1a4', '90000000-0000-0000-0000-00000000f1b1')$$));
select t.ok('staff without OP cannot open an OP visit', t.fails($$insert into public.hospital_visits(business_id, department_id, patient_id)
  values ('90000000-0000-0000-0000-00000000f1b1', 'd0000000-0000-0000-0000-00000000f101', '9e000000-0000-0000-0000-00000000f1c1')$$));

-- Doctor in OP: tokens, consultation, orders.
select t.as_user('00000000-0000-0000-0000-00000000f1a2');
select t.ok('OP doctor opens two visits', not t.fails($$insert into public.hospital_visits(id, business_id, department_id, patient_id, token) values
  ('a0000000-0000-0000-0000-00000000f1d1', '90000000-0000-0000-0000-00000000f1b1', 'd0000000-0000-0000-0000-00000000f101', '9e000000-0000-0000-0000-00000000f1c1', 99),
  ('a0000000-0000-0000-0000-00000000f1d2', '90000000-0000-0000-0000-00000000f1b1', 'd0000000-0000-0000-0000-00000000f101', '9e000000-0000-0000-0000-00000000f1c1', 99)$$));
select t.ok('tokens are 1 and 2 whatever was sent', (select array_agg(token order by token) = '{1,2}' from public.hospital_visits
  where department_id = 'd0000000-0000-0000-0000-00000000f101'));
select t.ok('patient from another hospital refused', t.fails($$insert into public.hospital_visits(business_id, department_id, patient_id)
  values ('90000000-0000-0000-0000-00000000f1b2', 'd0000000-0000-0000-0000-00000000f101', '9e000000-0000-0000-0000-00000000f1c1')$$));
update public.hospital_visits set doctor_id = auth.uid(), diagnosis = 'Fever', status = 'done', token = 50
  where id = 'a0000000-0000-0000-0000-00000000f1d1';
select t.ok('doctor saves the consultation; token cannot change',
  (select diagnosis = 'Fever' and token = 1 from public.hospital_visits where id = 'a0000000-0000-0000-0000-00000000f1d1'));
select t.ok('doctor orders a lab test and a medicine', not t.fails($$insert into public.hospital_orders(id, visit_id, kind, item, status) values
  ('b0000000-0000-0000-0000-00000000f1e1', 'a0000000-0000-0000-0000-00000000f1d1', 'lab', 'CBC', 'done'),
  ('b0000000-0000-0000-0000-00000000f1e2', 'a0000000-0000-0000-0000-00000000f1d1', 'pharmacy', 'Dolo 650', 'ordered')$$));
select t.ok('new orders always start as ordered', (select status = 'ordered' and business_id = '90000000-0000-0000-0000-00000000f1b1'
  from public.hospital_orders where id = 'b0000000-0000-0000-0000-00000000f1e1'));

-- Lab staff: sees lab orders and their visit, not pharmacy orders.
select t.as_user('00000000-0000-0000-0000-00000000f1a3');
select t.ok('lab sees only lab orders', (select array_agg(item) = '{CBC}' from public.hospital_orders));
select t.ok('lab sees the visit of its order only', (select count(*) = 1 from public.hospital_visits));
update public.hospital_orders set status = 'done', result_note = 'Hb 13' where id = 'b0000000-0000-0000-0000-00000000f1e1';
select t.ok('lab marks the test done; done_by recorded', (select status = 'done' and done_by = '00000000-0000-0000-0000-00000000f1a3'
  and done_at is not null from public.hospital_orders where id = 'b0000000-0000-0000-0000-00000000f1e1'));
select t.ok('result file path must be this order''s folder', t.fails($$update public.hospital_orders set result_path = 'x/y/z.pdf'
  where id = 'b0000000-0000-0000-0000-00000000f1e1'$$));
update public.hospital_visits set diagnosis = 'changed by lab' where id = 'a0000000-0000-0000-0000-00000000f1d1';
select t.ok('lab cannot rewrite the consultation', (select diagnosis from public.hospital_visits
  where id = 'a0000000-0000-0000-0000-00000000f1d1') = 'Fever');
select t.ok('lab may read the result file of its order', public.hospital_file_ok(
  '90000000-0000-0000-0000-00000000f1b1/b0000000-0000-0000-0000-00000000f1e1/r.pdf', true));
select t.ok('no file for pharmacy orders', not public.hospital_file_ok(
  '90000000-0000-0000-0000-00000000f1b1/b0000000-0000-0000-0000-00000000f1e2/r.pdf', true));

-- Staff with no department and another hospital see nothing.
select t.as_user('00000000-0000-0000-0000-00000000f1a4');
select t.ok('staff without a department see no visits or orders',
  (select count(*) = 0 from public.hospital_visits) and (select count(*) = 0 from public.hospital_orders));
select t.as_user('00000000-0000-0000-0000-00000000f1a5');
select t.ok('another hospital sees nothing', (select count(*) = 0 from public.hospital_visits)
  and (select count(*) = 0 from public.hospital_departments where business_id = '90000000-0000-0000-0000-00000000f1b1'));
select t.ok('another hospital cannot read result files', not public.hospital_file_ok(
  '90000000-0000-0000-0000-00000000f1b1/b0000000-0000-0000-0000-00000000f1e1/r.pdf', false));

-- Owner admits to IP and discharges; owner sees all.
select t.as_user('00000000-0000-0000-0000-00000000f1a1');
update public.hospital_visits set department_id = 'd0000000-0000-0000-0000-00000000f103', status = 'admitted', bed = 'A-3'
  where id = 'a0000000-0000-0000-0000-00000000f1d2';
select t.ok('admission records the time', (select admitted_at is not null and bed = 'A-3' from public.hospital_visits
  where id = 'a0000000-0000-0000-0000-00000000f1d2'));
select t.ok('cannot move a visit to another hospital''s department', t.fails($$update public.hospital_visits
  set department_id = (select id from public.hospital_departments where business_id = '90000000-0000-0000-0000-00000000f1b2' limit 1)
  where id = 'a0000000-0000-0000-0000-00000000f1d2'$$) or not exists (select 1 from public.hospital_departments
  where business_id = '90000000-0000-0000-0000-00000000f1b2'));
update public.hospital_visits set status = 'discharged', discharge_summary = 'Stable' where id = 'a0000000-0000-0000-0000-00000000f1d2';
select t.ok('discharge records the time', (select discharged_at is not null from public.hospital_visits
  where id = 'a0000000-0000-0000-0000-00000000f1d2'));
select t.ok('owner sees all orders', (select count(*) = 2 from public.hospital_orders));
