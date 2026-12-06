-- Central help queue (20261206120000): complaints without a temple reach central editors. Synthetic data only.
-- 919000062001 devotee, 062002 central editor, 062003 top person of temple C (a temple admin, not an editor).
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000062001', 'Devotee', 'watcher', 'te', now()), ('919000062002', 'Editor', 'watcher', 'te', now()),
  ('919000062003', 'TopC', 'uploader', 'te', now());
insert into public.temple_temples(name, town, added_by) values ('Central Help Test C', 'Karimnagar', '919000062003');
insert into public.temple_space_editors(phone_e164) values ('919000062002');
create temp table hx(k text primary key, val text);
grant all on hx to anon, authenticated, service_role;
insert into hx select 'C', id::text from public.temple_temples where name = 'Central Help Test C';
set role service_role;
insert into hx select 'c'||right(p,1), public.temple_web_link_svc(p) from unnest(array['919000062001','919000062002','919000062003']) p;
select t.as_user(null);
insert into hx select 'k'||substr(k,2), public.temple_web_claim(val)->>'token' from hx where k like 'c%';
create or replace function pg_temp.h(who text, op text, args text default '{}') returns jsonb language sql as $$
  select public.temple_central_help((select val from hx where k = 'k'||who), op, args::jsonb) $$;
create or replace function pg_temp.hq(who text, op text, args text default '{}') returns text language sql as $$
  select format('select public.temple_central_help(%L, %L, %L::jsonb)', (select val from hx where k = 'k'||who), op, args) $$;
-- the devotee sends one complaint with no temple and one for temple C
select public.temple_space_do((select val from hx where k = 'k1'), 'help_add', null, '{"topic":"other","body":"video not opening"}'::jsonb);
select public.temple_space_do((select val from hx where k = 'k1'), 'help_add', (select val::uuid from hx where k = 'C'), '{"topic":"other","body":"timings are wrong"}'::jsonb);

select t.ok('central help: no sign-in, no access', t.fails($$select public.temple_central_help(repeat('a', 64), 'list')$$, 'not_signed_in'));
select t.ok('central help: a devotee cannot read the queue', t.fails(pg_temp.hq('1', 'list'), 'not_editor'));
select t.ok('central help: a temple admin is not a central editor', t.fails(pg_temp.hq('3', 'list'), 'not_editor'));
select t.ok('central help: editor sees the complaint that had no temple',
  (select count(*) from jsonb_array_elements(pg_temp.h('2', 'list')) e where e->>'body' = 'video not opening' and e->>'temple' is null) = 1);
select t.ok('central help: by default only no-temple complaints are listed',
  not exists (select 1 from jsonb_array_elements(pg_temp.h('2', 'list')) e where e->>'body' = 'timings are wrong'));
select t.ok('central help: "all" also lists temple complaints with the temple name',
  (select count(*) from jsonb_array_elements(pg_temp.h('2', 'list', '{"all":true}')) e where e->>'temple_name' = 'Central Help Test C') = 1);
-- the rest runs as the database owner so the checks may read the closed table; actions still go through the device key
reset role;
-- the update and the read are separate statements: one statement sees the table as it was when it began
select t.ok('central help: editor closes a complaint',
  pg_temp.h('2', 'set', format('{"id":"%s","status":"done"}', (select e->>'id' from jsonb_array_elements(pg_temp.h('2', 'list')) e where e->>'body' = 'video not opening'))) ->> 'ok' = 'true');
select t.ok('central help: closed complaint is marked done', (select status from public.temple_space_help where body = 'video not opening') = 'done');
select t.ok('central help: unknown id refused', t.fails(pg_temp.hq('2', 'set', '{"id":"00000000-0000-0000-0000-000000000000","status":"done"}'), 'not_found'));
reset role;
