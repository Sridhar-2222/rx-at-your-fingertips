-- Match skeleton (20261127050000_match_skeleton). Synthetic people only.
-- ad01 platform owner, ad02 operator, ad03 employer (side a), ad04 worker (side b), ad05 second worker, ad06 outsider.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000ad01', 'owner@test.local'),
  ('00000000-0000-0000-0000-00000000ad02', 'operator@test.local'),
  ('00000000-0000-0000-0000-00000000ad03', 'clinic@test.local'),
  ('00000000-0000-0000-0000-00000000ad04', 'nurse@test.local'),
  ('00000000-0000-0000-0000-00000000ad05', 'helper@test.local'),
  ('00000000-0000-0000-0000-00000000ad06', 'other@test.local') on conflict do nothing;
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-00000000ad01') on conflict do nothing;

-- visitors and strangers
select t.as_user(null);
select t.ok('visitors cannot read pages table', t.fails($$select * from public.mx_pages$$));
select t.ok('visitors cannot create a page', t.fails($$select public.mx_create_page('HJOBS', 'Health Jobs', 'jobs', null, null, null, null)$$));
select t.as_user('00000000-0000-0000-0000-00000000ad06');
select t.ok('signed-in users cannot read members table', t.fails($$select * from public.mx_members$$));
select t.ok('a non-owner cannot create a page', t.fails($$select public.mx_create_page('HJOBS', 'Health Jobs', 'jobs', null, null, null, null)$$, 'not_allowed'));

-- platform owner makes the page and hands it to an operator
select t.as_user('00000000-0000-0000-0000-00000000ad01');
select t.ok('a bad word is refused', t.fails($$select public.mx_create_page('h j', 'Health Jobs', 'jobs', null, null, null, null)$$, 'bad_word'));
select t.ok('a digits-only word is refused', t.fails($$select public.mx_create_page('1234', 'Health Jobs', 'jobs', null, null, null, null)$$, 'bad_word'));
select t.ok('a bot word is refused', t.fails($$select public.mx_create_page('HELP', 'Help page', 'jobs', null, null, null, null)$$, 'word_taken'));
select t.ok('owner creates Health Jobs', public.mx_create_page('hjobs', 'Health Jobs', 'jobs', 'Hospitals & clinics', 'Health workers',
  array['Nurse', 'Lab technician', 'Pharmacist'], 'Karimnagar') is not null);
select t.ok('the same word twice is refused', t.fails($$select public.mx_create_page('HJOBS', 'Again', 'jobs', null, null, null, null)$$, 'word_taken'));
select t.ok('an unknown email cannot be operator', t.fails($$select public.mx_add_staff((public.mx_page('HJOBS')->>'id')::uuid, 'nobody@test.local', 'operator')$$, 'no_such_user'));
select t.ok('owner makes the operator', public.mx_add_staff((public.mx_page('HJOBS')->>'id')::uuid, 'OPERATOR@test.local', 'operator') = 'operator');

-- public card
select t.as_user(null);
select t.ok('visitors see the page card', public.mx_page('hjobs')->>'name' = 'Health Jobs');
select t.ok('the card has no counts of private things beyond totals', not (public.mx_page('HJOBS') ? 'members'));
select t.ok('an unknown word gives nothing', public.mx_page('NOPE') is null);

-- operator settings: employers need approval (default), workers too; worker fee
select t.as_user('00000000-0000-0000-0000-00000000ad06');
select t.ok('an outsider cannot change settings', t.fails($$select public.mx_page_settings((select (public.mx_page('HJOBS')->>'id')::uuid), '{"name":"Mine"}')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000000ad02');
select public.mx_page_settings((public.mx_page('HJOBS')->>'id')::uuid, '{"approve_b": true, "name_te": "ఆరోగ్య ఉద్యోగాలు", "upi_id": "healthjobs@upi"}');
select t.ok('operator sets Telugu name and UPI', public.mx_page('HJOBS')->>'name_te' = 'ఆరోగ్య ఉద్యోగాలు' and public.mx_page('HJOBS')->>'upi_id' = 'healthjobs@upi');
select t.ok('a bad UPI id is refused', t.fails($$select public.mx_page_settings((public.mx_page('HJOBS')->>'id')::uuid, '{"upi_id": "not a upi"}')$$));
select t.ok('operator sees the page in my pages', (select count(*) from public.mx_my_pages() where word = 'HJOBS') = 1);
select t.ok('operator cannot make another operator', t.fails($$select public.mx_add_staff((public.mx_page('HJOBS')->>'id')::uuid, 'other@test.local', 'operator')$$, 'not_allowed'));
select t.ok('operator adds a helper', public.mx_add_staff((public.mx_page('HJOBS')->>'id')::uuid, 'other@test.local', 'helper') = 'helper');

-- joining
select t.as_user(null);
select t.ok('visitors cannot join', t.fails($$select public.mx_join('HJOBS', 'a', 'Clinic', null, null, null, '9000000001')$$));
select t.as_user('00000000-0000-0000-0000-00000000ad03');
select t.ok('clinic joins as employer, waiting', public.mx_join('HJOBS', 'a', 'Sri Clinic', 'Small clinic near bus stand', null, 'Karimnagar', '9000000003')->>'status' = 'waiting');
select t.ok('a waiting employer cannot post', t.fails($$select public.mx_post((public.mx_page('HJOBS')->>'id')::uuid, 'Night nurse', null, 'Nurse', null, null)$$, 'waiting_approval'));
select t.as_user('00000000-0000-0000-0000-00000000ad04');
select t.ok('nurse joins as worker, waiting', public.mx_join('HJOBS', 'b', 'Lakshmi', 'GNM nurse, 3 years ICU', 'Nurse', 'Karimnagar', '9000000004')->>'status' = 'waiting');
select t.ok('a bad phone is refused', t.fails($$select public.mx_join('HJOBS', 'b', 'Lakshmi', null, null, null, 'call me')$$));
select t.as_user('00000000-0000-0000-0000-00000000ad05');
select t.ok('second worker joins', public.mx_join('HJOBS', 'b', 'Ravi', 'Lab technician DMLT', 'Lab technician', 'Jagtial', '9000000005')->>'status' = 'waiting');

-- operator approves
select t.as_user('00000000-0000-0000-0000-00000000ad04');
select t.ok('a worker cannot open the operator screen', t.fails($$select public.mx_admin((public.mx_page('HJOBS')->>'id')::uuid)$$, 'not_allowed'));
select t.ok('a worker cannot approve themself', t.fails($$select public.mx_admin_member((public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'me'->>'id')::uuid, 'approved', null)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000000ad06');
select t.ok('the helper sees 3 waiting', (public.mx_admin((public.mx_page('HJOBS')->>'id')::uuid)->'counts'->>'waiting')::int = 3);
select t.as_user('00000000-0000-0000-0000-00000000ad02');
select public.mx_admin_member((m->>'id')::uuid, 'approved', null)
  from jsonb_array_elements(public.mx_admin((public.mx_page('HJOBS')->>'id')::uuid)->'members') m;
select t.ok('operator approved all three', (public.mx_admin((public.mx_page('HJOBS')->>'id')::uuid)->'counts'->>'waiting')::int = 0
  and (public.mx_admin((public.mx_page('HJOBS')->>'id')::uuid)->'counts'->>'b')::int = 2);
select t.ok('a bad status is refused', t.fails($$select public.mx_admin_member((select (m->>'id')::uuid from jsonb_array_elements(public.mx_admin((public.mx_page('HJOBS')->>'id')::uuid)->'members') m limit 1), 'deleted', null)$$, 'bad_status'));

-- posting
select t.as_user('00000000-0000-0000-0000-00000000ad04');
select t.ok('a worker cannot post a job', t.fails($$select public.mx_post((public.mx_page('HJOBS')->>'id')::uuid, 'I want a job', null, null, null, null)$$, 'not_member'));
select t.as_user('00000000-0000-0000-0000-00000000ad03');
select t.ok('employer posts a nurse job', public.mx_post((public.mx_page('HJOBS')->>'id')::uuid, 'Night duty staff nurse', 'GNM or BSc, ICU preferred', 'Nurse', 'Karimnagar', '₹18,000 a month') is not null);
select t.ok('employer posts a lab job', public.mx_post((public.mx_page('HJOBS')->>'id')::uuid, 'Lab technician (morning)', null, 'Lab technician', 'Karimnagar', null) is not null);
select t.ok('a too-short title is refused', t.fails($$select public.mx_post((public.mx_page('HJOBS')->>'id')::uuid, 'RN', null, null, null, null)$$));

-- feed (visitors may read; no phones)
select t.as_user(null);
select t.ok('visitors see 2 open posts', t.rows($$select * from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, null, null)$$) = 2);
select t.ok('every word must match', t.rows($$select * from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'night nurse', null)$$) = 1
  and t.rows($$select * from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'night lab', null)$$) = 0);
select t.ok('filler words are ignored', t.rows($$select * from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse job kavali', null)$$) = 1);
select t.ok('category filter works', t.rows($$select * from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, null, 'Lab technician')$$) = 1);
select t.ok('the feed has no phone column', not exists (select 1 from information_schema.routines r join information_schema.parameters p on p.specific_name = r.specific_name
  where r.routine_name = 'mx_posts_open' and p.parameter_name = 'phone'));
select t.ok('visitors cannot list workers', t.fails($$select * from public.mx_people((public.mx_page('HJOBS')->>'id')::uuid, null, null)$$));

-- applying
select t.as_user('00000000-0000-0000-0000-00000000ad03');
select t.ok('an employer cannot apply', t.fails($$select public.mx_apply((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1), null)$$, 'not_member'));
select t.ok('employer browses 2 workers, no phones', t.rows($$select * from public.mx_people((public.mx_page('HJOBS')->>'id')::uuid, null, null)$$) = 2);
select t.as_user('00000000-0000-0000-0000-00000000ad06');
select t.ok('a helper may list workers', t.rows($$select * from public.mx_people((public.mx_page('HJOBS')->>'id')::uuid, null, null)$$) = 2);
-- (ad06 is a helper, so staff may list; check a true outsider below)
select t.as_user('00000000-0000-0000-0000-00000000ad04');
select t.ok('worker cannot list other workers', t.rows($$select * from public.mx_people((public.mx_page('HJOBS')->>'id')::uuid, null, null)$$) = 0);
select public.mx_free_today((public.mx_page('HJOBS')->>'id')::uuid, true);
select t.ok('worker marks free today', (public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'me'->>'free_today')::boolean);
select t.ok('worker applies to the nurse job', public.mx_apply((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1), 'Can join Monday') = 'applied');
select public.mx_apply((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1), null);
select t.ok('applying twice keeps one application', jsonb_array_length(public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'applications') = 1);
select t.ok('the feed shows I applied', (select applied from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1) = 'applied');
select t.ok('employer phone hidden before shortlist', (public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'applications'->0->>'phone') is null);
select t.ok('worker cannot see applicants', t.rows($$select * from public.mx_applicants((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1))$$) = 0);
select t.ok('worker cannot shortlist themself', t.fails($$select public.mx_set_application((select (a->>'id')::uuid from jsonb_array_elements(public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'applications') a limit 1), 'hired')$$, 'not_allowed'));

-- employer reviews
select t.as_user('00000000-0000-0000-0000-00000000ad03');
select t.ok('employer sees 1 applicant with phone', (select phone from public.mx_applicants((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1))) = '9000000004');
select t.ok('applicant shows free today', (select free_today from public.mx_applicants((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1))));
select t.ok('my posts show applicant count', (public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'posts'->1->>'applicants')::int = 1
  or (public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'posts'->0->>'applicants')::int = 1);
select t.ok('employer cannot withdraw for the worker', t.fails($$select public.mx_set_application((select id from public.mx_applicants((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1))), 'withdrawn')$$, 'not_allowed'));
select t.ok('employer shortlists', public.mx_set_application((select id from public.mx_applicants((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1))), 'shortlisted') = 'shortlisted');
select t.as_user('00000000-0000-0000-0000-00000000ad04');
select t.ok('worker now sees the employer phone', public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'applications'->0->>'phone' = '9000000003');
select t.ok('worker withdraws', public.mx_set_application((select (a->>'id')::uuid from jsonb_array_elements(public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'applications') a limit 1), 'withdrawn') = 'withdrawn');
select t.ok('withdrawn hides the phone again', public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'applications'->0->>'phone' is null);
select t.ok('worker can apply again after withdrawing', public.mx_apply((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1), null) = 'applied');
select t.ok('the application is live again', public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'applications'->0->>'status' = 'applied');

-- fees: operator turns on a worker fee; unpaid worker cannot apply; operator marks paid
select t.as_user('00000000-0000-0000-0000-00000000ad02');
select public.mx_page_settings((public.mx_page('HJOBS')->>'id')::uuid, '{"fee_side": "b", "fee_note": "₹50 a month"}');
select t.as_user('00000000-0000-0000-0000-00000000ad05');
select t.ok('unpaid worker gets fee_due', t.fails($$select public.mx_apply((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'lab', null) limit 1), null)$$, 'fee_due'));
select t.as_user('00000000-0000-0000-0000-00000000ad02');
select public.mx_admin_member((m->>'id')::uuid, null, (now() + interval '30 days')::date)
  from jsonb_array_elements(public.mx_admin((public.mx_page('HJOBS')->>'id')::uuid)->'members') m where m->>'name' = 'Ravi';
select t.as_user('00000000-0000-0000-0000-00000000ad05');
select t.ok('paid worker applies', public.mx_apply((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'lab', null) limit 1), null) = 'applied');

-- closing and blocking
select t.as_user('00000000-0000-0000-0000-00000000ad04');
select t.ok('a worker cannot close the post', t.fails($$select public.mx_close_post((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1), false)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000000ad03');
select public.mx_close_post((select id from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, 'nurse', null) limit 1), false);
select t.ok('a closed post leaves the feed', t.rows($$select * from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, null, null)$$) = 1);
reset role;
select set_config('t.closed', (select id::text from public.mx_posts where status = 'closed' limit 1), false);
select t.as_user('00000000-0000-0000-0000-00000000ad05');
select t.ok('cannot apply to a closed post', t.fails($$select public.mx_apply(current_setting('t.closed')::uuid, null)$$, 'post_closed'));
select t.as_user('00000000-0000-0000-0000-00000000ad02');
select public.mx_admin_member((m->>'id')::uuid, 'blocked', null)
  from jsonb_array_elements(public.mx_admin((public.mx_page('HJOBS')->>'id')::uuid)->'members') m where m->>'name' = 'Sri Clinic';
select t.ok('blocking an employer closes their posts', t.rows($$select * from public.mx_posts_open((public.mx_page('HJOBS')->>'id')::uuid, null, null)$$) = 0);
select t.as_user('00000000-0000-0000-0000-00000000ad03');
select t.ok('a blocked member cannot rejoin', t.fails($$select public.mx_join('HJOBS', 'a', 'Sri Clinic 2', null, null, null, '9000000003')$$, 'blocked'));
select t.ok('a blocked member cannot reopen a post', t.fails($$select public.mx_post((public.mx_page('HJOBS')->>'id')::uuid, 'Another nurse job', null, null, null, null)$$, 'waiting_approval'));

-- a true outsider
reset role;
insert into auth.users(id, email) values ('00000000-0000-0000-0000-00000000ad07', 'x@test.local') on conflict do nothing;
select t.as_user('00000000-0000-0000-0000-00000000ad07');
select t.ok('outsider cannot list workers', t.rows($$select * from public.mx_people((public.mx_page('HJOBS')->>'id')::uuid, null, null)$$) = 0);
select t.ok('outsider has no pages', t.rows($$select * from public.mx_my_pages()$$) = 0);
select t.ok('outsider my() is empty', public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'me' = 'null'::jsonb or public.mx_my((public.mx_page('HJOBS')->>'id')::uuid)->'me' is null);
select t.ok('outsider cannot set fee', t.fails($$select public.mx_page_settings((public.mx_page('HJOBS')->>'id')::uuid, '{"fee_side": null}')$$, 'not_allowed'));

-- the operator page switch-off
select t.as_user('00000000-0000-0000-0000-00000000ad02');
select public.mx_page_settings((public.mx_page('HJOBS')->>'id')::uuid, '{"active": false}');
select t.as_user(null);
select t.ok('a switched-off page disappears for visitors', public.mx_page('HJOBS') is null);
reset role;
