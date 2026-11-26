-- WhatsApp scam guard (20261126183000_wa_guard). Synthetic numbers only.
reset role;
grant usage on schema t to service_role;
grant execute on all functions in schema t to service_role;
insert into auth.users(id) values ('00000000-0000-0000-0000-00000000ac01') on conflict do nothing;
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-00000000ac01') on conflict do nothing;
insert into auth.users(id) values ('00000000-0000-0000-0000-00000000ac02') on conflict do nothing;
insert into public.wa_links(user_id, wa_number) values ('00000000-0000-0000-0000-00000000ac02', '919000000702');
insert into public.wa_reply_allow(wa_number, name) values ('919000000703', 'Test driver');
-- an old contact (first message 30 days ago)
insert into public.wa_contacts(wa_number, created_at) values ('919000000704', now() - interval '30 days');

set role service_role;
select t.ok('a new number sending plain words is ok', public.wa_guard_check('919000000701', '{}') = 'ok');
select t.ok('unknown signal words are ignored', public.wa_guard_check('919000000701', array['hello']) = 'ok');
select t.ok('a new number sending a link is flagged', public.wa_guard_check('919000000701', array['link']) = 'flagged');
select t.ok('flagged numbers are held', public.wa_guard_held('919000000701'));
select t.ok('more signals add reasons, one row', public.wa_guard_check('919000000701', array['otp', 'link']) = 'flagged');
reset role;
select t.ok('reasons are merged without repeats', (select reasons from public.wa_guard where wa_number = '919000000701') = array['link', 'otp']);
select t.ok('hits are counted', (select hits from public.wa_guard where wa_number = '919000000701') = 2);
set role service_role;
select t.ok('an app-linked number is never flagged', public.wa_guard_check('919000000702', array['link', 'money']) = 'ok');
select t.ok('a reply-list number is never flagged', public.wa_guard_check('919000000703', array['bank']) = 'ok');
select t.ok('an old contact sending a link is ok', public.wa_guard_check('919000000704', array['link']) = 'ok');
select t.ok('a number with nothing is not held', not public.wa_guard_held('919000000799'));
select t.ok('a bad number is refused', t.fails($$select public.wa_guard_check('12ab', '{}')$$, 'bad_number'));
reset role;
-- flood: an old contact sending 31 messages in 10 minutes
insert into public.wa_events(wa_message_id, from_number, kind) select 'guardtest' || g, '919000000704', 'text' from generate_series(1, 31) g;
set role service_role;
select t.ok('too many messages in 10 minutes is flagged', public.wa_guard_check('919000000704', '{}') = 'flagged');
reset role;
select t.ok('flood is the reason', (select reasons from public.wa_guard where wa_number = '919000000704') = array['flood']);
select t.ok('no message text column exists', not exists (select 1 from information_schema.columns where table_name = 'wa_guard' and column_name in ('text', 'body', 'message')));

-- clients
select t.as_user(null);
select t.ok('visitors cannot read the list', t.fails($$select * from public.wa_guard$$));
select t.ok('visitors cannot run the bot check', t.fails($$select public.wa_guard_check('919000000705', array['link'])$$));
select t.as_user('00000000-0000-0000-0000-00000000ac02');
select t.ok('signed-in users cannot read the list', t.fails($$select * from public.wa_guard$$));
select t.ok('signed-in users cannot run the bot check', t.fails($$select public.wa_guard_held('919000000701')$$));
select t.ok('signed-in non-owners cannot see the owner list', t.fails($$select public.wa_admin_guard()$$, 'not_allowed'));
select t.ok('signed-in non-owners cannot clear a number', t.fails($$select public.wa_admin_guard_set('919000000701', 'cleared', null)$$, 'not_allowed'));

-- owner
select t.as_user('00000000-0000-0000-0000-00000000ac01');
select t.ok('owner sees flagged numbers', jsonb_array_length(public.wa_admin_guard()) = 2);
select t.ok('owner sees flagged first', public.wa_admin_guard()->0->>'status' = 'flagged');
select t.ok('owner clears a number', public.wa_admin_guard_set('919000000701', 'cleared', 'my cousin') = '919000000701');
select t.ok('owner blocks a 10-digit number (91 added)', public.wa_admin_guard_set('9000000706', 'blocked', null) = '919000000706');
select t.ok('owner cannot set an unknown status', t.fails($$select public.wa_admin_guard_set('919000000701', 'deleted', null)$$, 'bad_status'));
select t.ok('owner cannot set a bad phone', t.fails($$select public.wa_admin_guard_set('12', 'blocked', null)$$, 'bad_phone'));
reset role;
set role service_role;
select t.ok('a cleared number is no longer held', not public.wa_guard_held('919000000701'));
select t.ok('a cleared number stays cleared on new signals', public.wa_guard_check('919000000701', array['link']) = 'cleared');
select t.ok('an owner-blocked number is held', public.wa_guard_held('919000000706'));
select t.ok('a blocked number stays blocked', public.wa_guard_check('919000000706', array['otp']) = 'blocked');
reset role;
select t.ok('owner note kept', (select note from public.wa_guard where wa_number = '919000000701') = 'my cousin');
select t.ok('owner-added row is marked owner', (select source from public.wa_guard where wa_number = '919000000706') = 'owner');
