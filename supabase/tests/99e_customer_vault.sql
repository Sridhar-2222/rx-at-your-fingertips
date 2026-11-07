-- Universal customer vault (20261107140000): access tests. Synthetic users only; local throwaway DB.
-- O = shop A owner, S = shop A staff, O2 = shop B owner, P = patient joined A, P2 = patient joined B only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000e01', 'vault-owner-a@example.test'),
  ('00000000-0000-0000-0000-000000000e02', 'vault-staff-a@example.test'),
  ('00000000-0000-0000-0000-000000000e03', 'vault-owner-b@example.test'),
  ('00000000-0000-0000-0000-000000000e04', 'vault-patient1@example.test'),
  ('00000000-0000-0000-0000-000000000e05', 'vault-patient2@example.test');
update public.profiles set full_name = 'Vault Patient One', phone = '9000000001' where user_id = '00000000-0000-0000-0000-000000000e04';
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-0000000000e1', 'chemist', 'ZZ Vault Chemist A'),
  ('90000000-0000-0000-0000-0000000000e2', 'chemist', 'ZZ Vault Chemist B');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000e01', 'owner'),
  ('90000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000e02', 'staff'),
  ('90000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-000000000e03', 'owner');

create temp table vv_vault(k text primary key, val text);
grant all on vv_vault to anon, authenticated;
select t.as_user('00000000-0000-0000-0000-000000000e01');
insert into vv_vault values ('codeA', public.shop_join_code('90000000-0000-0000-0000-0000000000e1'));
select t.as_user('00000000-0000-0000-0000-000000000e03');
insert into vv_vault values ('codeB', public.shop_join_code('90000000-0000-0000-0000-0000000000e2'));
select t.as_user('00000000-0000-0000-0000-000000000e04');
select public.join_shop((select val from vv_vault where k = 'codeA'), true);
select t.as_user('00000000-0000-0000-0000-000000000e05');
select public.join_shop((select val from vv_vault where k = 'codeB'), true);

-- Staff of A uploads a file for P (joined) — storage insert as the staff member.
select t.as_user('00000000-0000-0000-0000-000000000e02');
insert into storage.objects(bucket_id, name, owner) values
  ('shop-patient-files', '90000000-0000-0000-0000-0000000000e1/00000000-0000-0000-0000-000000000e04/rx.pdf', '00000000-0000-0000-0000-000000000e02');
select t.ok('shop staff sees joined patient with name and phone',
  (select patient_name = 'Vault Patient One' and patient_phone = '9000000001' from public.list_shop_patients('90000000-0000-0000-0000-0000000000e1')
   where patient_id = '00000000-0000-0000-0000-000000000e04'));
select t.ok('shop A does not list shop B patients',
  not exists (select 1 from public.list_shop_patients('90000000-0000-0000-0000-0000000000e1') where patient_id = '00000000-0000-0000-0000-000000000e05'));
insert into vv_vault values ('f1', public.add_shop_patient_file('90000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000e04',
  'TEST Prescription', 'prescription', '90000000-0000-0000-0000-0000000000e1/00000000-0000-0000-0000-000000000e04/rx.pdf')::text);
select t.ok('staff can record a file for a joined patient', (select count(*) from public.shop_patient_files) = 1);
select t.ok('staff cannot upload to storage for a patient not joined to the shop',
  t.fails($$insert into storage.objects(bucket_id, name, owner) values ('shop-patient-files',
    '90000000-0000-0000-0000-0000000000e1/00000000-0000-0000-0000-000000000e05/x.pdf', '00000000-0000-0000-0000-000000000e02')$$));
select t.ok('staff cannot record a file for a patient not joined to the shop',
  t.fails($$select public.add_shop_patient_file('90000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000e05',
    'x', 'other', '90000000-0000-0000-0000-0000000000e1/00000000-0000-0000-0000-000000000e05/x.pdf')$$, 'patient_not_joined'));
select t.ok('staff cannot record a path outside the patient folder',
  t.fails($$select public.add_shop_patient_file('90000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000e04',
    'x', 'other', '90000000-0000-0000-0000-0000000000e2/00000000-0000-0000-0000-000000000e04/rx.pdf')$$, 'bad_file'));
select t.ok('staff reads the stored file', t.rows($$select 1 from storage.objects where bucket_id = 'shop-patient-files'$$) = 1);
select t.ok('staff cannot delete a file record (owner/admin only)',
  t.fails($$select public.delete_shop_patient_file((select val from vv_vault where k = 'f1')::uuid)$$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-000000000e03');
select t.ok('other shop cannot list shop A patients',
  t.fails($$select * from public.list_shop_patients('90000000-0000-0000-0000-0000000000e1')$$, 'not_allowed'));
select t.ok('other shop sees no shop A file rows', t.rows($$select 1 from public.shop_patient_files$$) = 0);
select t.ok('other shop cannot read shop A storage objects', t.rows($$select 1 from storage.objects where bucket_id = 'shop-patient-files'$$) = 0);

select t.as_user('00000000-0000-0000-0000-000000000e04');
select t.ok('patient sees the file the shop stored for them', (select count(*) from public.list_my_shop_files()) = 1);
select t.ok('patient can read that file from storage', t.rows($$select 1 from storage.objects where bucket_id = 'shop-patient-files'$$) = 1);
select t.ok('patient cannot list the shop patients', t.fails($$select * from public.list_shop_patients('90000000-0000-0000-0000-0000000000e1')$$, 'not_allowed'));
select t.ok('patient cannot insert vault rows directly',
  t.fails($$insert into public.shop_patient_files(business_id, patient_id, title, file_path, created_by) values
    ('90000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-000000000e04', 'x', 'p', '00000000-0000-0000-0000-000000000e04')$$));

select t.as_user('00000000-0000-0000-0000-000000000e05');
select t.ok('another patient sees none of P files', (select count(*) from public.list_my_shop_files()) = 0
  and t.rows($$select 1 from storage.objects where bucket_id = 'shop-patient-files'$$) = 0);

-- Patient leaves: shop keeps the record but no longer sees name/phone and cannot add new files.
select t.as_user('00000000-0000-0000-0000-000000000e04');
select public.leave_shop('90000000-0000-0000-0000-0000000000e1');
select t.as_user('00000000-0000-0000-0000-000000000e01');
select t.ok('after leaving, name and phone are hidden from the shop',
  (select patient_name = '' and patient_phone is null and status = 'left' from public.list_shop_patients('90000000-0000-0000-0000-0000000000e1')
   where patient_id = '00000000-0000-0000-0000-000000000e04'));
select t.ok('after leaving, no new uploads for that patient',
  t.fails($$insert into storage.objects(bucket_id, name, owner) values ('shop-patient-files',
    '90000000-0000-0000-0000-0000000000e1/00000000-0000-0000-0000-000000000e04/new.pdf', '00000000-0000-0000-0000-000000000e01')$$));
select t.ok('owner can delete a mistaken file record',
  public.delete_shop_patient_file((select val from vv_vault where k = 'f1')::uuid) like '90000000-%');
select t.ok('anon cannot call vault functions',
  not has_function_privilege('anon', 'public.list_shop_patients(uuid)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.list_my_shop_files()', 'EXECUTE'));

-- ---- Every business kind (7 Nov 2026): a clinic keeps files for its customers; files carry phone-read text. ----
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000e06', 'vault-clinic-owner@example.test'),
  ('00000000-0000-0000-0000-000000000e07', 'vault-patient3@example.test');
insert into public.businesses(id, kind, legal_name) values ('90000000-0000-0000-0000-0000000000e3', 'clinic', 'ZZ Vault Clinic C');
insert into public.business_members(business_id, user_id, role) values ('90000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-000000000e06', 'owner');
select t.as_user('00000000-0000-0000-0000-000000000e06');
insert into vv_vault values ('codeC', public.shop_join_code('90000000-0000-0000-0000-0000000000e3'));
select t.ok('a clinic gets a customer join code', (select val ~ '^[A-HJ-NP-Z2-9]{8}$' from vv_vault where k = 'codeC'));
select t.as_user('00000000-0000-0000-0000-000000000e07');
select t.ok('anyone can preview a clinic code', (select shop_name = 'ZZ Vault Clinic C' from public.preview_join_code((select val from vv_vault where k = 'codeC'))));
select t.ok('a customer joins the clinic with consent', public.join_shop((select val from vv_vault where k = 'codeC'), true) = '90000000-0000-0000-0000-0000000000e3');
select t.ok('pre-orders to a clinic are refused (chemists only)',
  t.fails($$select public.submit_preorder('90000000-0000-0000-0000-0000000000e3', gen_random_uuid(), null, '[{"name":"Dolo 650","qty":1}]'::jsonb)$$, 'not_chemist'));
select t.as_user('00000000-0000-0000-0000-000000000e06');
insert into storage.objects(bucket_id, name, owner) values
  ('shop-patient-files', '90000000-0000-0000-0000-0000000000e3/00000000-0000-0000-0000-000000000e07/report.jpg', '00000000-0000-0000-0000-000000000e06');
select t.ok('clinic records a file with date and phone-read text',
  public.add_shop_patient_file('90000000-0000-0000-0000-0000000000e3', '00000000-0000-0000-0000-000000000e07', 'Thyroid report', 'report',
    '90000000-0000-0000-0000-0000000000e3/00000000-0000-0000-0000-000000000e07/report.jpg', '2026-11-05', '  TSH 2.1 uIU/mL  ' || repeat('x', 9000)) is not null);
select t.ok('read text is trimmed and capped at 8000 characters',
  (select char_length(ocr_text) = 8000 and left(ocr_text, 3) = 'TSH' and doc_date = '2026-11-05' from public.shop_patient_files where title = 'Thyroid report'));
select t.ok('clinic finds the file by words read from it',
  t.rows($$select 1 from public.shop_patient_files where business_id = '90000000-0000-0000-0000-0000000000e3' and ocr_text ilike '%tsh%'$$) = 1);
select t.as_user('00000000-0000-0000-0000-000000000e01');
select t.ok('a chemist cannot see the clinic customer files', t.rows($$select 1 from public.shop_patient_files where title = 'Thyroid report'$$) = 0);
select t.as_user('00000000-0000-0000-0000-000000000e07');
select t.ok('the customer sees the clinic file with its date',
  (select count(*) = 1 and bool_and(doc_date = '2026-11-05' and shop_name = 'ZZ Vault Clinic C') from public.list_my_shop_files()));
reset role;
