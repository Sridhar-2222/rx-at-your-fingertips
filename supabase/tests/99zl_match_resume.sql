-- Match resume, firm card, codes, files (20261127120000_match_resume). Synthetic people only.
-- ae01 owner, ae02 employer (side a), ae03 candidate (side b), ae04 other employer (not member), ae05 outsider.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000ae01', 'o@t.local'), ('00000000-0000-0000-0000-00000000ae02', 'e@t.local'),
  ('00000000-0000-0000-0000-00000000ae03', 'c@t.local'), ('00000000-0000-0000-0000-00000000ae04', 'x@t.local'),
  ('00000000-0000-0000-0000-00000000ae05', 'y@t.local') on conflict do nothing;
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-00000000ae01') on conflict do nothing;
select t.as_user('00000000-0000-0000-0000-00000000ae01');
select public.mx_create_page('RSJOBS', 'Resume jobs', 'jobs', 'Hospitals', 'Staff', array['Pharmacist'], 'Karimnagar');
select public.mx_page_settings((public.mx_page('RSJOBS')->>'id')::uuid, '{"approve_a": false}');
select t.ok('switches start on (show everything)', (public.mx_page('RSJOBS')->>'show_phone')::boolean and (public.mx_page('RSJOBS')->>'show_cert')::boolean);

select t.as_user('00000000-0000-0000-0000-00000000ae02');
select public.mx_join('RSJOBS', 'a', 'City Hospital', 'Multi-speciality, 50 beds', 'Hospital', 'Karimnagar', '9000000002');
select public.mx_post((public.mx_page('RSJOBS')->>'id')::uuid, 'Pharmacist day shift', null, 'Pharmacist', 'Karimnagar', '₹18000 a month');
select t.as_user('00000000-0000-0000-0000-00000000ae03');
select public.mx_join('RSJOBS', 'b', 'Lakshmi', 'B.Pharm', 'Pharmacist', 'Karimnagar', '9000000003');
select t.ok('a member gets a code like RSJ-1234', (public.mx_my((public.mx_page('RSJOBS')->>'id')::uuid)->'me'->>'code') ~ '^RSJ-[0-9]{4}$');
select set_config('t.page', public.mx_page('RSJOBS')->>'id', false);
select set_config('t.me', public.mx_my((public.mx_page('RSJOBS')->>'id')::uuid)->'me'->>'id', false);
select public.mx_update_card(current_setting('t.page')::uuid, jsonb_build_object(
  'words', 'I love hospital work', 'experience', '3 years retail pharmacy', 'qualification', 'B.Pharm', 'languages', 'Telugu, English',
  'photo_path', current_setting('t.page') || '/' || current_setting('t.me') || '/photo.jpg',
  'cert_path', current_setting('t.page') || '/' || current_setting('t.me') || '/cert.pdf'));
select t.ok('card extras saved', public.mx_my(current_setting('t.page')::uuid)->'me'->>'experience' = '3 years retail pharmacy');
select t.ok('a path outside my folder is refused', t.fails($$select public.mx_update_card(current_setting('t.page')::uuid, jsonb_build_object('photo_path', current_setting('t.page') || '/someone/photo.jpg'))$$, 'bad_path'));
select t.ok('too long words are refused', t.fails($$select public.mx_update_card(current_setting('t.page')::uuid, jsonb_build_object('words', repeat('x', 1001)))$$));
-- files
select t.ok('candidate may upload into own folder', public.mx_file_ok(current_setting('t.page') || '/' || current_setting('t.me') || '/photo.jpg', true));
select public.mx_apply((select id from public.mx_posts_open(current_setting('t.page')::uuid, 'pharmacist', null) limit 1), 'Can join now');

select t.as_user('00000000-0000-0000-0000-00000000ae02');
select t.ok('employer sees code, photo, words, certificate and phone (switches on)',
  (select code ~ '^RSJ-' and photo_path is not null and words is not null and cert_path is not null and phone = '9000000003'
   from public.mx_applicants((select id from public.mx_posts_open(current_setting('t.page')::uuid, null, null) limit 1))));
select t.ok('employer may read the candidate photo', public.mx_file_ok(current_setting('t.page') || '/' || current_setting('t.me') || '/photo.jpg', false));
select t.ok('employer may not write into the candidate folder', not public.mx_file_ok(current_setting('t.page') || '/' || current_setting('t.me') || '/x.jpg', true));
select t.ok('people list shows photo and code, no phone column', (select count(*) from public.mx_people(current_setting('t.page')::uuid, 'RSJ', null)) = 1
  and not exists (select 1 from information_schema.parameters p join information_schema.routines r on r.specific_name = p.specific_name where r.routine_name = 'mx_people' and p.parameter_name in ('phone', 'cert_path')));

-- switches off: phone after the candidate shares, certificate after shortlist
select t.as_user('00000000-0000-0000-0000-00000000ae01');
select public.mx_page_settings(current_setting('t.page')::uuid, '{"show_phone": false, "show_cert": false}');
select t.as_user('00000000-0000-0000-0000-00000000ae02');
select t.ok('with switches off the phone and certificate are hidden',
  (select phone is null and cert_path is null and photo_path is not null from public.mx_applicants((select id from public.mx_posts_open(current_setting('t.page')::uuid, null, null) limit 1))));
select public.mx_set_application((select id from public.mx_applicants((select id from public.mx_posts_open(current_setting('t.page')::uuid, null, null) limit 1))), 'shortlisted');
select t.ok('after shortlist the certificate shows, phone still hidden',
  (select phone is null and cert_path is not null from public.mx_applicants((select id from public.mx_posts_open(current_setting('t.page')::uuid, null, null) limit 1))));
select t.ok('the employer cannot share the candidate phone', t.fails($$select public.mx_share_phone((select id from public.mx_applicants((select id from public.mx_posts_open(current_setting('t.page')::uuid, null, null) limit 1))), true)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000000ae03');
select t.ok('candidate sees the employer firm card and phone once shortlisted',
  public.mx_my(current_setting('t.page')::uuid)->'applications'->0->>'by_about' = 'Multi-speciality, 50 beds'
  and public.mx_my(current_setting('t.page')::uuid)->'applications'->0->>'phone' = '9000000002');
select public.mx_share_phone((public.mx_my(current_setting('t.page')::uuid)->'applications'->0->>'id')::uuid, true);
select t.as_user('00000000-0000-0000-0000-00000000ae02');
select t.ok('after the candidate shares, the employer sees the phone',
  (select phone from public.mx_applicants((select id from public.mx_posts_open(current_setting('t.page')::uuid, null, null) limit 1))) = '9000000003');

-- outsiders
select t.as_user('00000000-0000-0000-0000-00000000ae05');
select t.ok('an outsider may not read candidate files', not public.mx_file_ok(current_setting('t.page') || '/' || current_setting('t.me') || '/photo.jpg', false));
select t.ok('an outsider has no card to update', t.fails($$select public.mx_update_card(current_setting('t.page')::uuid, '{"words":"hi"}')$$, 'not_member'));
select t.as_user(null);
select t.ok('visitors cannot call the file check', t.fails($$select public.mx_file_ok('a/b/c', false)$$));
select t.ok('visitors cannot list applicants', t.fails($$select * from public.mx_applicants(gen_random_uuid())$$));
reset role;
select t.ok('mx-files bucket is private', (select not public from storage.buckets where id = 'mx-files'));
