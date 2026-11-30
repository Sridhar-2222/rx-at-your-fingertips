-- Learn & Teach in WhatsApp (20261130124201_learn_teach_bot). Synthetic numbers and people only.
-- e301 teacher (919000030001), e302 parent (919000030002); 919000030009 has no account.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000e301', 'ltw-teacher@test.local'),
  ('00000000-0000-0000-0000-00000000e302', 'ltw-parent@test.local') on conflict do nothing;
insert into public.wa_links(user_id, wa_number) values
  ('00000000-0000-0000-0000-00000000e301', '919000030001'),
  ('00000000-0000-0000-0000-00000000e302', '919000030002');
grant usage on schema t to service_role;
grant execute on all functions in schema t to service_role;
create temp table ltw(k text primary key, val text);
grant all on ltw to anon, authenticated, service_role;

-- only the bot
select t.as_user(null);
select t.ok('ltw: visitors cannot call the bot functions', t.fails($$select public.lt_wa_browse(false)$$));
select t.as_user('00000000-0000-0000-0000-00000000e302');
select t.ok('ltw: signed-in people cannot call the bot functions', t.fails($$select public.lt_wa_my('919000030002')$$));
select t.ok('ltw: nor read the chat steps', t.fails($$select * from public.lt_wa_state$$));

reset role;
set role service_role;
select t.ok('ltw: no account = no card', public.lt_wa_my('919000030009') is null);
select t.ok('ltw: no account cannot save a card', t.fails($$select public.lt_wa_save_teacher('919000030009', 'X Y', 'music', null, null, false, false)$$, 'no_account'));
select public.lt_wa_state_set('919000030002', '{"step":"ask_name"}'::jsonb);
select t.ok('ltw: chat step kept', public.lt_wa_state_get('919000030002')->>'step' = 'ask_name');
select public.lt_wa_state_set('919000030002', '{}'::jsonb);
select t.ok('ltw: empty step clears', public.lt_wa_state_get('919000030002') is null);

-- teacher in chat
select t.ok('ltw: phone in subjects refused', t.fails($$select public.lt_wa_save_teacher('919000030001', 'Lalitha', 'music', array['call 9876543210'], null, true, true)$$, 'no_phone'));
select t.ok('ltw: card with promise and shared number', public.lt_wa_save_teacher('919000030001', 'Lalitha Madam', 'music', array['Veena', 'Singing'], 'Karimnagar', true, true));
select t.ok('ltw: card shows promise and phone for herself', (public.lt_wa_my('919000030001')->'teacher'->>'kids_ok')::boolean
  and public.lt_wa_my('919000030001')->'teacher'->>'phone' = '+919000030001');
select t.ok('ltw: kids class announced from chat', public.lt_wa_announce('919000030001', 'batch', 'Veena for kids', 'Sat 4 pm', true, 6, 9) is not null);
select t.ok('ltw: bad ages refused', t.fails($$select public.lt_wa_announce('919000030001', 'class', 'Veena class', null, true, 9, 6)$$, 'bad_ages'));
select t.ok('ltw: kids list shows it, no phone', jsonb_array_length(public.lt_wa_browse(true, 'veena')) = 1 and position('9000030001' in public.lt_wa_browse(true)::text) = 0);
insert into ltw values ('post', public.lt_wa_browse(true, 'veena')->0->>'id');

-- parent asks in chat
select t.ok('ltw: parent asks, teacher number returned for the alert', (public.lt_wa_ask('919000030002', (select val::uuid from ltw where k = 'post'), 'Anu', true)->>'teacher_wa') = '919000030001');
select t.ok('ltw: asking twice refused', t.fails($$select public.lt_wa_ask('919000030002', (select val::uuid from ltw where k = 'post'), 'Anu', true)$$, 'already'));
select t.ok('ltw: request is for a child', (public.lt_wa_my('919000030001')->'to_me'->0->>'for_child')::boolean);
select t.ok('ltw: teacher sees no phone before yes', (public.lt_wa_my('919000030001')->'to_me'->0->>'phone') is null);
select t.ok('ltw: parent sees no teacher phone before yes', (public.lt_wa_my('919000030002')->'mine'->0->>'phone') is null);
insert into ltw values ('req', public.lt_wa_my('919000030001')->'to_me'->0->>'id');
select t.ok('ltw: parent cannot accept for the teacher', t.fails($$select public.lt_wa_answer('919000030002', (select val::uuid from ltw where k = 'req'), true)$$, 'not_allowed'));
select t.ok('ltw: teacher says yes; both numbers come back',
  (select x->>'status' = 'accepted' and x->>'learner_wa' = '919000030002' and x->>'learner_phone' = '+919000030002' and x->>'teacher_phone' = '+919000030001'
   from (select public.lt_wa_answer('919000030001', (select val::uuid from ltw where k = 'req'), true) x) s));
select t.ok('ltw: removing a class from chat', public.lt_wa_remove('919000030001', (select val::uuid from ltw where k = 'post')));
select t.ok('ltw: removing again refused', t.fails($$select public.lt_wa_remove('919000030001', (select val::uuid from ltw where k = 'post'))$$, 'not_found'));

-- a teacher who does not share the number
select t.ok('ltw: re-save without sharing clears the phone', public.lt_wa_save_teacher('919000030001', 'Lalitha Madam', 'music', array['Veena'], 'Karimnagar', true, false));
select t.ok('ltw: phone gone', (public.lt_wa_my('919000030001')->'teacher'->>'phone') is null);
reset role;
