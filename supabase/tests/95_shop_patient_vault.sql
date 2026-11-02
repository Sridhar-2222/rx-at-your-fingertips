-- Access tests for the chemist patient vault. Synthetic users only; local throwaway DB.
-- O = shop A owner, S = shop A staff, O2 = shop B owner, P = patient joined A, P2 = patient joined B only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000009a1', 'vault-owner-a@example.test'),
  ('00000000-0000-0000-0000-0000000009a2', 'vault-staff-a@example.test'),
  ('00000000-0000-0000-0000-0000000009b1', 'vault-owner-b@example.test'),
  ('00000000-0000-0000-0000-0000000009c1', 'vault-patient1@example.test'),
  ('00000000-0000-0000-0000-0000000009c2', 'vault-patient2@example.test');
update public.profiles set full_name = 'Vault Patient One', phone = '9000000001' where user_id = '00000000-0000-0000-0000-0000000009c1';
insert into public.businesses(id, kind, legal_name) values
  ('90000000-0000-0000-0000-00000000000a', 'chemist', 'ZZ Vault Chemist A'),
  ('90000000-0000-0000-0000-00000000000b', 'chemist', 'ZZ Vault Chemist B');
insert into public.business_members(business_id, user_id, role) values
  ('90000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000009a1', 'owner'),
  ('90000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000009a2', 'staff'),
  ('90000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000009b1', 'owner');

create temp table vv(k text primary key, val text);
grant all on vv to anon, authenticated;
select t.as_user('00000000-0000-0000-0000-0000000009a1');
insert into vv values ('codeA', public.shop_join_code('90000000-0000-0000-0000-00000000000a'));
select t.as_user('00000000-0000-0000-0000-0000000009b1');
insert into vv values ('codeB', public.shop_join_code('90000000-0000-0000-0000-00000000000b'));
select t.as_user('00000000-0000-0000-0000-0000000009c1');
select public.join_shop((select val from vv where k = 'codeA'), true);
select t.as_user('00000000-0000-0000-0000-0000000009c2');
select public.join_shop((select val from vv where k = 'codeB'), true);

-- Staff of A uploads a file for P (joined) — storage insert as the staff member.
select t.as_user('00000000-0000-0000-0000-0000000009a2');
insert into storage.objects(bucket_id, name, owner) values
  ('shop-patient-files', '90000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000009c1/rx.pdf', '00000000-0000-0000-0000-0000000009a2');
select t.ok('shop staff sees joined patient with name and phone',
  (select patient_name = 'Vault Patient One' and patient_phone = '9000000001' from public.list_shop_patients('90000000-0000-0000-0000-00000000000a')
   where patient_id = '00000000-0000-0000-0000-0000000009c1'));
select t.ok('shop A does not list shop B patients',
  not exists (select 1 from public.list_shop_patients('90000000-0000-0000-0000-00000000000a') where patient_id = '00000000-0000-0000-0000-0000000009c2'));
insert into vv values ('f1', public.add_shop_patient_file('90000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000009c1',
  'TEST Prescription', 'prescription', '90000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000009c1/rx.pdf')::text);
select t.ok('staff can record a file for a joined patient', (select count(*) from public.shop_patient_files) = 1);
select t.ok('staff cannot upload to storage for a patient not joined to the shop',
  t.fails($$insert into storage.objects(bucket_id, name, owner) values ('shop-patient-files',
    '90000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000009c2/x.pdf', '00000000-0000-0000-0000-0000000009a2')$$));
select t.ok('staff cannot record a file for a patient not joined to the shop',
  t.fails($$select public.add_shop_patient_file('90000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000009c2',
    'x', 'other', '90000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000009c2/x.pdf')$$, 'patient_not_joined'));
select t.ok('staff cannot record a path outside the patient folder',
  t.fails($$select public.add_shop_patient_file('90000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000009c1',
    'x', 'other', '90000000-0000-0000-0000-00000000000b/00000000-0000-0000-0000-0000000009c1/rx.pdf')$$, 'bad_file'));
select t.ok('staff reads the stored file', t.rows($$select 1 from storage.objects where bucket_id = 'shop-patient-files'$$) = 1);
select t.ok('staff cannot delete a file record (owner/admin only)',
  t.fails($$select public.delete_shop_patient_file((select val from vv where k = 'f1')::uuid)$$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000009b1');
select t.ok('other shop cannot list shop A patients',
  t.fails($$select * from public.list_shop_patients('90000000-0000-0000-0000-00000000000a')$$, 'not_allowed'));
select t.ok('other shop sees no shop A file rows', t.rows($$select 1 from public.shop_patient_files$$) = 0);
select t.ok('other shop cannot read shop A storage objects', t.rows($$select 1 from storage.objects where bucket_id = 'shop-patient-files'$$) = 0);

select t.as_user('00000000-0000-0000-0000-0000000009c1');
select t.ok('patient sees the file the shop stored for them', (select count(*) from public.list_my_shop_files()) = 1);
select t.ok('patient can read that file from storage', t.rows($$select 1 from storage.objects where bucket_id = 'shop-patient-files'$$) = 1);
select t.ok('patient cannot list the shop patients', t.fails($$select * from public.list_shop_patients('90000000-0000-0000-0000-00000000000a')$$, 'not_allowed'));
select t.ok('patient cannot insert vault rows directly',
  t.fails($$insert into public.shop_patient_files(business_id, patient_id, title, file_path, created_by) values
    ('90000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000009c1', 'x', 'p', '00000000-0000-0000-0000-0000000009c1')$$));

select t.as_user('00000000-0000-0000-0000-0000000009c2');
select t.ok('another patient sees none of P files', (select count(*) from public.list_my_shop_files()) = 0
  and t.rows($$select 1 from storage.objects where bucket_id = 'shop-patient-files'$$) = 0);

-- Patient leaves: shop keeps the record but no longer sees name/phone and cannot add new files.
select t.as_user('00000000-0000-0000-0000-0000000009c1');
select public.leave_shop('90000000-0000-0000-0000-00000000000a');
select t.as_user('00000000-0000-0000-0000-0000000009a1');
select t.ok('after leaving, name and phone are hidden from the shop',
  (select patient_name = '' and patient_phone is null and status = 'left' from public.list_shop_patients('90000000-0000-0000-0000-00000000000a')
   where patient_id = '00000000-0000-0000-0000-0000000009c1'));
select t.ok('after leaving, no new uploads for that patient',
  t.fails($$insert into storage.objects(bucket_id, name, owner) values ('shop-patient-files',
    '90000000-0000-0000-0000-00000000000a/00000000-0000-0000-0000-0000000009c1/new.pdf', '00000000-0000-0000-0000-0000000009a1')$$));
select t.ok('owner can delete a mistaken file record',
  public.delete_shop_patient_file((select val from vv where k = 'f1')::uuid) like '90000000-%');
select t.ok('anon cannot call vault functions',
  not has_function_privilege('anon', 'public.list_shop_patients(uuid)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.list_my_shop_files()', 'EXECUTE'));
reset role;
