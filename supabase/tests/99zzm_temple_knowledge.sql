-- Temple Knowledge DB + మా గుడి – మా దైవం – మా అనుభవాలు (20261212233000 + seed 20261212233100). Synthetic numbers only.
-- 919000077001 devotee A, 077002 devotee B, 077003 devotee C, 077004 central editor.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000077001', 'Lakshmi', 'watcher', 'te', now()), ('919000077002', 'Ramu', 'watcher', 'te', now()),
  ('919000077003', 'Gopi', 'watcher', 'te', now()), ('919000077004', 'KbEditor', 'watcher', 'te', now());
insert into public.temple_space_editors(phone_e164) values ('919000077004') on conflict do nothing;
insert into public.temple_temples(name, town, added_by) values ('KB Test Gudi', 'Karimnagar', '919000077001');
create temp table kx(k text primary key, val text);
grant all on kx to anon, authenticated, service_role;
insert into kx select 'T', id::text from public.temple_temples where name = 'KB Test Gudi';
set role service_role;
insert into kx select 'c'||right(p,1), public.temple_web_link_svc(p) from unnest(array['919000077001','919000077002','919000077003','919000077004']) p;
select t.as_user(null);
insert into kx select 'k'||substr(k,2), public.temple_web_claim(val)->>'token' from kx where k like 'c%';
create or replace function pg_temp.e(who text, op text, args jsonb default '{}') returns jsonb language sql as $$
  select public.temple_exp_do((select val from kx where k = 'k'||who), op, args) $$;
create or replace function pg_temp.eq(who text, op text, args jsonb default '{}') returns text language sql as $$
  select format('select public.temple_exp_do(%L, %L, %L::jsonb)', (select val from kx where k = 'k'||who), op, args) $$;
create or replace function pg_temp.ed(op text, args jsonb default '{}') returns jsonb language sql as $$
  select public.temple_kb_edit((select val from kx where k = 'k4'), op, args) $$;

-- Tables closed; seed loaded once, nothing public.
select t.ok('kb: tables closed to visitors', t.fails($$select * from public.temple_kb_places$$) and t.fails($$select * from public.temple_kb_groups$$)
  and t.fails($$select * from public.temple_experiences$$) and t.fails($$select * from public.temple_kb_members$$));
select t.ok('kb: internal reader is not callable by visitors', t.fails($$select public.temple_kb_query('groups', '{}', true)$$));
select t.ok('kb: seed loaded (places, groups, memberships, topics)', (public.temple_kb_read('counts')->>'places')::int >= 250
  and (public.temple_kb_read('counts')->>'groups')::int >= 40 and (public.temple_kb_read('counts')->>'memberships')::int >= 300
  and (public.temple_kb_read('counts')->>'topics')::int >= 150);
select t.ok('kb: nothing staged is public', (public.temple_kb_read('counts')->>'places_public')::int = 0
  and jsonb_array_length(public.temple_kb_read('groups')) = 0 and jsonb_array_length(public.temple_kb_read('search', '{"q":"vemulawada"}')) = 0);
select t.ok('kb: a hidden place cannot be opened by id', t.fails($$select public.temple_kb_read('place', '{"id":"tk-vemulawada"}')$$, 'not_found'));
select t.ok('kb: a devotee is not an editor', t.fails(format('select public.temple_kb_edit(%L, %L)', (select val from kx where k = 'k1'), 'groups'), 'not_editor'));
select t.ok('kb: no sign-in, no editing', t.fails(format('select public.temple_kb_edit(%L, %L)', repeat('a', 64), 'groups'), 'not_signed_in'));

-- One place, many views: duplicates merged, memberships kept.
select t.ok('kb: Badrinath is one row in three lists', (select count(*) from jsonb_array_elements(pg_temp.ed('search', '{"q":"badrinath"}')) x where x->>'entity_type' = 'temple') = 1
  and (select jsonb_array_length(pg_temp.ed('place', '{"id":"chardham-1"}')->'groups')) = 3);
select t.ok('kb: Kaleshwaram is in Trilinga, Karimnagar region and Godavari groups', (select count(*) from jsonb_array_elements(pg_temp.ed('place', '{"id":"tk-kaleshwaram"}')->'groups')) = 3);
select t.ok('kb: editor sees the Karimnagar group with 8 places in order', jsonb_array_length(pg_temp.ed('group', '{"id":"karimnagar-region"}')->'places') = 8
  and pg_temp.ed('group', '{"id":"karimnagar-region"}')->'places'->0->>'id' = 'tk-vemulawada');
select t.ok('kb: Ahobilam shows its nine shrines', jsonb_array_length(pg_temp.ed('place', '{"id":"divya-6"}')->'shrines') = 9);
select t.ok('kb: festival link (Bonalu at Ujjaini Mahankali)', exists (select 1 from jsonb_array_elements(pg_temp.ed('place', '{"id":"tk-ujjaini-mahankali"}')->'topics') x where x->>'id' = 'festival-bonalu'));
select t.ok('kb: Telugu search works for editors', jsonb_array_length(pg_temp.ed('search', '{"q":"కొండగట్టు"}')) = 1);
reset role;
select t.ok('kb: the same English name in the same state cannot be added twice',
  t.fails($$insert into public.temple_kb_places(id, name_te, name_en, state_en) values ('dup-x', 'ఎక్స్', 'Kondagattu x', 'Telangana'), ('dup-y', 'వై', 'KONDAGATTU X', 'Telangana')$$));
select t.ok('kb: a hidden row cannot be public without verification', t.fails($$update public.temple_kb_places set visibility = 'public' where id = 'tk-basara'$$));
select t.as_user(null);

-- Verify + publish needs a source; then it is public.
select t.ok('kb: verify without a source is refused', t.fails(format('select public.temple_kb_edit(%L, %L, %L::jsonb)', (select val from kx where k = 'k4'), 'verify', '{"what":"place","id":"tk-basara"}'), 'source_needed'));
insert into kx values ('V', pg_temp.ed('verify', '{"what":"place","id":"tk-basara","source":"https://example.gov.in/basara-temple","publish":true}')->>'ok');
select t.ok('kb: editor verifies and publishes Basara', (select val from kx where k = 'V') = 'true');
select t.ok('kb: visitors now find Basara, still not Vemulawada', jsonb_array_length(public.temple_kb_read('search', '{"q":"basara"}')) = 1
  and public.temple_kb_read('place', '{"id":"tk-basara"}')->>'verification' = 'verified' and jsonb_array_length(public.temple_kb_read('search', '{"q":"vemulawada"}')) = 0);
insert into kx values ('G', pg_temp.ed('verify', '{"what":"group","id":"godavari-telangana","source":"Endowments Department list, 2026","publish":true}')->>'ok');
select t.ok('kb: a published group shows only its published places', (select val from kx where k = 'G') = 'true'
  and jsonb_array_length(public.temple_kb_read('group', '{"id":"godavari-telangana"}')->'places') = 1
  and (select (x->>'members')::int from jsonb_array_elements(public.temple_kb_read('groups')) x where x->>'id' = 'godavari-telangana') = 1);
insert into kx values ('H', pg_temp.ed('hide', '{"what":"place","id":"tk-basara"}')->>'ok');
select t.ok('kb: hide again', (select val from kx where k = 'H') = 'true' and jsonb_array_length(public.temple_kb_read('search', '{"q":"basara"}')) = 0);
select t.ok('kb: unknown id is reported', t.fails(format('select public.temple_kb_edit(%L, %L, %L::jsonb)', (select val from kx where k = 'k4'), 'hide', '{"what":"place","id":"no-such"}'), 'not_found'));

-- Readings went into the Sanatana library as collected (never released).
reset role;
select t.ok('readings: library rows loaded, none released', (select count(*) from public.sanatana_lib_passages p join public.sanatana_lib_sources s on s.id = p.source_id
    where s.publisher like 'Typed by Claude from recall (12 Dec 2026)%') >= 40
  and not exists (select 1 from public.sanatana_lib_passages p join public.sanatana_lib_sources s on s.id = p.source_id where s.publisher like 'Typed by Claude%' and p.status <> 'collected'));
select t.ok('readings: Telugu letters stored next to the original', (select p.original_te from public.sanatana_lib_passages p join public.sanatana_lib_works w on w.id = p.work_id
  where w.title = 'Gayatri Mantra' and p.seq = 1) like 'ఓం భూర్భువః%');
select t.ok('readings: catalogue works without text are only works', (select count(*) from public.sanatana_lib_works where title = 'Vishnu Sahasranama') = 1
  and not exists (select 1 from public.sanatana_lib_passages p join public.sanatana_lib_works w on w.id = p.work_id where w.title = 'Vishnu Sahasranama'));
select t.ok('readings: public library search returns none of them yet', jsonb_array_length(public.sanatana_lib_search('lingashtakam')) = 0);
select t.as_user(null);

-- మా గుడి – మా దైవం – మా అనుభవాలు
select t.ok('magudi: no sign-in, no post', t.fails(format('select public.temple_exp_do(%L, %L, %L::jsonb)', repeat('a', 64), 'add', '{"temple_name":"X gudi","body":"chala bagundi ikkada"}'), 'not_signed_in'));
insert into kx values ('E1', (pg_temp.e('1', 'add', jsonb_build_object('temple_name', 'KB Test Gudi', 'deity', 'ఆంజనేయ స్వామి', 'kind', 'visit',
  'body', 'కార్తీక మాసంలో కుటుంబంతో దర్శనం చేసుకున్నాం. ప్రశాంతంగా ఉంది.', 'visited_on', current_date - 3,
  'temple_id', (select val::uuid from kx where k = 'T'))))->>'id');
select t.ok('magudi: a devotee post shows at once in the public feed with the name only', (public.temple_exp_feed()->0->>'by') = 'Lakshmi'
  and public.temple_exp_feed()->0->>'temple_name' = 'KB Test Gudi' and (public.temple_exp_feed()->0) ? 'phone_e164' = false
  and public.temple_exp_feed()::text not like '%919000077001%');
select t.ok('magudi: feed filters by temple and by words', jsonb_array_length(public.temple_exp_feed(jsonb_build_object('temple_id', (select val::uuid from kx where k = 'T')))) = 1
  and jsonb_array_length(public.temple_exp_feed('{"q":"కార్తీక"}')) = 1 and jsonb_array_length(public.temple_exp_feed('{"q":"zzzz"}')) = 0);
select t.ok('magudi: phone numbers are refused', t.fails(pg_temp.eq('2', 'add', '{"temple_name":"Gudi","body":"call me on 98480 22338 for prasadam"}'), 'text_problem'));
select t.ok('magudi: too short is refused', t.fails(pg_temp.eq('2', 'add', '{"temple_name":"Gudi","body":"good"}'), 'body_length'));
select t.ok('magudi: future visit date is refused', t.fails(pg_temp.eq('2', 'add', jsonb_build_object('temple_name', 'Gudi', 'body', 'oka manchi anubhavam ikkada', 'visited_on', current_date + 2)), 'visited_on'));
select t.ok('magudi: only published knowledge places can be linked', t.fails(pg_temp.eq('2', 'add', '{"temple_name":"Vemulawada","body":"rajanna darshanam chesam","place_id":"tk-vemulawada"}'), 'place'));
select t.ok('magudi: my own list', jsonb_array_length(pg_temp.e('1', 'mine')) = 1 and jsonb_array_length(pg_temp.e('2', 'mine')) = 0);
select t.ok('magudi: cannot report own post', t.fails(pg_temp.eq('1', 'report', jsonb_build_object('id', (select val from kx where k = 'E1'))), 'own_post'));
select pg_temp.e('2', 'report', jsonb_build_object('id', (select val from kx where k = 'E1')));
select pg_temp.e('2', 'report', jsonb_build_object('id', (select val from kx where k = 'E1')));
select t.ok('magudi: one person reporting twice counts once', jsonb_array_length(public.temple_exp_feed()) = 1);
select pg_temp.e('3', 'report', jsonb_build_object('id', (select val from kx where k = 'E1')));
select pg_temp.e('4', 'report', jsonb_build_object('id', (select val from kx where k = 'E1')));
select t.ok('magudi: three different reports hide it', jsonb_array_length(public.temple_exp_feed()) = 0 and pg_temp.e('1', 'mine')->0->>'status' = 'hidden');
select t.ok('magudi: a devotee cannot show it again', t.fails(pg_temp.eq('2', 'show', jsonb_build_object('id', (select val from kx where k = 'E1'))), 'not_editor'));
insert into kx values ('S', pg_temp.e('4', 'show', jsonb_build_object('id', (select val from kx where k = 'E1')))->>'ok');
select t.ok('magudi: the editor shows it again', (select val from kx where k = 'S') = 'true' and jsonb_array_length(public.temple_exp_feed()) = 1);
select t.ok('magudi: someone else cannot delete it', t.fails(pg_temp.eq('2', 'delete', jsonb_build_object('id', (select val from kx where k = 'E1'))), 'not_found'));
select pg_temp.e('2', 'add', jsonb_build_object('temple_name', 'Gudi '||g, 'body', 'anubhavam number '||g||' bagundi')) from generate_series(1, 5) g;
select t.ok('magudi: five posts a day', t.fails(pg_temp.eq('2', 'add', '{"temple_name":"Gudi six","body":"anubhavam aaru bagundi"}'), 'too_many_today'));
insert into kx values ('D', pg_temp.e('1', 'delete', jsonb_build_object('id', (select val from kx where k = 'E1')))->>'ok');
select t.ok('magudi: the author deletes their own post', (select val from kx where k = 'D') = 'true'
  and jsonb_array_length(pg_temp.e('1', 'mine')) = 0);
reset role;
