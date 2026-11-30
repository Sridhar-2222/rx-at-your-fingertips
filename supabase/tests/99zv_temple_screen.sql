-- Temple Doorway screen (20261130150500_temple_screen). Synthetic numbers only.
-- 919000040001 uploader (Ravi), 919000040002 devotee (Lakshmi), 919000040003 never opened Temple.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000040001', 'Ravi', 'uploader', 'en', now()), ('919000040002', 'Lakshmi', 'watcher', 'te', now());
insert into public.temple_bot_users(phone_e164, display_name) values ('919000040004', 'Half');  -- not registered
create temp table tsx(k text primary key, val text);
grant all on tsx to anon, authenticated, service_role;

-- tables stay closed
select t.as_user(null);
select t.ok('ts: visitors cannot read temple tables', t.fails($$select * from public.temple_web_devices$$) and t.fails($$select * from public.temple_outbox$$) and t.fails($$select * from public.temple_bot_users$$));
select t.ok('ts: visitors cannot make screen codes', t.fails($$select public.temple_web_link_svc('919000040001')$$));
select t.ok('ts: visitors cannot take the outbox', t.fails($$select * from public.temple_outbox_due_svc()$$));
select t.ok('ts: helpers are private', t.fails($$select public.temple_phone(repeat('a', 64))$$) and t.fails($$select public.temple_kick()$$));

-- bot makes one-time codes only for registered numbers
reset role;
set role service_role;
select t.ok('ts: no code for a number that never registered', public.temple_web_link_svc('919000040003') is null and public.temple_web_link_svc('919000040004') is null);
insert into tsx values ('c1', public.temple_web_link_svc('919000040001')), ('c2', public.temple_web_link_svc('919000040002')), ('c3', public.temple_web_link_svc('919000040002'));
select t.ok('ts: code is 24 hex, only its hash stored', (select val from tsx where k = 'c1') ~ '^[0-9a-f]{24}$'
  and not exists (select 1 from public.temple_web_codes where code_hash = (select val from tsx where k = 'c1')));

-- the page swaps a code once for a device key
select t.as_user(null);
select t.ok('ts: bad code refused', t.fails($$select public.temple_web_claim('nothex')$$, 'bad_code') and t.fails($$select public.temple_web_claim(repeat('0', 24))$$, 'bad_code'));
insert into tsx select 'k1', public.temple_web_claim((select val from tsx where k = 'c1'))->>'token';
insert into tsx select 'k2', public.temple_web_claim((select val from tsx where k = 'c2'))->>'token';
select t.ok('ts: a code works only once', t.fails(format('select public.temple_web_claim(%L)', (select val from tsx where k = 'c1')), 'bad_code'));
select t.ok('ts: device key is 64 hex', (select val from tsx where k = 'k1') ~ '^[0-9a-f]{64}$');
select t.ok('ts: unknown key is not signed in', t.fails($$select public.temple_web_me(repeat('a', 64))$$, 'not_signed_in'));
select t.ok('ts: me shows name and role', public.temple_web_me((select val from tsx where k = 'k1'))->>'name' = 'Ravi'
  and public.temple_web_me((select val from tsx where k = 'k1'))->>'role' = 'uploader');

-- temples with information
select t.ok('ts: link in temple info refused', t.fails(format('select public.temple_web_save_temple(%L, null, %L, %L, null, %L, null, null, null, null)',
  (select val from tsx where k = 'k1'), 'Sri Rama Temple', 'Karimnagar', 'visit www.x.com'), 'no_links_or_phones'));
select t.ok('ts: half a location refused', t.fails(format('select public.temple_web_save_temple(%L, null, %L, null, null, null, null, null, 18.4, null)',
  (select val from tsx where k = 'k1'), 'Sri Rama Temple'), 'bad_location'));
insert into tsx select 't1', public.temple_web_save_temple((select val from tsx where k = 'k1'), null, 'Sri Rama Temple', 'Karimnagar', 'Sri Rama',
  'Old temple by the lake', 'Darshan 6 AM – 12 PM, 4 PM – 8 PM', 'Sri Rama Navami', 18.43, 79.12)::text;
select t.ok('ts: temple page shows its information', public.temple_web_temple((select val from tsx where k = 't1')::uuid)->>'timings' like 'Darshan 6 AM%'
  and public.temple_web_temple((select val from tsx where k = 't1')::uuid)->>'deity' = 'Sri Rama');
select t.ok('ts: another person cannot edit it', t.fails(format('select public.temple_web_save_temple(%L, %L, %L, null, null, null, null, null, null, null)',
  (select val from tsx where k = 'k2'), (select val from tsx where k = 't1'), 'Changed'), 'not_yours'));

-- sharing events from the screen
select t.ok('ts: non-YouTube link refused', t.fails(format('select public.temple_web_create_event(%L, %L, %L, %L, null, null, true)',
  (select val from tsx where k = 'k1'), 'darshan', 'Morning aarti', 'https://evil.example/watch?v=dQw4w9WgXcQ'), 'bad_link'));
select t.ok('ts: pooja needs a time ahead', t.fails(format('select public.temple_web_create_event(%L, %L, %L, null, null, now() - interval %L, false)',
  (select val from tsx where k = 'k1'), 'family_pooja', 'Vratham', '3 hours'), 'bad_time'));
insert into tsx select 'pub', public.temple_web_create_event((select val from tsx where k = 'k1'), 'darshan', 'Morning aarti',
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ', (select val from tsx where k = 't1')::uuid, null, true);
insert into tsx select 'fam', public.temple_web_create_event((select val from tsx where k = 'k1'), 'family_pooja', 'Satyanarayana Vratham',
  null, null, now() + interval '1 day', true);
select t.ok('ts: codes look like TD-XXXXXX', (select val from tsx where k = 'pub') ~ '^TD-[A-Z2-9]{6}$');
select t.ok('ts: a pooja is never public and waits', public.temple_web_event((select val from tsx where k = 'fam'))->>'is_public' = 'false'
  and public.temple_web_event((select val from tsx where k = 'fam'))->>'status' = 'scheduled');
select t.ok('ts: browse lists the public darshan and the temple, no phone numbers',
  jsonb_array_length(public.temple_web_browse()->'live') = 1 and position('9000040001' in public.temple_web_browse()::text) = 0
  and position('Satyanarayana' in public.temple_web_browse()::text) = 0);
select t.ok('ts: event page has the YouTube id, not the owner number', public.temple_web_event((select val from tsx where k = 'pub'))->>'youtube_id' = 'dQw4w9WgXcQ'
  and position('9000040001' in public.temple_web_event((select val from tsx where k = 'pub'))::text) = 0);

-- devotee: join, praying, blessing (owner told through the outbox)
select t.ok('ts: blessing with a phone number refused', t.fails(format('select public.temple_web_act(%L, %L, %L, %L)',
  (select val from tsx where k = 'k2'), (select val from tsx where k = 'fam'), 'blessing', 'call 98765 43210'), 'bad_note'));
select public.temple_web_act((select val from tsx where k = 'k2'), (select val from tsx where k = 'fam'), 'praying_now');
select public.temple_web_act((select val from tsx where k = 'k2'), (select val from tsx where k = 'fam'), 'praying_now');
select public.temple_web_act((select val from tsx where k = 'k2'), (select val from tsx where k = 'fam'), 'blessing', 'May the family be blessed');
reset role;
select t.ok('ts: acting with the code joins the event', exists (select 1 from public.temple_invites i join public.temple_events e on e.id = i.event_id
  where e.code = (select val from tsx where k = 'fam') and i.phone_e164 = '919000040002'));
select t.ok('ts: praying twice in an hour counts once', (select count(*) from public.temple_participation where watcher_phone_e164 = '919000040002' and action = 'praying_now') = 1);
select t.ok('ts: owner gets one praying and one blessing message, in his language', (select count(*) from public.temple_outbox where to_phone = '919000040001') = 2
  and exists (select 1 from public.temple_outbox where to_phone = '919000040001' and body like '🌸 Blessing from Lakshmi%May the family be blessed'));
select t.as_user(null);
select t.ok('ts: blessings show in the owner''s Temple Store', public.temple_web_me((select val from tsx where k = 'k1'))->'blessings'->0->>'note' = 'May the family be blessed');
select t.ok('ts: joined pooja shows in the devotee''s Temple Store', jsonb_array_length(public.temple_web_me((select val from tsx where k = 'k2'))->'joined') = 1);

-- owner: go live tells joiners; others cannot
select t.ok('ts: only the owner manages', t.fails(format('select public.temple_web_set_event(%L, %L, %L)', (select val from tsx where k = 'k2'), (select val from tsx where k = 'fam'), 'cancelled'), 'not_yours'));
select t.ok('ts: go live needs a link', t.fails(format('select public.temple_web_set_event(%L, %L, %L)', (select val from tsx where k = 'k1'), (select val from tsx where k = 'fam'), 'live'), 'bad_link'));
select public.temple_web_set_event((select val from tsx where k = 'k1'), (select val from tsx where k = 'fam'), 'live', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
reset role;
select t.ok('ts: joiner gets a Telugu live message with the code', exists (select 1 from public.temple_outbox where to_phone = '919000040002' and kind = 'live'
  and code = (select val from tsx where k = 'fam') and body like '%ఇప్పుడు ప్రత్యక్షం%'));
set role service_role;
select t.ok('ts: the bot takes the outbox once', (select count(*) from public.temple_outbox_due_svc()) = 3 and (select count(*) from public.temple_outbox_due_svc()) = 0);

-- profile, report, sign out
select t.as_user(null);
select t.ok('ts: name with a link refused', t.fails(format('select public.temple_web_profile(%L, %L, %L, %L)', (select val from tsx where k = 'k2'), 'see bit.ly/x', 'te', 'watcher'), 'bad_name'));
select t.ok('ts: profile saved', public.temple_web_profile((select val from tsx where k = 'k2'), 'Lakshmi Devi', 'en', 'watcher'));
select t.ok('ts: cannot report a family event', t.fails(format('select public.temple_web_act(%L, %L, %L)', (select val from tsx where k = 'k2'), (select val from tsx where k = 'fam'), 'report'), 'not_found'));
select t.ok('ts: sign out ends the key', public.temple_web_signout((select val from tsx where k = 'k2'))
  and t.fails(format('select public.temple_web_me(%L)', (select val from tsx where k = 'k2')), 'not_signed_in'));
select t.ok('ts: owner cancels', public.temple_web_set_event((select val from tsx where k = 'k1'), (select val from tsx where k = 'pub'), 'cancelled'));
select t.ok('ts: cancelled event code stops working', public.temple_web_event((select val from tsx where k = 'pub')) is null);
reset role;
