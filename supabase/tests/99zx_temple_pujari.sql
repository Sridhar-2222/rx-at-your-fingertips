-- Temple Doorway Pujari (20261201120000_temple_pujari). Synthetic numbers only.
-- 919000060001 Owner (added the temple), 919000060002 Pujari (asks), 919000060003 stranger, 919000060004 devotee.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000060001', 'Owner', 'uploader', 'te', now()), ('919000060002', 'Pujari', 'watcher', 'te', now()),
  ('919000060003', 'Stranger', 'watcher', 'en', now()), ('919000060004', 'Devotee', 'watcher', 'te', now());
insert into public.temple_temples(name, town, added_by) values ('Test Rajarajeshwara', 'Vemulawada', '919000060001');
insert into public.temple_events(owner_phone_e164, title, event_type, status, is_public, code, share_token, expires_at, temple_id)
  select '919000060001', 'Aarti', 'darshan', 'live', true, 'TD-PUJ2RM', repeat('cd', 16), now() + interval '1 day', id from public.temple_temples where name = 'Test Rajarajeshwara';
insert into public.temple_invites(event_id, phone_e164) select id, '919000060004' from public.temple_events where code = 'TD-PUJ2RM';
create temp table tpj(k text primary key, val text);
grant all on tpj to anon, authenticated, service_role;
insert into tpj select 'tid', id::text from public.temple_temples where name = 'Test Rajarajeshwara';
set role service_role;
insert into tpj values ('c2', public.temple_web_link_svc('919000060002')), ('c3', public.temple_web_link_svc('919000060003')), ('c1', public.temple_web_link_svc('919000060001'));
select t.as_user(null);
insert into tpj select 'k2', public.temple_web_claim((select val from tpj where k = 'c2'))->>'token';
insert into tpj select 'k3', public.temple_web_claim((select val from tpj where k = 'c3'))->>'token';
insert into tpj select 'k1', public.temple_web_claim((select val from tpj where k = 'c1'))->>'token';

select t.ok('pj: tables closed to visitors', t.fails($$select * from public.temple_pujaris$$) and t.fails($$select * from public.temple_sevas$$) and t.fails($$select * from public.temple_announcements$$));
select t.ok('pj: the private function is closed to visitors', t.fails($$select public.temple_pj_do('919000060002', 'mine')$$));
select t.ok('pj: not signed in', t.fails($$select public.temple_web_pj(repeat('a', 64))$$, 'not_signed_in'));
select t.ok('pj: a stranger cannot edit', t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tpj where k = 'k3'), 'seva_add', (select val from tpj where k = 'tid'), '{"at":"05:30","name":"Suprabhatam"}'), 'not_pujari'));
select t.ok('pj: a request waits for the owner', (public.temple_web_pj_do((select val from tpj where k = 'k2'), 'request', (select val from tpj where k = 'tid')::uuid))->>'result' = 'pending');
select t.ok('pj: the owner sees the request', jsonb_array_length((public.temple_web_pj((select val from tpj where k = 'k1')))->'pending') = 1);
select t.ok('pj: a waiting person cannot edit yet', t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tpj where k = 'k2'), 'seva_add', (select val from tpj where k = 'tid'), '{"at":"05:30","name":"Suprabhatam"}'), 'not_pujari'));
select t.ok('pj: only the owner approves', t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tpj where k = 'k2'), 'decide', (select val from tpj where k = 'tid'), '{"pujari":"919000060002","ok":true}'), 'not_owner'));
select t.ok('pj: owner approves', (public.temple_web_pj_do((select val from tpj where k = 'k1'), 'decide', (select val from tpj where k = 'tid')::uuid, '{"pujari":"919000060002","ok":true}'))->>'result' = 'approved');
select t.ok('pj: approved Pujari sees the temple', jsonb_array_length((public.temple_web_pj((select val from tpj where k = 'k2')))->'mine') = 1);
select t.ok('pj: seva added', (public.temple_web_pj_do((select val from tpj where k = 'k2'), 'seva_add', (select val from tpj where k = 'tid')::uuid, '{"at":"05:30","name":"Suprabhatam"}')) ? 'id');
select t.ok('pj: a bad time or a link is refused', t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tpj where k = 'k2'), 'seva_add', (select val from tpj where k = 'tid'), '{"at":"25:30","name":"X seva"}'), 'bad_seva')
  and t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tpj where k = 'k2'), 'seva_add', (select val from tpj where k = 'tid'), '{"at":"06:30","name":"visit www.example.com"}'), 'bad_seva'));
select t.ok('pj: home lists the seva and the devotee', (public.temple_web_pj_do((select val from tpj where k = 'k2'), 'home', (select val from tpj where k = 'tid')::uuid))->'sevas'->0->>'at' = '05:30'
  and (public.temple_web_pj_do((select val from tpj where k = 'k2'), 'home', (select val from tpj where k = 'tid')::uuid))->>'devotees' = '1');
select t.ok('pj: details saved, links refused', (public.temple_web_pj_do((select val from tpj where k = 'k2'), 'info', (select val from tpj where k = 'tid')::uuid, '{"deity":"Shiva","about":"Old temple","timings":"5 AM - 9 PM","festivals":"Maha Shivaratri"}'))->>'ok' = 'true'
  and t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tpj where k = 'k2'), 'info', (select val from tpj where k = 'tid'), '{"about":"call 9876543210"}'), 'no_links_or_phones'));
select t.ok('pj: announcement reaches the devotee only', (public.temple_web_pj_do((select val from tpj where k = 'k2'), 'announce', (select val from tpj where k = 'tid')::uuid, '{"body":"Maha Shivaratri pooja at 6 PM"}'))->>'sent' = '1');
reset role;
select t.ok('pj: the message was queued for the devotee', (select count(*) from public.temple_outbox where to_phone = '919000060004' and kind = 'announce') = 1);
set role service_role;
select t.as_user(null);
select t.ok('pj: three a day, then slow down', (public.temple_web_pj_do((select val from tpj where k = 'k2'), 'announce', (select val from tpj where k = 'tid')::uuid, '{"body":"Second notice here"}'))->>'sent' = '1'
  and (public.temple_web_pj_do((select val from tpj where k = 'k2'), 'announce', (select val from tpj where k = 'tid')::uuid, '{"body":"Third notice here"}'))->>'sent' = '1'
  and t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tpj where k = 'k2'), 'announce', (select val from tpj where k = 'tid'), '{"body":"Fourth notice here"}'), 'too_often'));
select t.ok('pj: owner removes a Pujari and the Pujari loses access', (public.temple_web_pj_do((select val from tpj where k = 'k1'), 'decide', (select val from tpj where k = 'tid')::uuid, '{"pujari":"919000060002","ok":false}'))->>'result' = 'removed'
  and t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid)', (select val from tpj where k = 'k2'), 'home', (select val from tpj where k = 'tid')), 'not_pujari'));
select t.ok('pj: a removed person cannot ask again', t.fails(format('select public.temple_web_pj_do(%L, %L, %L::uuid)', (select val from tpj where k = 'k2'), 'request', (select val from tpj where k = 'tid')), 'not_allowed'));
reset role;
delete from public.temple_bot_users where phone_e164 in ('919000060001', '919000060002', '919000060003', '919000060004');
select t.ok('pj: deleting people clears their Pujari rows and the temple', not exists (select 1 from public.temple_pujaris where phone_e164 like '9190000600%')
  and not exists (select 1 from public.temple_sevas where temple_id::text = (select val from tpj where k = 'tid')));
