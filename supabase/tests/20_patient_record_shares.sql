-- Access tests for time-limited vault record sharing. Synthetic users only; local throwaway DB.
-- O = shop A owner, S = shop A staff, O2 = shop B owner, P = patient (joined A and B), P2 = other patient.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000002a1', 'share-owner-a@example.test'),
  ('00000000-0000-0000-0000-0000000002a2', 'share-staff-a@example.test'),
  ('00000000-0000-0000-0000-0000000002b1', 'share-owner-b@example.test'),
  ('00000000-0000-0000-0000-0000000002c1', 'share-patient1@example.test'),
  ('00000000-0000-0000-0000-0000000002c2', 'share-patient2@example.test');
update public.profiles set full_name = 'Share Patient One' where user_id = '00000000-0000-0000-0000-0000000002c1';
insert into public.businesses(id, kind, legal_name) values
  ('20000000-0000-0000-0000-00000000000a', 'chemist', 'ZZ Share Chemist A'),
  ('20000000-0000-0000-0000-00000000000b', 'chemist', 'ZZ Share Chemist B');
insert into public.business_members(business_id, user_id, role) values
  ('20000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000002a1', 'owner'),
  ('20000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000002a2', 'staff'),
  ('20000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000002b1', 'owner');
insert into storage.buckets(id, name) select 'patient-vault', 'patient-vault' where not exists (select 1 from storage.buckets where id = 'patient-vault');
-- Patient's vault: two files (one prescription, one report) + P2's own file.
insert into storage.objects(bucket_id, name) values
  ('patient-vault', '00000000-0000-0000-0000-0000000002c1/rx1.pdf'),
  ('patient-vault', '00000000-0000-0000-0000-0000000002c1/report1.pdf'),
  ('patient-vault', '00000000-0000-0000-0000-0000000002c2/other.pdf');
insert into public.patient_records(id, user_id, title, kind, file_path, consent_at) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000002c1', 'TEST Fever prescription', 'prescription', '00000000-0000-0000-0000-0000000002c1/rx1.pdf', now()),
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-0000000002c1', 'TEST Blood report', 'report', '00000000-0000-0000-0000-0000000002c1/report1.pdf', now()),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-0000000002c2', 'TEST Other', 'prescription', '00000000-0000-0000-0000-0000000002c2/other.pdf', now());

create temp table sv(k text primary key, val text);
grant all on sv to anon, authenticated;

select t.as_user('00000000-0000-0000-0000-0000000002a1');
insert into sv values ('codeA', public.shop_join_code('20000000-0000-0000-0000-00000000000a'));
select t.as_user('00000000-0000-0000-0000-0000000002b1');
insert into sv values ('codeB', public.shop_join_code('20000000-0000-0000-0000-00000000000b'));

select t.as_user('00000000-0000-0000-0000-0000000002c1');
select public.join_shop((select val from sv where k = 'codeA'), true);
select public.join_shop((select val from sv where k = 'codeB'), true);

-- Before sharing
select t.as_user('00000000-0000-0000-0000-0000000002a2');
select t.ok('shop cannot read an unshared vault file', t.rows($$select * from storage.objects where bucket_id = 'patient-vault'$$) = 0);
select t.ok('shop has nothing shared yet', t.rows($$select * from public.list_shop_shared_records('20000000-0000-0000-0000-00000000000a')$$) = 0);

-- Sharing rules
select t.as_user('00000000-0000-0000-0000-0000000002c1');
select t.ok('share without consent rejected', t.fails($$select public.share_record('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 1, false)$$, 'consent_required'));
select t.ok('share for 30 days rejected (only 1/3/7)', t.fails($$select public.share_record('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 30, true)$$, 'bad_days'));
select t.ok('cannot share another patient''s record', t.fails($$select public.share_record('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-00000000000a', 1, true)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000002c2');
select t.ok('cannot share with a shop not joined', t.fails($$select public.share_record('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-00000000000a', 1, true)$$, 'not_joined'));
select t.ok('patients cannot read share table directly', t.fails('select * from public.patient_record_shares'));

select t.as_user('00000000-0000-0000-0000-0000000002c1');
insert into sv values ('s1', public.share_record('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 1, true));
select t.ok('patient sees live share with shop name', (select live and shop_name = 'ZZ Share Chemist A' from public.list_my_record_shares() where id::text = (select val from sv where k = 's1')));

-- Shop A can read only the shared file
select t.as_user('00000000-0000-0000-0000-0000000002a2');
select t.ok('shop staff sees shared record title and patient name',
  (select title = 'TEST Fever prescription' and patient_name = 'Share Patient One' from public.list_shop_shared_records('20000000-0000-0000-0000-00000000000a')));
select t.ok('shared file NOT readable from storage before an audited open', t.rows($$select * from storage.objects where name = '00000000-0000-0000-0000-0000000002c1/rx1.pdf'$$) = 0);
select t.ok('open returns the file path', public.open_shared_record((select val from sv where k = 's1')::uuid) = '00000000-0000-0000-0000-0000000002c1/rx1.pdf');
select t.ok('after the open, shop staff can read the shared file (for a signed URL)', t.rows($$select * from storage.objects where name = '00000000-0000-0000-0000-0000000002c1/rx1.pdf'$$) = 1);
select t.ok('shop cannot read the patient''s unshared report', t.rows($$select * from storage.objects where name = '00000000-0000-0000-0000-0000000002c1/report1.pdf'$$) = 0);
select t.ok('shop cannot read vault records table', t.rows('select * from public.patient_records') = 0);
select t.ok('shop cannot read the opens table', t.fails('select * from public.patient_record_share_opens'));
select t.as_user('00000000-0000-0000-0000-0000000002a1');
select t.ok('another member of the same shop cannot read it without their own open', t.rows($$select * from storage.objects where name = '00000000-0000-0000-0000-0000000002c1/rx1.pdf'$$) = 0);
reset role;
update public.patient_record_share_opens set opened_at = now() - interval '3 minutes';
select t.as_user('00000000-0000-0000-0000-0000000002a2');
select t.ok('read window closes 2 minutes after the open', t.rows($$select * from storage.objects where name = '00000000-0000-0000-0000-0000000002c1/rx1.pdf'$$) = 0);
select public.open_shared_record((select val from sv where k = 's1')::uuid);
select t.ok('shop cannot revoke the patient''s share', t.fails(format('select public.revoke_record_share(%L)', (select val from sv where k = 's1')), 'not_allowed'));

-- Other shop / other patient / anon
select t.as_user('00000000-0000-0000-0000-0000000002b1');
select t.ok('other shop cannot read the shared file', t.rows($$select * from storage.objects where bucket_id = 'patient-vault'$$) = 0);
select t.ok('other shop cannot open the share', t.fails(format('select public.open_shared_record(%L)', (select val from sv where k = 's1')), 'not_allowed'));
select t.ok('other shop cannot list shop A shares', t.fails($$select * from public.list_shop_shared_records('20000000-0000-0000-0000-00000000000a')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000002c2');
select t.ok('other patient cannot read the shared file', t.rows($$select * from storage.objects where name like '00000000-0000-0000-0000-0000000002c1/%'$$) = 0);
select t.ok('other patient sees no shares', t.rows('select * from public.list_my_record_shares()') = 0);
select t.as_user(null);
select t.ok('anonymous cannot read vault files', t.rows($$select * from storage.objects where bucket_id = 'patient-vault'$$) = 0);
select t.ok('anonymous cannot open shares', t.fails(format('select public.open_shared_record(%L)', (select val from sv where k = 's1'))));

-- View count visible to patient
select t.as_user('00000000-0000-0000-0000-0000000002c1');
select t.ok('patient sees the shop viewed it twice', (select view_count = 2 and last_viewed_at is not null from public.list_my_record_shares() where id::text = (select val from sv where k = 's1')));

-- Re-share replaces the live share; revoke ends access
insert into sv values ('s2', public.share_record('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-00000000000a', 3, true));
select t.ok('re-sharing ends the earlier share (one live share per record and shop)',
  (select count(*) filter (where live) = 1 from public.list_my_record_shares() where record_id = '30000000-0000-0000-0000-000000000001'));
select t.as_user('00000000-0000-0000-0000-0000000002a2');
select public.open_shared_record((select val from sv where k = 's2')::uuid);
select t.as_user('00000000-0000-0000-0000-0000000002c1');
select public.revoke_record_share((select val from sv where k = 's2')::uuid);
select t.ok('revoking twice is rejected', t.fails(format('select public.revoke_record_share(%L)', (select val from sv where k = 's2')), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000002a2');
select t.ok('after revoke shop cannot read the file even right after an open', t.rows($$select * from storage.objects where bucket_id = 'patient-vault'$$) = 0);
select t.ok('after revoke shop cannot open', t.fails(format('select public.open_shared_record(%L)', (select val from sv where k = 's2')), 'share_ended'));
select t.ok('after revoke nothing listed for the shop', t.rows($$select * from public.list_shop_shared_records('20000000-0000-0000-0000-00000000000a')$$) = 0);

-- Expiry
select t.as_user('00000000-0000-0000-0000-0000000002c1');
insert into sv values ('s3', public.share_record('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-00000000000a', 7, true));
reset role;
update public.patient_record_shares set expires_at = now() - interval '1 minute' where id::text = (select val from sv where k = 's3');
select t.as_user('00000000-0000-0000-0000-0000000002a2');
select t.ok('expired share gives no file access', t.rows($$select * from storage.objects where bucket_id = 'patient-vault'$$) = 0);
select t.ok('expired share cannot be opened', t.fails(format('select public.open_shared_record(%L)', (select val from sv where k = 's3')), 'share_ended'));

-- Leaving the shop ends shares
select t.as_user('00000000-0000-0000-0000-0000000002c1');
insert into sv values ('s4', public.share_record('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-00000000000b', 7, true));
select public.leave_shop('20000000-0000-0000-0000-00000000000b');
select t.ok('leaving a shop revokes its shares', (select not live from public.list_my_record_shares() where id::text = (select val from sv where k = 's4')));
select t.as_user('00000000-0000-0000-0000-0000000002b1');
select t.ok('shop that was left cannot read the file', t.rows($$select * from storage.objects where bucket_id = 'patient-vault'$$) = 0);

-- Deleting the record removes its shares
select t.as_user('00000000-0000-0000-0000-0000000002c1');
delete from public.patient_records where id = '30000000-0000-0000-0000-000000000001';
reset role;
select t.ok('deleting a record deletes its shares', not exists (select 1 from public.patient_record_shares where record_id = '30000000-0000-0000-0000-000000000001'));
select t.ok('audit log records share, view and revoke', (select count(*) from public.audit_logs where entity_type = 'patient_record_share') >= 7);
select t.ok('every open (3 in this test) is in the audit log', (select count(*) from public.audit_logs where entity_type = 'patient_record_share' and action = 'viewed') = 3);
select t.ok('audit entity ids are uuids pointing at shares', not exists (select 1 from public.audit_logs a where a.entity_type = 'patient_record_share' and a.entity_id is null));
select t.ok('audit log has no record titles', not exists (select 1 from public.audit_logs where details::text ilike any (array['%fever%', '%blood%', '%rx1%'])));
