-- Patient inquiries/feedback: only the sender and the profile owner read them. Synthetic data only.
-- P1/P2 = patients, DR = doctor profile owner, OT = owner of another profile.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000064a1', 'ci-p1@example.test'),
  ('00000000-0000-0000-0000-0000000064a2', 'ci-p2@example.test'),
  ('00000000-0000-0000-0000-0000000064d1', 'ci-dr@example.test'),
  ('00000000-0000-0000-0000-0000000064e1', 'ci-other@example.test');
insert into public.care_profiles(id, owner_id, kind, name, town, district, published) values
  ('64000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000064d1', 'doctor', 'ZZ CI Doctor', 'Town', 'District', true),
  ('64000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000064d1', 'hospital', 'ZZ CI Draft Hospital', 'Town', 'District', false),
  ('64000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000064e1', 'doctor', 'ZZ CI Other', 'Town', 'District', true);

select t.as_user('00000000-0000-0000-0000-0000000064a1');
select t.ok('patient sends a question to a published profile',
  public.send_care_inquiry('64000000-0000-0000-0000-0000000000a1', '64000000-0000-0000-0000-0000000000d1', 'question', 'timings',
    'Is the doctor available on Sunday?', '+91 98480 00000', null)::text = '64000000-0000-0000-0000-0000000000a1');
select t.ok('retry with the same id does not duplicate',
  public.send_care_inquiry('64000000-0000-0000-0000-0000000000a1', '64000000-0000-0000-0000-0000000000d1', 'question', 'timings',
    'Is the doctor available on Sunday?', null, null)::text = '64000000-0000-0000-0000-0000000000a1'
  and t.rows($q$select 1 from public.care_inquiries$q$) = 1);
select t.ok('feedback needs a 1-5 rating and questions must not carry one',
  t.fails($q$select public.send_care_inquiry(gen_random_uuid(), '64000000-0000-0000-0000-0000000000d1', 'feedback', 'service', 'Good care', null, null)$q$, 'bad_rating')
  and t.fails($q$select public.send_care_inquiry(gen_random_uuid(), '64000000-0000-0000-0000-0000000000d1', 'question', 'other', 'Hello there', null, 4::smallint)$q$, 'bad_rating')
  and t.fails($q$select public.send_care_inquiry(gen_random_uuid(), '64000000-0000-0000-0000-0000000000d1', 'feedback', 'service', 'Good care', null, 9::smallint)$q$, 'bad_rating'));
select t.ok('unpublished profiles cannot receive inquiries',
  t.fails($q$select public.send_care_inquiry(gen_random_uuid(), '64000000-0000-0000-0000-0000000000d2', 'question', 'other', 'Hello there', null, null)$q$, 'not_found'));
select t.ok('contact must look like a phone number',
  t.fails($q$select public.send_care_inquiry(gen_random_uuid(), '64000000-0000-0000-0000-0000000000d1', 'question', 'other', 'Hello there', 'http://x', null)$q$, 'bad_contact'));
select t.ok('patient leaves rated feedback',
  public.send_care_inquiry('64000000-0000-0000-0000-0000000000a2', '64000000-0000-0000-0000-0000000000d1', 'feedback', 'service',
    'Kind staff, short wait.', null, 5::smallint) is not null);
select t.ok('direct writes are denied',
  t.fails($q$insert into public.care_inquiries(id, profile_id, sender_id, kind, topic, message) values (gen_random_uuid(), '64000000-0000-0000-0000-0000000000d1', auth.uid(), 'question', 'other', 'abc')$q$)
  and t.fails($q$update public.care_inquiries set reply = 'x'$q$));
select t.ok('patient cannot reply to their own inquiry',
  t.fails($q$select public.reply_care_inquiry('64000000-0000-0000-0000-0000000000a1', 'self reply')$q$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000064a2');
select t.ok('another patient sees none of them',
  t.rows($q$select 1 from public.care_inquiries$q$) = 0);

select t.as_user('00000000-0000-0000-0000-0000000064e1');
select t.ok('owner of a different profile sees none and cannot reply',
  t.rows($q$select 1 from public.care_inquiries$q$) = 0
  and t.fails($q$select public.reply_care_inquiry('64000000-0000-0000-0000-0000000000a1', 'hi')$q$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000064d1');
select t.ok('profile owner sees both and cannot message their own profile',
  t.rows($q$select 1 from public.care_inquiries$q$) = 2
  and t.fails($q$select public.send_care_inquiry(gen_random_uuid(), '64000000-0000-0000-0000-0000000000d1', 'question', 'other', 'Hello there', null, null)$q$, 'own_profile'));
select public.reply_care_inquiry('64000000-0000-0000-0000-0000000000a1', 'Yes, 10 am to 1 pm.');
select t.ok('owner reply marks the inquiry answered',
  (select status = 'answered' and reply = 'Yes, 10 am to 1 pm.' from public.care_inquiries where id = '64000000-0000-0000-0000-0000000000a1'));

select t.as_user('00000000-0000-0000-0000-0000000064a1');
select t.ok('sender reads the reply and can close it',
  (select reply from public.care_inquiries where id = '64000000-0000-0000-0000-0000000000a1') = 'Yes, 10 am to 1 pm.');
select public.close_care_inquiry('64000000-0000-0000-0000-0000000000a1');
select t.as_user('00000000-0000-0000-0000-0000000064d1');
select t.ok('closed inquiries cannot be replied to again',
  t.fails($q$select public.reply_care_inquiry('64000000-0000-0000-0000-0000000000a1', 'late')$q$, 'closed'));
select t.ok('feedback summary hides profiles with fewer than 3 ratings',
  t.rows($q$select 1 from public.care_feedback_summary(array['64000000-0000-0000-0000-0000000000d1'::uuid])$q$) = 0);
select t.ok('audit logs never hold message or reply text',
  not exists (select 1 from public.audit_logs where entity_type = 'care_inquiry' and (details::text like '%Sunday%' or details::text like '%10 am%')));
select t.as_user(null);
select t.ok('anonymous users cannot read or send',
  t.fails($q$select 1 from public.care_inquiries$q$)
  and t.fails($q$select public.send_care_inquiry(gen_random_uuid(), '64000000-0000-0000-0000-0000000000d1', 'question', 'other', 'Hello there', null, null)$q$));
reset role;
