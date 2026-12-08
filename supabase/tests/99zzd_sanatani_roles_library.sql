-- AI for Sanatani (20261205120000, issue #593): delegated temple roles and Knowledge Library search. Synthetic data only.
-- 919000061001 top person (added temple A), 061002 appointer, 061003 committee, 061004 plain pujari, 061005 devotee,
-- 061006 central editor, 061007 top person of temple B.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000061001', 'Top', 'uploader', 'te', now()), ('919000061002', 'Appointer', 'watcher', 'te', now()),
  ('919000061003', 'Committee', 'watcher', 'te', now()), ('919000061004', 'Plain', 'watcher', 'te', now()),
  ('919000061005', 'Devotee', 'watcher', 'te', now()), ('919000061006', 'Editor', 'watcher', 'te', now()),
  ('919000061007', 'OtherTop', 'uploader', 'te', now());
insert into public.temple_temples(name, town, added_by) values ('Sanatani Test A', 'Karimnagar', '919000061001'), ('Sanatani Test B', 'Warangal', '919000061007');
insert into public.temple_space_editors(phone_e164) values ('919000061006');
create temp table sx(k text primary key, val text);
grant all on sx to anon, authenticated, service_role;
insert into sx select 'A', id::text from public.temple_temples where name = 'Sanatani Test A';
insert into sx select 'B', id::text from public.temple_temples where name = 'Sanatani Test B';
-- three people ask to serve temple A
insert into public.temple_pujaris(temple_id, phone_e164) select (select val::uuid from sx where k = 'A'), p from unnest(array['919000061002','919000061003','919000061004']) p;
set role service_role;
insert into sx select 'c'||right(p,1), public.temple_web_link_svc(p) from unnest(array['919000061001','919000061002','919000061003','919000061004','919000061005','919000061006','919000061007']) p;
select t.as_user(null);
insert into sx select 'k'||substr(k,2), public.temple_web_claim(val)->>'token' from sx where k like 'c%';
create or replace function pg_temp.r(who text, op text, temple text, args text default '{}') returns jsonb language sql as $$
  select public.temple_web_roles_do((select val from sx where k = 'k'||who), op, (select val::uuid from sx where k = temple), args::jsonb) $$;
create or replace function pg_temp.rq(who text, op text, temple text, args text default '{}') returns text language sql as $$
  select format('select public.temple_web_roles_do(%L, %L, %L::uuid, %L::jsonb)', (select val from sx where k = 'k'||who), op, (select val from sx where k = temple), args) $$;

select t.ok('roles: tables closed to visitors', t.fails($$select * from public.temple_member_roles$$) and t.fails($$select * from public.temple_owner_verified$$));
select t.ok('roles: private function closed to visitors', t.fails($$select public.temple_roles_do('919000061001', 'list', null)$$));
select t.ok('roles: no sign-in, no access', t.fails($$select public.temple_web_roles_do(repeat('a', 64), 'list', null)$$, 'not_signed_in'));
-- the rest runs as the database owner so the checks may read the closed tables; actions still go through the device key
reset role;
select t.ok('roles: a devotee cannot see the admin list', t.fails(pg_temp.rq('5', 'list', 'A'), 'not_pujari'));
select t.ok('roles: top person approves an appointer-to-be', pg_temp.r('1', 'decide', 'A', '{"pujari":"919000061002","ok":true}')->>'result' = 'approved');
select t.ok('roles: only the top person hands out appointment rights', t.fails(pg_temp.rq('2', 'appoint_right', 'A', '{"pujari":"919000061002","ok":true}'), 'not_owner'));
select t.ok('roles: top person delegates appointment authority', pg_temp.r('1', 'appoint_right', 'A', '{"pujari":"919000061002","ok":true}')->>'result' = 'ok');
select t.ok('roles: the appointer appoints a committee member', pg_temp.r('2', 'decide', 'A', '{"pujari":"919000061003","ok":true,"role":"committee"}')->>'result' = 'approved');
select t.ok('roles: committee member is a temple admin (edits page/services)', public.temple_space_admin('919000061003', (select val::uuid from sx where k = 'A')));
select t.ok('roles: committee member cannot appoint', t.fails(pg_temp.rq('3', 'decide', 'A', '{"pujari":"919000061004","ok":true}'), 'not_appointer'));
select t.ok('roles: list shows roles and rights', (select count(*) from jsonb_array_elements(pg_temp.r('1', 'list', 'A')->'people') e where e->>'role' = 'committee') = 1
  and (select bool_or((e->>'can_appoint')::boolean) from jsonb_array_elements(pg_temp.r('1', 'list', 'A')->'people') e));
select t.ok('roles: nobody acts on the top person', t.fails(pg_temp.rq('2', 'decide', 'A', '{"pujari":"919000061001","ok":false}'), 'not_allowed'));
select t.ok('roles: an appointer cannot remove another appointer', (pg_temp.r('1', 'decide', 'A', '{"pujari":"919000061004","ok":true}') is not null)
  and (pg_temp.r('1', 'appoint_right', 'A', '{"pujari":"919000061004","ok":true}') is not null)
  and t.fails(pg_temp.rq('2', 'decide', 'A', '{"pujari":"919000061004","ok":false}'), 'not_allowed'));
select t.ok('roles: top person revokes the appointer', pg_temp.r('1', 'decide', 'A', '{"pujari":"919000061002","ok":false}')->>'result' = 'removed');
select t.ok('roles: revoked person loses admin and appointment rights at once',
  not public.temple_space_admin('919000061002', (select val::uuid from sx where k = 'A'))
  and t.fails(pg_temp.rq('2', 'decide', 'A', '{"pujari":"919000061003","ok":false}'), 'not_pujari')
  and not exists (select 1 from public.temple_member_roles where phone_e164 = '919000061002'));
select t.ok('roles: tenant isolation: temple A admins have no say in temple B', t.fails(pg_temp.rq('3', 'list', 'B'), 'not_pujari')
  and t.fails(pg_temp.rq('1', 'appoint_right', 'B', '{"pujari":"919000061003","ok":true}'), 'not_pujari'));
select t.ok('roles: only a central editor marks the top person verified', t.fails(pg_temp.rq('1', 'verify_top', 'A'), 'not_editor')
  and pg_temp.r('6', 'verify_top', 'A', '{"note":"papers checked"}')->>'result' = 'ok'
  and (pg_temp.r('1', 'list', 'A')->>'top_verified')::boolean);
select t.ok('roles: devotees still need no approval to use the space', not exists (select 1 from public.temple_pujaris where phone_e164 = '919000061005'));

-- Knowledge Library search
reset role;
insert into public.sanatana_lib_works(id, category_id, title, title_te, language) values
  ('00000000-0000-0000-0000-00000005a7a1', 'itihasa', 'Synthetic Gita', 'కృత్రిమ గీత', 'sa');
insert into public.sanatana_lib_sources(id, work_id, kind, publisher, edition_year, url, licence, licence_note) values
  ('00000000-0000-0000-0000-00000005a7b1', '00000000-0000-0000-0000-00000005a7a1', 'translation', 'Test Press', 1905, 'https://example.org/gita', 'public_domain', 'Published 1905, public domain');
insert into public.sanatana_lib_passages(work_id, source_id, ref, seq, original, meaning_en, status, verified_by, verified_at, released_at, content_sha) values
  ('00000000-0000-0000-0000-00000005a7a1', '00000000-0000-0000-0000-00000005a7b1', '2.47', 1, 'karmany evadhikaras te', 'You have a right to your duty alone', 'released', 'Test Scholar', now(), now(), repeat('a', 64)),
  ('00000000-0000-0000-0000-00000005a7a1', '00000000-0000-0000-0000-00000005a7b1', '2.48', 2, 'yogasthah kuru karmani duty', 'Unchecked duty text', 'collected', null, null, null, repeat('b', 64));
select t.as_user(null);
select t.ok('library: visitors can search', has_function_privilege('anon', 'public.sanatana_lib_search(text, int)', 'EXECUTE'));
select t.ok('library: a hit carries its source and licence', (select (h->'source'->>'publisher') = 'Test Press' and (h->'source'->>'licence') = 'public_domain' and h->>'ref' = '2.47' and h->>'verified_by' = 'Test Scholar'
  from jsonb_array_elements(public.sanatana_lib_search('duty')) h limit 1));
select t.ok('library: unreleased passages are never returned', jsonb_array_length(public.sanatana_lib_search('duty')) = 1 and jsonb_array_length(public.sanatana_lib_search('yogasthah')) = 0);
select t.ok('library: empty or one-letter search returns nothing', jsonb_array_length(public.sanatana_lib_search('')) = 0 and jsonb_array_length(public.sanatana_lib_search('a')) = 0);
select t.ok('library: tables stay closed to visitors', t.fails($$select * from public.sanatana_lib_passages$$));
reset role;
