-- Access tests for the labs/emergency directory. Synthetic users only; local throwaway DB.
-- E = directory editor, U = ordinary signed-in user (also a shop owner), anon = visitor.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000003e1', 'dir-editor@example.test'),
  ('00000000-0000-0000-0000-0000000003f1', 'dir-user@example.test');
insert into public.directory_editors(user_id) values ('00000000-0000-0000-0000-0000000003e1');
insert into public.businesses(id, kind, legal_name) values ('30000000-0000-0000-0000-00000000000a', 'chemist', 'ZZ Dir Chemist');
insert into public.business_members(business_id, user_id, role) values ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000003f1', 'owner');
create temp table cv(k text primary key, val text);
grant all on cv to anon, authenticated;

select t.as_user(null);
select t.ok('anonymous is not an editor', not public.am_directory_editor());
select t.ok('anonymous cannot add listings', t.fails($$select public.save_care_listing(null, 'lab', 'X Lab', 'Hyd', 'Hyd', null, null, false, false, null, null)$$));
select t.ok('anonymous cannot write table directly', t.fails($$insert into public.care_listings(kind, name, district, town, created_by) values ('lab', 'X', 'Hyd', 'Hyd', gen_random_uuid())$$));
select t.ok('anonymous cannot see editors list', t.fails('select * from public.directory_editors'));

select t.as_user('00000000-0000-0000-0000-0000000003f1');
select t.ok('shop owner is not a directory editor', not public.am_directory_editor());
select t.ok('non-editor cannot add listing', t.fails($$select public.save_care_listing(null, 'lab', 'X Lab', 'Hyd', 'Hyd', null, null, false, false, null, null)$$, 'not_allowed'));
select t.ok('non-editor cannot update table directly', t.fails($$update public.care_listings set name = 'x'$$));

select t.as_user('00000000-0000-0000-0000-0000000003e1');
select t.ok('editor is an editor', public.am_directory_editor());
insert into cv values ('lab', public.save_care_listing(null, 'lab', '  TEST Diagnostics  ', 'Hyderabad', 'Ameerpet', 'Road 1', '040 1234 5678', false, true, 'CBC, sugar', '7 am - 9 pm'));
insert into cv values ('er', public.save_care_listing(null, 'emergency', 'TEST General Casualty', 'Warangal', 'Hanamkonda', null, '0870-123456', true, false, null, null));
select t.ok('editor adds a lab (name trimmed, unverified)', (select name = 'TEST Diagnostics' and verification_status = 'unverified' from public.care_listings where id::text = (select val from cv where k = 'lab')));
select t.ok('bad kind rejected', t.fails($$select public.save_care_listing(null, 'spa', 'X Spa', 'Hyd', 'Hyd', null, null, false, false, null, null)$$, 'bad_kind'));
select t.ok('one-letter name rejected', t.fails($$select public.save_care_listing(null, 'lab', 'X', 'Hyd', 'Hyd', null, null, false, false, null, null)$$, 'bad_name'));
select t.ok('bad phone rejected', t.fails($$select public.save_care_listing(null, 'lab', 'X Lab', 'Hyd', 'Hyd', null, 'call me', false, false, null, null)$$, 'bad_phone'));
select t.ok('verify without a note rejected', t.fails(format('select public.set_care_listing_verified(%L, true, %L)', (select val from cv where k = 'lab'), ' ok '), 'note_required'));
select public.set_care_listing_verified((select val from cv where k = 'lab')::uuid, true, 'Called 29 Oct, confirmed phone and home collection');
select t.ok('editor verifies with note', (select verification_status = 'verified' and verified_at is not null and verified_note like 'Called%' from public.care_listings where id::text = (select val from cv where k = 'lab')));
select public.save_care_listing((select val from cv where k = 'lab')::uuid, 'lab', 'TEST Diagnostics', 'Hyderabad', 'Ameerpet', 'Road 1', '040 1234 5678', false, true, 'CBC, sugar, thyroid', '7 am - 9 pm');
select t.ok('editing services keeps verification', (select verification_status = 'verified' from public.care_listings where id::text = (select val from cv where k = 'lab')));
select public.save_care_listing((select val from cv where k = 'lab')::uuid, 'lab', 'TEST Diagnostics', 'Hyderabad', 'Ameerpet', 'Road 1', '040 9999 0000', false, true, 'CBC, sugar, thyroid', '7 am - 9 pm');
select t.ok('changing the phone resets verification', (select verification_status = 'unverified' and verified_note is null from public.care_listings where id::text = (select val from cv where k = 'lab')));
select public.set_care_listing_active((select val from cv where k = 'er')::uuid, false);

select t.as_user(null);
select t.ok('anonymous sees the active lab', t.rows($$select id from public.care_listings where name = 'TEST Diagnostics'$$) = 1);
select t.ok('anonymous does not see a hidden listing', t.rows($$select id from public.care_listings where name = 'TEST General Casualty'$$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000003e1');
select t.ok('editor still sees hidden listing', t.rows($$select * from public.care_listings where name = 'TEST General Casualty'$$) = 1);
select t.ok('editing a missing listing rejected', t.fails($$select public.set_care_listing_active(gen_random_uuid(), true)$$, 'not_found'));
select t.as_user('00000000-0000-0000-0000-0000000003f1');
select t.ok('non-editor cannot verify', t.fails(format('select public.set_care_listing_verified(%L, true, %L)', (select val from cv where k = 'lab'), 'Called and confirmed'), 'not_allowed'));
select t.ok('non-editor cannot hide', t.fails(format('select public.set_care_listing_active(%L, false)', (select val from cv where k = 'lab')), 'not_allowed'));

reset role;
select t.ok('table refuses verified without note/date', t.fails($$update public.care_listings set verification_status = 'verified', verified_at = null where name = 'TEST Diagnostics'$$));
select t.ok('audit log records create, verify, update and hide', (select count(*) from public.audit_logs where entity_type = 'care_listing') >= 6);
