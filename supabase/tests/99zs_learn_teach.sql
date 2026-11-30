-- Learn & Teach (20261130094117_learn_teach). Synthetic people only.
-- e101 music teacher, e102 tutor, e103 learner (parent), e104 second learner, e105 platform owner.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000e101', 'lt-music@test.local'),
  ('00000000-0000-0000-0000-00000000e102', 'lt-tutor@test.local'),
  ('00000000-0000-0000-0000-00000000e103', 'lt-parent@test.local'),
  ('00000000-0000-0000-0000-00000000e104', 'lt-learner2@test.local'),
  ('00000000-0000-0000-0000-00000000e105', 'lt-owner@test.local') on conflict do nothing;
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-00000000e105') on conflict do nothing;

-- no table access for anyone
select t.as_user(null);
select t.ok('lt: visitors cannot read teachers table', t.fails($$select * from public.lt_teachers$$));
select t.ok('lt: visitors cannot read requests table', t.fails($$select * from public.lt_requests$$));
select t.ok('lt: visitors can browse (empty)', jsonb_array_length(public.lt_browse('', '', 60)) = 0);
select t.ok('lt: visitors cannot make a teacher card', t.fails($$select public.lt_save_teacher('Ravi', 'music', null, null, null, null, null, null)$$));
select t.ok('lt: visitors get no wants', t.fails($$select public.lt_wants_list('', '')$$));
select t.as_user('00000000-0000-0000-0000-00000000e103');
select t.ok('lt: signed-in cannot read posts table', t.fails($$select * from public.lt_posts$$));
select t.ok('lt: signed-in cannot insert a post directly', t.fails($$insert into public.lt_posts(teacher_id, kind, title) values (auth.uid(), 'class', 'Hello')$$));

-- teacher card
select t.as_user('00000000-0000-0000-0000-00000000e101');
select t.ok('lt: not a teacher yet → cannot announce', t.fails($$select public.lt_announce('class', 'Keyboard class', null, null, null, null, null, null, null, null, false, null)$$, 'not_teacher'));
select t.ok('lt: phone number in about is refused', t.fails($$select public.lt_save_teacher('Ravi', 'music', array['Keyboard'], 'Karimnagar', array['my_place'], 'call 98480 12345', null, null)$$, 'no_phone'));
select t.ok('lt: bad phone is refused', t.fails($$select public.lt_save_teacher('Ravi', 'music', null, null, null, null, 'call me', null)$$, 'bad_phone'));
select t.ok('lt: someone else''s photo path is refused', t.fails($$select public.lt_save_teacher('Ravi', 'music', null, null, null, null, null, '00000000-0000-0000-0000-00000000e102/11111111-1111-1111-1111-111111111111.jpg')$$, 'bad_media'));
select t.ok('lt: teacher card saved', public.lt_save_teacher('Ravi Sir', 'music', array['Keyboard', 'keyboard ', 'Tabla', 'x'], 'Karimnagar',
  array['my_place', 'online', 'nonsense'], 'Keyboard and tabla for all ages.', '98480 12345', '00000000-0000-0000-0000-00000000e101/11111111-1111-1111-1111-111111111111.jpg'));
select t.ok('lt: subjects de-duplicated and short ones dropped', (public.lt_my()->'teacher'->'subjects') = '["Keyboard", "Tabla"]'::jsonb);
select t.ok('lt: unknown modes dropped', jsonb_array_length(public.lt_my()->'teacher'->'modes') = 2);
select t.ok('lt: nine subjects refused', t.fails($$select public.lt_save_teacher('Ravi Sir', 'music', array['aa','bb','cc','dd','ee','ff','gg','hh','ii'], null, null, null, null, null)$$, 'too_many_subjects'));
-- the card keeps working after a failed save
select t.ok('lt: own card still has phone for self', public.lt_my()->'teacher'->>'phone' = '98480 12345');

-- announcements
select t.ok('lt: unknown video site refused', t.fails($$select public.lt_announce('video', 'My song', null, null, null, null, 'https://evil.example/x', null, null, null, false, null)$$, 'link_not_allowed'));
select t.ok('lt: video needs a link or a clip', t.fails($$select public.lt_announce('video', 'My song', null, null, null, null, null, null, null, null, false, null)$$, 'video_needed'));
select t.ok('lt: fee words refused', t.fails($$select public.lt_announce('class', 'Keyboard class', 'registration fee 500', null, null, null, null, null, null, null, false, null)$$, 'no_fee'));
select t.ok('lt: class announced', public.lt_announce('class', 'Keyboard for beginners', 'Bring a notebook.', 'Keyboard', null, 'Sat & Sun 5 pm',
  null, null, null, 10, false, 30) is not null);
select t.ok('lt: video announced', public.lt_announce('video', 'Tabla lesson 1', null, 'Tabla', null, null, 'https://youtu.be/abcdefghijk', null, null, null, false, null) is not null);
select t.ok('lt: free kind is marked free', public.lt_announce('free', 'Free trial class', null, null, null, 'Sunday 10 am', null, null, null, null, false, null) is not null);

select t.as_user(null);
select t.ok('lt: visitors see 3 announcements', jsonb_array_length(public.lt_browse('', '', 60)) = 3);
select t.ok('lt: browse never shows a phone', position('98480' in public.lt_browse('', '', 60)::text) = 0);
select t.ok('lt: filter by kind', jsonb_array_length(public.lt_browse('school', '', 60)) = 0 and jsonb_array_length(public.lt_browse('music', '', 60)) = 3);
select t.ok('lt: words filter (every word)', jsonb_array_length(public.lt_browse('', 'tabla lesson', 60)) = 1);
select t.ok('lt: teacher subjects are searchable', jsonb_array_length(public.lt_browse('', 'keyboard karimnagar', 60)) = 3);
select t.ok('lt: free class flagged', (select bool_or((x->>'is_free')::boolean) from jsonb_array_elements(public.lt_browse('', 'trial', 60)) x));

-- learner asks
select t.as_user('00000000-0000-0000-0000-00000000e103');
select t.ok('lt: learner asks (phone kept for later)', public.lt_ask((public.lt_browse('', 'beginners', 1)->0->>'id')::uuid, 'Lakshmi', 'For my son, 9 years', '90000 11111', true) is not null);
select t.ok('lt: asking twice while waiting refused', t.fails($$select public.lt_ask((public.lt_browse('', 'beginners', 1)->0->>'id')::uuid, 'Lakshmi', null, null, true)$$, 'already'));
select t.ok('lt: learner sees no teacher phone before accept', (public.lt_my()->'mine'->0->>'phone') is null);
select t.as_user('00000000-0000-0000-0000-00000000e101');
select t.ok('lt: teacher cannot ask own class', t.fails($$select public.lt_ask((public.lt_browse('', 'beginners', 1)->0->>'id')::uuid, 'Ravi', null, null, false)$$, 'own'));
select t.ok('lt: teacher sees the request, no phone yet', (public.lt_my()->'to_me'->0->>'learner_name') = 'Lakshmi' and (public.lt_my()->'to_me'->0->>'phone') is null);
reset role;
select t.ok('lt: setup request id', set_config('lt.req', (select id::text from public.lt_requests limit 1), false) is not null);
select t.as_user('00000000-0000-0000-0000-00000000e104');
select t.ok('lt: another person cannot answer it', t.fails($$select public.lt_answer(current_setting('lt.req')::uuid, true)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000000e103');
select t.ok('lt: the learner cannot accept their own ask', t.fails(format('select public.lt_answer(%L, true)', public.lt_my()->'mine'->0->>'id'), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000000e101');
select t.ok('lt: teacher accepts', public.lt_answer((public.lt_my()->'to_me'->0->>'id')::uuid, true) = 'accepted');
select t.ok('lt: teacher now sees learner phone', public.lt_my()->'to_me'->0->>'phone' = '90000 11111');
select t.ok('lt: answering twice refused', t.fails(format('select public.lt_answer(%L, false)', public.lt_my()->'to_me'->0->>'id'), 'not_found'));
select t.as_user('00000000-0000-0000-0000-00000000e103');
select t.ok('lt: learner now sees teacher phone', public.lt_my()->'mine'->0->>'phone' = '98480 12345');

-- wants and offers
select t.as_user('00000000-0000-0000-0000-00000000e104');
select t.ok('lt: want with a phone number refused', t.fails($$select public.lt_want('Sita', 'Spoken English 9000011111', 'school', null, false, null)$$, 'no_phone'));
select t.ok('lt: want posted', public.lt_want('Sita', 'Spoken English', 'school', 'Rekurthi', false, 'Evenings only') is not null);
select t.as_user('00000000-0000-0000-0000-00000000e102');
select t.ok('lt: not a teacher cannot offer', t.fails(format('select public.lt_offer(%L, null)', public.lt_wants_list('', 'english')->0->>'id'), 'not_teacher'));
select t.ok('lt: tutor card', public.lt_save_teacher('Anitha Madam', 'school', array['English', 'Maths'], 'Karimnagar', array['your_home'], null, '91234 56789', null));
select t.ok('lt: tutor sees the want', jsonb_array_length(public.lt_wants_list('school', 'english')) = 1);
select t.ok('lt: tutor offers', public.lt_offer((public.lt_wants_list('', 'english')->0->>'id')::uuid, 'I teach spoken English at home.') is not null);
select t.ok('lt: offering twice refused', t.fails(format('select public.lt_offer(%L, null)', public.lt_wants_list('', 'english')->0->>'id'), 'already'));
select t.ok('lt: want shows as offered', (public.lt_wants_list('', 'english')->0->>'offered')::boolean);
select t.ok('lt: tutor cannot accept own offer', t.fails(format('select public.lt_answer(%L, true)', public.lt_my()->'to_me'->0->>'id'), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000000e104');
select t.ok('lt: learner sees the offer from the tutor', public.lt_my()->'mine'->0->>'teacher_name' = 'Anitha Madam');
select t.ok('lt: learner accepts and adds a phone', public.lt_answer((public.lt_my()->'mine'->0->>'id')::uuid, true, '93333 44444') = 'accepted');
select t.ok('lt: learner sees tutor phone', public.lt_my()->'mine'->0->>'phone' = '91234 56789');
select t.as_user('00000000-0000-0000-0000-00000000e102');
select t.ok('lt: tutor sees learner phone', public.lt_my()->'to_me'->0->>'phone' = '93333 44444');
select t.ok('lt: tutor never sees the music learner', jsonb_array_length(public.lt_my()->'to_me') = 1);

-- cancel, remove
select t.as_user('00000000-0000-0000-0000-00000000e104');
select t.ok('lt: second learner asks the video', public.lt_ask((public.lt_browse('', 'tabla lesson', 1)->0->>'id')::uuid, 'Sita', null, null, false) is not null);
select t.ok('lt: and withdraws it', public.lt_cancel((select (x->>'id')::uuid from jsonb_array_elements(public.lt_my()->'mine') x where x->>'status' = 'waiting')));
select t.ok('lt: removes own want', public.lt_remove_want((public.lt_my()->'wants'->0->>'id')::uuid));
select t.ok('lt: cannot remove a teacher''s post', t.fails(format('select public.lt_remove_post(%L)', public.lt_browse('', 'trial', 1)->0->>'id'), 'not_found'));

-- reports hide at three
select t.as_user('00000000-0000-0000-0000-00000000e103');
select t.ok('lt: report 1', public.lt_report((public.lt_browse('', 'trial', 1)->0->>'id')::uuid, 'spam') = 1);
select t.ok('lt: same person twice counts once', public.lt_report((public.lt_browse('', 'trial', 1)->0->>'id')::uuid, 'spam') = 1);
select t.as_user('00000000-0000-0000-0000-00000000e104');
select t.ok('lt: report 2', public.lt_report((public.lt_browse('', 'trial', 1)->0->>'id')::uuid, 'scam') = 2);
select t.as_user('00000000-0000-0000-0000-00000000e102');
select t.ok('lt: report 3', public.lt_report((public.lt_browse('', 'trial', 1)->0->>'id')::uuid, 'other') = 3);
select t.ok('lt: three reports hide it', jsonb_array_length(public.lt_browse('', 'trial', 60)) = 0);
reset role;
select t.ok('lt: setup post id', set_config('lt.trial', (select id::text from public.lt_posts where title = 'Free trial class'), false) is not null);
select t.as_user('00000000-0000-0000-0000-00000000e102');
select t.ok('lt: a non-owner cannot show it again', t.fails($$select public.lt_hide(current_setting('lt.trial')::uuid, false)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000000e105');
select t.ok('lt: platform owner can show it again', public.lt_hide(current_setting('lt.trial')::uuid, false) = false);
select t.as_user('00000000-0000-0000-0000-00000000e101');
select t.ok('lt: teacher removes own post', public.lt_remove_post((public.lt_browse('', 'trial', 1)->0->>'id')::uuid) is null);

-- storage paths
select t.ok('lt: media path owner parsed', public.lt_media_owner('00000000-0000-0000-0000-00000000e101/11111111-1111-1111-1111-111111111111.mp4') = '00000000-0000-0000-0000-00000000e101');
select t.ok('lt: other file types refused', public.lt_media_owner('00000000-0000-0000-0000-00000000e101/11111111-1111-1111-1111-111111111111.html') is null);
reset role;
