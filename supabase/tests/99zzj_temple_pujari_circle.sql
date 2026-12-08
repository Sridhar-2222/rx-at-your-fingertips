-- Pujari's devotee circle (20261208031325). Synthetic numbers only.
-- 919000064001 top person of temple P (the Pujari side), 064002 devotee, 064003 second devotee, 064004 not signed in anywhere.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000064001', 'PujariP', 'uploader', 'te', now()), ('919000064002', 'Lakshmi', 'watcher', 'te', now()),
  ('919000064003', 'Ravi', 'watcher', 'te', now());
insert into public.temple_temples(name, town, added_by) values ('Circle Test P', 'Karimnagar', '919000064001'), ('Circle Test Hidden', 'Karimnagar', '919000064001');
update public.temple_temples set hidden = true where name = 'Circle Test Hidden';
insert into public.temple_space_posts(temple_id, kind, title, starts_at, by_phone)
  select id, 'notice', 'Karthika deepam', now() + interval '2 days', '919000064001' from public.temple_temples where name = 'Circle Test P';
create temp table cx(k text primary key, val text);
grant all on cx to anon, authenticated, service_role;
insert into cx select 'P', id::text from public.temple_temples where name = 'Circle Test P';
insert into cx select 'H', id::text from public.temple_temples where name = 'Circle Test Hidden';
set role service_role;
insert into cx select 'c'||right(p,1), public.temple_web_link_svc(p) from unnest(array['919000064001','919000064002','919000064003']) p;
select t.as_user(null);
insert into cx select 'k'||substr(k,2), public.temple_web_claim(val)->>'token' from cx where k like 'c%';
create or replace function pg_temp.c(who text, op text, tmp text default 'P') returns jsonb language sql as $$
  select public.temple_space_circle_do((select val from cx where k = 'k'||who), op, (select val::uuid from cx where k = tmp)) $$;
create or replace function pg_temp.cq(who text, op text, tmp text default 'P') returns text language sql as $$
  select format('select public.temple_space_circle_do(%L, %L, %L::uuid)', (select val from cx where k = 'k'||who), op, (select val from cx where k = tmp)) $$;

select t.ok('circle: table closed to visitors', t.fails($$select * from public.temple_space_circle$$));
select t.ok('circle: visitors see a count of 0 at first', public.temple_space_circle_public((select val::uuid from cx where k = 'P')) = 0);
select t.ok('circle: no sign-in, no join', t.fails(format('select public.temple_space_circle_do(%L, %L, %L::uuid)', repeat('a', 64), 'join', (select val from cx where k = 'P')), 'not_signed_in'));
select t.ok('circle: a devotee joins', (pg_temp.c('2', 'join'))->>'members' = '1');
select t.ok('circle: joining twice keeps one place', (pg_temp.c('2', 'join'))->>'members' = '1');
select t.ok('circle: a second devotee joins', (pg_temp.c('3', 'join'))->>'members' = '2');
select t.ok('circle: visitors see the count', public.temple_space_circle_public((select val::uuid from cx where k = 'P')) = 2);
select t.ok('circle: status says I am in it', (pg_temp.c('2', 'status'))->>'in' = 'true' and (pg_temp.c('2', 'status'))->>'pujari' = 'false');
select t.ok('circle: a hidden temple cannot be joined', t.fails(pg_temp.cq('2', 'join', 'H'), 'no_temple'));
select t.ok('circle: hidden temple shows 0', public.temple_space_circle_public((select val::uuid from cx where k = 'H')) = 0);
select t.ok('circle: my circles list the temple with its next notice',
  (select count(*) from jsonb_array_elements(pg_temp.c('2', 'mine')) e where e->>'name' = 'Circle Test P' and e->'next'->>'title' = 'Karthika deepam' and (e->>'members')::int = 2) = 1);
select t.ok('circle: a devotee cannot read the members', t.fails(pg_temp.cq('2', 'members'), 'not_pujari'));
select t.ok('circle: the Pujari sees count, this week and names',
  (pg_temp.c('1', 'members'))->>'count' = '2' and (pg_temp.c('1', 'members'))->>'week' = '2'
  and (select count(*) from jsonb_array_elements(pg_temp.c('1', 'members')->'names') e where e->>'name' in ('Lakshmi', 'Ravi')) = 2);
select t.ok('circle: the members list never carries a phone number', (pg_temp.c('1', 'members'))::text !~ '9190000640');
select t.ok('circle: status tells the Pujari it is his temple', (pg_temp.c('1', 'status'))->>'pujari' = 'true');
select t.ok('circle: leaving is one tap', (pg_temp.c('3', 'leave'))->>'members' = '1');
select t.ok('circle: an unknown operation is refused', t.fails(pg_temp.cq('2', 'drop'), 'bad_op'));
reset role;
insert into public.temple_temples(name, town, added_by) select 'Circle Many '||g, 'Karimnagar', '919000064001' from generate_series(1, 20) g;
insert into public.temple_space_circle(temple_id, phone_e164) select id, '919000064003' from public.temple_temples where name like 'Circle Many %' limit 20;
select t.as_user(null);
select t.ok('circle: at most 20 circles per devotee', t.fails(pg_temp.cq('3', 'join'), 'too_many'));
reset role;
