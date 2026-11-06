-- Upload restrictions and doctor/hospital verification (20261030140000). Synthetic data only.
select t.ok('every bucket limits file types to what the app accepts, and stays private',
  (select bool_and(not public and allowed_mime_types is not null) from storage.buckets where id in ('bill-files','edu-videos','patient-vault','rx-scans','shop-photos'))
  and (select allowed_mime_types = array['video/mp4','video/webm'] from storage.buckets where id = 'edu-videos')
  and (select not ('image/svg+xml' = any(allowed_mime_types)) and not ('text/html' = any(allowed_mime_types)) from storage.buckets where id = 'bill-files'));
select t.ok('size limits match live (bills/rx 20 MB since 20261102114524, shop photos 20 MB since 20261106190000)', (select array_agg(file_size_limit order by id) = array[20971520, 52428800, 10485760, 20971520, 20971520]::bigint[]
  from storage.buckets where id in ('bill-files','edu-videos','patient-vault','rx-scans','shop-photos')));

insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000009d1', 'cv-doctor@example.test'),
  ('00000000-0000-0000-0000-0000000009e1', 'cv-editor@example.test'),
  ('00000000-0000-0000-0000-0000000009f1', 'cv-someone@example.test');
insert into public.directory_editors(user_id) values ('00000000-0000-0000-0000-0000000009e1');
create temp table pcv(k text primary key, val text);
grant all on pcv to anon, authenticated;
select t.as_user('00000000-0000-0000-0000-0000000009d1');
with n as (insert into public.care_profiles(kind, name, specialty, town, district, published) values ('doctor', 'ZZ Dr Test', 'General', 'Testpur', 'Testdist', false) returning id)
insert into pcv select 'p', id::text from n;
with u as (update public.care_profiles set verification_status = 'verified' where id = (select val::uuid from pcv where k='p') returning verification_status)
select t.ok('the owner still cannot mark their own profile verified', bool_and(verification_status = 'unverified')) from u;
select t.ok('the owner cannot write a verification record', t.fails(format($q$insert into public.care_profile_verifications(profile_id, verified_by, note) values (%L, auth.uid(), 'self check')$q$, (select val from pcv where k='p')), 'permission denied'));
select t.ok('the owner cannot call the editor RPC', t.fails(format($q$select public.set_care_profile_verified(%L, true, 'called by phone')$q$, (select val from pcv where k='p')), 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000009e1');
select t.ok('an unpublished profile cannot be verified', t.fails(format($q$select public.set_care_profile_verified(%L, true, 'called by phone')$q$, (select val from pcv where k='p')), 'not_published'));
reset role;
update public.care_profiles set published = true where id = (select val::uuid from pcv where k='p');
select t.as_user('00000000-0000-0000-0000-0000000009e1');
select t.ok('a note on how it was checked is required', t.fails(format($q$select public.set_care_profile_verified(%L, true, 'ok')$q$, (select val from pcv where k='p')), 'note_required'));
select public.set_care_profile_verified((select val::uuid from pcv where k='p'), true, 'Called clinic, registration seen');
select t.ok('editor review list shows it verified and current with the private note',
  (select current and note = 'Called clinic, registration seen' from public.list_care_profiles_for_review() where id = (select val::uuid from pcv where k='p')));

select t.as_user(null);
select t.as_user('00000000-0000-0000-0000-0000000009d1');
update public.care_profiles set published = true where id = (select val::uuid from pcv where k='p');
select t.as_user(null);
select t.ok('visitors see that it is verified and when (re-saving without changes keeps it)', t.rows(format($q$select verified_at from public.care_profile_verifications where profile_id = %L$q$, (select val from pcv where k='p'))) = 1);
select t.ok('visitors cannot read the private note', t.fails($q$select note from public.care_profile_verifications$q$, 'permission denied'));
select t.ok('visitors cannot use the review list', t.fails($q$select * from public.list_care_profiles_for_review()$q$, 'permission denied'));

select t.as_user('00000000-0000-0000-0000-0000000009d1');
update public.care_profiles set phone = '+91 90000 00009' where id = (select val::uuid from pcv where k='p');
select t.as_user('00000000-0000-0000-0000-0000000009e1');
select t.ok('an owner edit after verification makes it need a recheck', (select not current from public.list_care_profiles_for_review() where id = (select val::uuid from pcv where k='p')));
select t.as_user(null);
select t.ok('after the edit, visitors no longer see it as verified', t.rows($q$select 1 from public.care_profile_verifications$q$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000009e1');
select public.set_care_profile_verified((select val::uuid from pcv where k='p'), false, null);
select t.ok('editor can remove a verification', t.rows(format($q$select 1 from public.care_profile_verifications where profile_id = %L$q$, (select val from pcv where k='p'))) = 0);
select t.as_user('00000000-0000-0000-0000-0000000009f1');
select t.ok('a non-editor cannot see the review list', t.fails($q$select * from public.list_care_profiles_for_review()$q$, 'not_allowed'));
reset role;
select t.ok('verify and unverify were audited without the note', (select count(*) = 2 and bool_and(details = '{}'::jsonb) from public.audit_logs where entity_type = 'care_profile' and entity_id = (select val::uuid from pcv where k='p')));
