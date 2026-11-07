-- Access tests for the generic Universal Customer Vault. Synthetic users only; run on a throwaway local database
-- after a Supabase-like stub (auth, storage, t.* helpers). See README "Testing".
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 'owner@example.test'),
  ('00000000-0000-0000-0000-0000000000f2', 'staff@example.test'),
  ('00000000-0000-0000-0000-0000000000f3', 'other-owner@example.test'),
  ('00000000-0000-0000-0000-0000000000f4', 'customer@example.test'),
  ('00000000-0000-0000-0000-0000000000f5', 'customer2@example.test');
create temp table uv(k text primary key, val text);
grant all on uv to anon, authenticated;

select t.as_user('00000000-0000-0000-0000-0000000000f1');
insert into uv values ('org', public.uv_create_org('Acme Accounts')::text);
select t.ok('owner adds staff', public.uv_add_member((select val::uuid from uv where k='org'), '00000000-0000-0000-0000-0000000000f2', 'staff') = 'ok');
insert into uv values ('code', public.uv_join_code((select val::uuid from uv where k='org')));
select t.ok('join code is 8 letters', (select val ~ '^[A-HJ-NP-Z2-9]{8}$' from uv where k='code'));
select t.ok('second call returns the same code', public.uv_join_code((select val::uuid from uv where k='org')) = (select val from uv where k='code'));
select t.as_user('00000000-0000-0000-0000-0000000000f3');
insert into uv values ('org2', public.uv_create_org('Other Clinic')::text);
select t.ok('another business cannot read the code', t.fails($$select public.uv_join_code((select val::uuid from uv where k='org'))$$, 'not_allowed'));

select t.as_user(null);
select t.ok('visitors can preview a code', (select org_name = 'Acme Accounts' from public.uv_preview_code((select val from uv where k='code'))));
select t.ok('visitors cannot join', t.fails($$select public.uv_join((select val from uv where k='code'), true)$$));

select t.as_user('00000000-0000-0000-0000-0000000000f4');
select t.ok('joining needs consent', t.fails($$select public.uv_join((select val from uv where k='code'), false)$$, 'consent_required'));
select t.ok('customer joins with consent, no AI', public.uv_join((select val from uv where k='code'), true, false, 'Ravi') = (select val::uuid from uv where k='org'));

select t.as_user('00000000-0000-0000-0000-0000000000f2');
insert into storage.objects(bucket_id, name, owner) values ('customer-files',
  (select val from uv where k='org') || '/00000000-0000-0000-0000-0000000000f4/a.jpg', '00000000-0000-0000-0000-0000000000f2');
select t.ok('staff cannot store an AI summary without the customer''s AI consent',
  t.fails($$select public.uv_add_file((select val::uuid from uv where k='org'), '00000000-0000-0000-0000-0000000000f4', 'Invoice', 'invoice',
    (select val from uv where k='org') || '/00000000-0000-0000-0000-0000000000f4/a.jpg', '2026-11-05', 'Invoice 42 total 1200', 'An invoice for 1200')$$, 'ai_not_allowed'));
insert into uv values ('f1', public.uv_add_file((select val::uuid from uv where k='org'), '00000000-0000-0000-0000-0000000000f4', 'Invoice', 'invoice',
  (select val from uv where k='org') || '/00000000-0000-0000-0000-0000000000f4/a.jpg', '2026-11-05', 'Invoice 42 total 1200')::text);
select t.ok('staff stores the file with phone-read text', (select ocr_text = 'Invoice 42 total 1200' from public.uv_files where title = 'Invoice'));
select t.ok('staff lists the customer by name', (select display_name = 'Ravi' and file_count = 1 and not ai_ok from public.uv_list_customers((select val::uuid from uv where k='org'))));
select t.ok('staff cannot upload for someone who never joined',
  t.fails($$insert into storage.objects(bucket_id, name, owner) values ('customer-files', (select val from uv where k='org') || '/00000000-0000-0000-0000-0000000000f5/b.jpg', '00000000-0000-0000-0000-0000000000f2')$$));
select t.ok('staff cannot delete files (owner/admin only)', t.fails($$select public.uv_delete_file((select val::uuid from uv where k='f1'))$$, 'not_allowed'));
select t.ok('staff cannot write tables directly', t.fails($$update public.uv_files set title = 'x'$$));

select t.as_user('00000000-0000-0000-0000-0000000000f3');
select t.ok('another business sees no files or customers',
  t.rows('select 1 from public.uv_files') = 0 and t.fails($$select * from public.uv_list_customers((select val::uuid from uv where k='org'))$$, 'not_allowed'));
select t.ok('another business cannot read the stored object', t.rows($$select 1 from storage.objects where bucket_id = 'customer-files'$$) = 0);

select t.as_user('00000000-0000-0000-0000-0000000000f4');
select t.ok('customer sees their own file', (select count(*) = 1 from public.uv_my_files()));
select t.ok('customer can read their stored object', t.rows($$select 1 from storage.objects where bucket_id = 'customer-files'$$) = 1);
select public.uv_set_ai_consent((select val::uuid from uv where k='org'), true);
select t.as_user('00000000-0000-0000-0000-0000000000f2');
insert into storage.objects(bucket_id, name, owner) values ('customer-files',
  (select val from uv where k='org') || '/00000000-0000-0000-0000-0000000000f4/b.jpg', '00000000-0000-0000-0000-0000000000f2');
select t.ok('after the customer says yes to AI, a summary may be stored',
  public.uv_add_file((select val::uuid from uv where k='org'), '00000000-0000-0000-0000-0000000000f4', 'Contract', 'contract',
    (select val from uv where k='org') || '/00000000-0000-0000-0000-0000000000f4/b.jpg', null, null, 'Rental agreement, 11 months') is not null);
select t.as_user('00000000-0000-0000-0000-0000000000f5');
select t.ok('a different customer sees nothing', (select count(*) = 0 from public.uv_my_files()) and t.rows($$select 1 from storage.objects where bucket_id = 'customer-files'$$) = 0);

select t.as_user('00000000-0000-0000-0000-0000000000f4');
select public.uv_leave((select val::uuid from uv where k='org'));
select t.as_user('00000000-0000-0000-0000-0000000000f1');
select t.ok('after leaving: name hidden, AI consent withdrawn',
  (select display_name = '' and status = 'left' and not ai_ok from public.uv_list_customers((select val::uuid from uv where k='org'))));
select t.ok('after leaving: no new uploads',
  t.fails($$insert into storage.objects(bucket_id, name, owner) values ('customer-files', (select val from uv where k='org') || '/00000000-0000-0000-0000-0000000000f4/c.jpg', '00000000-0000-0000-0000-0000000000f1')$$));
select t.ok('owner can delete a mistaken file', public.uv_delete_file((select val::uuid from uv where k='f1')) like '%/a.jpg');
reset role;
select t.ok('every action was audited (audit is not readable by users)', (select count(*) >= 6 from public.uv_audit) and not has_table_privilege('authenticated', 'public.uv_audit', 'SELECT'));
select t.ok('visitors cannot call member functions', not has_function_privilege('anon', 'public.uv_list_customers(uuid)', 'EXECUTE') and not has_function_privilege('anon', 'public.uv_my_files()', 'EXECUTE'));
