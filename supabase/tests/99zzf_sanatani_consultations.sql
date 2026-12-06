-- Sanatani Consultations (20261206130000). Synthetic data only.
-- 919000063001 consultant A (vastu), 063002 devotee, 063003 consultant B, 063004..063006 reporters, 063007 central editor.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at)
  select p, 'User ' || right(p, 1), 'watcher', 'te', now() from unnest(array['919000063001','919000063002','919000063003','919000063004','919000063005','919000063006','919000063007']) p;
insert into public.temple_space_editors(phone_e164) values ('919000063007');
create temp table cx(k text primary key, val text);
grant all on cx to anon, authenticated, service_role;
set role service_role;
insert into cx select 'c'||right(p,1), public.temple_web_link_svc(p) from unnest(array['919000063001','919000063002','919000063003','919000063004','919000063005','919000063006','919000063007']) p;
select t.as_user(null);
insert into cx select 'k'||substr(k,2), public.temple_web_claim(val)->>'token' from cx where k like 'c%';
create or replace function pg_temp.d(who text, op text, args text default '{}') returns jsonb language sql as $$
  select public.sc_do((select val from cx where k = 'k'||who), op, args::jsonb) $$;
create or replace function pg_temp.dq(who text, op text, args text default '{}') returns text language sql as $$
  select format('select public.sc_do(%L, %L, %L::jsonb)', (select val from cx where k = 'k'||who), op, args) $$;

select t.ok('consult: tables closed to visitors', t.fails($$select * from public.sc_consultants$$) and t.fails($$select * from public.sc_bookings$$)
  and t.fails($$select * from public.sc_ai_log$$));
select t.ok('consult: no sign-in, no actions', t.fails($$select public.sc_do(repeat('a', 64), 'me')$$, 'not_signed_in'));
select t.ok('consult: a devotee has no consultant page yet', pg_temp.d('2', 'me')->'consultant' = 'null'::jsonb);
select t.ok('consult: becoming a consultant needs no approval',
  pg_temp.d('1', 'profile_save', '{"word":"vastu-rao","name":"Rao garu","title":"వాస్తు నిపుణులు","categories":["vastu","muhurta"],"languages":["తెలుగు"],"about":"20 ఏళ్ల అనుభవం","hours":"ఉదయం 9 నుండి 12"}')->>'word' = 'vastu-rao');
select t.ok('consult: Vedas / Sanskrit / Agama are not consultation topics', t.fails(pg_temp.dq('1', 'service_save', '{"category":"other","title":"వేద పాఠాలు","modes":["phone"]}'), 'excluded_topic')
  and t.fails(pg_temp.dq('1', 'service_save', '{"category":"other","title":"Sanskrit lessons","modes":["phone"]}'), 'excluded_topic')
  and t.fails(pg_temp.dq('1', 'service_save', '{"category":"puja","title":"ఆగమ శాస్త్ర సలహా","modes":["phone"]}'), 'excluded_topic')
  and t.fails(pg_temp.dq('1', 'profile_save', '{"word":"vastu-rao","name":"Rao garu","title":"Vedic scholar","categories":["vastu"]}'), 'excluded_topic'));
reset role; -- the topic rule itself is not callable by visitors
select t.ok('consult: "వేదిక" (stage) and Ayurveda words are still allowed', public.sc_topic_ok('భక్తి సంగీత వేదిక') and public.sc_topic_ok('Ayurveda diet'));
select t.as_user(null);
select t.ok('consult: only approved categories', t.fails(pg_temp.dq('1', 'service_save', '{"category":"vedas","title":"Something","modes":["phone"]}'), 'bad_choice'));
select t.ok('consult: no phone numbers or links in profile text', t.fails(pg_temp.dq('3', 'profile_save', '{"word":"b-guru","name":"B","about":"call 98480 12345","categories":["yoga"]}'), 'bad_text')
  and t.fails(pg_temp.dq('3', 'profile_save', '{"word":"b-guru","name":"B","about":"see www.example.com","categories":["yoga"]}'), 'bad_text'));
select t.ok('consult: the share word is unique', t.fails(pg_temp.dq('3', 'profile_save', '{"word":"vastu-rao","name":"B","categories":["yoga"]}'), 'word_taken'));
select t.ok('consult: cannot publish without a service', t.fails(pg_temp.dq('1', 'set_status', '{"status":"published"}'), 'no_services'));
insert into cx select 'svc', pg_temp.d('1', 'service_save', '{"category":"vastu","title":"ఇంటి వాస్తు పరిశీలన","modes":["in_person","phone"],"minutes":60,"fee_paise":150000}')->>'id';
select t.ok('consult: draft page is not public', public.sc_public('vastu-rao') is null);
select t.ok('consult: publish', pg_temp.d('1', 'set_status', '{"status":"published"}')->>'status' = 'published');
select t.ok('consult: public page shows services and charges, never a phone number',
  (public.sc_public('vastu-rao')->'service_list'->0->>'fee_paise')::int = 150000
  and public.sc_public('vastu-rao')::text not like '%919000063001%');
select t.ok('consult: find by category and by words', jsonb_array_length(public.sc_browse('vastu')) >= 1 and jsonb_array_length(public.sc_browse('yoga', 'rao')) = 0
  and jsonb_array_length(public.sc_browse(null, 'వాస్తు')) >= 1);
select t.ok('consult: videos only as YouTube links', t.fails(pg_temp.dq('1', 'post_save', '{"kind":"video","title":"Vastu basics","youtube":"https://example.com/v"}'), 'bad_link'));
insert into cx select 'post_all', pg_temp.d('1', 'post_save', '{"kind":"video","title":"Vastu basics","youtube":"https://www.youtube.com/watch?v=abcdefghijk"}')->>'id';
insert into cx select 'post_circle', pg_temp.d('1', 'post_save', '{"kind":"notice","audience":"circle","title":"For my circle only"}')->>'id';
select t.ok('consult: live session needs a time', t.fails(pg_temp.dq('1', 'post_save', '{"kind":"live","title":"Live talk","youtube":"https://www.youtube.com/watch?v=abcdefghijk"}'), 'bad_time'));
select t.ok('consult: circle-only notice is not on the public page',
  not exists (select 1 from jsonb_array_elements(public.sc_public('vastu-rao')->'posts') e where e->>'title' = 'For my circle only')
  and exists (select 1 from jsonb_array_elements(public.sc_public('vastu-rao')->'posts') e where e->>'title' = 'Vastu basics'));
select t.ok('consult: followers see circle posts', (pg_temp.d('2', 'follow', '{"word":"vastu-rao"}')->>'following')::boolean
  and exists (select 1 from jsonb_array_elements(pg_temp.d('2', 'circle_feed')) e where e->>'title' = 'For my circle only'));
select t.ok('consult: consultant sees follower names, not numbers', (pg_temp.d('1', 'followers')->>'count')::int = 1
  and pg_temp.d('1', 'followers')::text not like '%919000063002%');
select t.ok('consult: a non-consultant cannot post', t.fails(pg_temp.dq('2', 'post_save', '{"kind":"notice","title":"Hello all"}'), 'not_consultant'));
select t.ok('consult: booking only with an offered mode', t.fails(pg_temp.dq('2', 'book', format('{"word":"vastu-rao","service":"%s","mode":"video","wanted_at":"%s"}', (select val from cx where k = 'svc'), now() + interval '2 days')), 'bad_choice'));
insert into cx select 'bk', pg_temp.d('2', 'book', format('{"word":"vastu-rao","service":"%s","mode":"phone","wanted_at":"%s","note":"new house"}', (select val from cx where k = 'svc'), now() + interval '2 days'))->>'id';
select t.ok('consult: before confirming, nobody sees the other number',
  pg_temp.d('1', 'bookings')->0->>'phone' is null and pg_temp.d('2', 'me')->'bookings'->0->>'phone' is null);
select t.ok('consult: another consultant cannot touch this booking', t.fails(pg_temp.dq('3', 'booking_set', format('{"id":"%s","status":"confirmed"}', (select val from cx where k = 'bk'))), 'not_consultant'));
select t.ok('consult: consultant confirms', pg_temp.d('1', 'booking_set', format('{"id":"%s","status":"confirmed","reply":"see you"}', (select val from cx where k = 'bk')))->>'ok' = 'true');
select t.ok('consult: after confirming, both see the number',
  pg_temp.d('1', 'bookings')->0->>'phone' = '919000063002' and pg_temp.d('2', 'me')->'bookings'->0->>'phone' = '919000063001');
select t.ok('consult: no booking yourself', t.fails(pg_temp.dq('1', 'book', format('{"word":"vastu-rao","service":"%s","mode":"phone","wanted_at":"%s"}', (select val from cx where k = 'svc'), now() + interval '2 days')), 'not_allowed'));
select t.ok('consult: AI assistant is off until the consultant turns it on', t.fails(format('select public.sc_ai_context(%L, %L)', (select val from cx where k = 'k2'), 'vastu-rao'), 'ai_off'));
select t.ok('consult: AI notes refuse phone numbers', t.fails(pg_temp.dq('1', 'ai_save', '{"on":true,"notes":"call 9848012345"}'), 'bad_text'));
select pg_temp.d('1', 'ai_save', '{"on":true,"notes":"Home visits only on Sundays."}');
select t.ok('consult: AI context has only the consultant''s public words', public.sc_ai_context((select val from cx where k = 'k2'), 'vastu-rao')->>'notes' = 'Home visits only on Sundays.'
  and public.sc_ai_context((select val from cx where k = 'k2'), 'vastu-rao')::text not like '%9190000630%');
-- the rest runs as the database owner so the checks may read the closed tables; actions still go through the device key
reset role;
select t.ok('consult: AI log keeps who and when, never the question', (select count(*) from public.sc_ai_log where consultant = '919000063001') = 2
  and not exists (select 1 from information_schema.columns where table_name = 'sc_ai_log' and column_name in ('question', 'text', 'body')));
select pg_temp.d(r, 'report', '{"word":"vastu-rao","reason":"wrong info"}') from unnest(array['4','5','6']) r;
select t.ok('consult: three reports pause the page until an editor looks', public.sc_public('vastu-rao') is null);
select t.ok('consult: editor list shows it, a devotee cannot', jsonb_array_length(public.sc_editor((select val from cx where k = 'k7'), 'list')) >= 1
  and t.fails(format('select public.sc_editor(%L, %L)', (select val from cx where k = 'k2'), 'list'), 'not_editor'));
select public.sc_editor((select val from cx where k = 'k7'), 'show', '{"word":"vastu-rao"}');
select t.ok('consult: editor shows it again', public.sc_public('vastu-rao') is not null);
select public.sc_editor((select val from cx where k = 'k7'), 'hide', '{"word":"vastu-rao","reason":"under review"}');
select t.ok('consult: editor can hide it', public.sc_public('vastu-rao') is null and (pg_temp.d('1', 'me')->'consultant'->>'hidden')::boolean);
