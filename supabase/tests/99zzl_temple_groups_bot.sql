-- Temple Circles groups in the WhatsApp bot (20261210013608, reserved as 20261209120000). Synthetic numbers only.
-- 919000066001 adds temple H (Pujari side), 066002 devotee in its circle, 066003 registered devotee, 066004 never finished registration.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000066001', 'PujariH', 'uploader', 'te', now()), ('919000066002', 'Lakshmi', 'watcher', 'te', now()),
  ('919000066003', 'Gopal', 'watcher', 'te', now()), ('919000066004', 'Half', 'watcher', 'te', null);
insert into public.temple_temples(name, town, added_by) values ('Bot Groups H', 'Karimnagar', '919000066001');
insert into public.temple_space_circle(temple_id, phone_e164) select id, '919000066002' from public.temple_temples where name = 'Bot Groups H';
create temp table hx(k text primary key, val text);
grant all on hx to anon, authenticated, service_role;

select t.as_user(null);
select t.ok('bot groups: visitors cannot call the bot entry or the core',
  t.fails($$select public.temple_group_wa('919000066002', 'list')$$) and t.fails($$select public.temple_group_core('919000066002', 'list', null, '{}')$$));
set role authenticated;
select t.ok('bot groups: a signed-in app user cannot call the bot entry either', t.fails($$select public.temple_group_wa('919000066002', 'list')$$));
reset role;
set role service_role;
create or replace function pg_temp.w(who text, op text, grp uuid default null, args jsonb default '{}') returns jsonb language sql as $$
  select public.temple_group_wa('9190000660'||who, op, grp, args) $$;
create or replace function pg_temp.wq(who text, op text, grp uuid default null, args jsonb default '{}') returns text language sql as $$
  select format('select public.temple_group_wa(%L, %L, %L::uuid, %L::jsonb)', '9190000660'||who, op, grp, args) $$;

select t.ok('bot groups: a number that never finished Temple registration is refused', t.fails(pg_temp.wq('04', 'list'), 'not_signed_in'));
select t.ok('bot groups: an unknown or odd number is refused', t.fails(pg_temp.wq('99', 'list'), 'not_signed_in')
  and t.fails($$select public.temple_group_wa('abc', 'list')$$, 'not_signed_in'));
select t.ok('bot groups: the circle member sees the temple group', (select e->>'role' from jsonb_array_elements(pg_temp.w('02', 'list')) e where e->>'kind' = 'temple') = 'member');
insert into hx select 'T', (select e->>'id' from jsonb_array_elements(pg_temp.w('01', 'list')) e where e->>'kind' = 'temple');
select t.ok('bot groups: a devotee post from WhatsApp waits for the Pujari', (pg_temp.w('02', 'post', (select val::uuid from hx where k = 'T'), '{"body":"Muggu today"}'))->>'status' = 'pending');
select t.ok('bot groups: the Pujari sees it waiting and approves it from WhatsApp',
  (pg_temp.w('01', 'approve', (select val::uuid from hx where k = 'T'), jsonb_build_object('post',
    (select e->>'id' from jsonb_array_elements(pg_temp.w('01', 'posts', (select val::uuid from hx where k = 'T'))) e where e->>'status' = 'pending'))))->>'ok' = 'true'
  and not exists (select 1 from jsonb_array_elements(pg_temp.w('01', 'posts', (select val::uuid from hx where k = 'T'))) e where e->>'status' = 'pending'));
select t.ok('bot groups: posts never carry phone numbers', (pg_temp.w('01', 'posts', (select val::uuid from hx where k = 'T')))::text !~ '9190000660');
select t.ok('bot groups: phone numbers in a post are refused', t.fails(pg_temp.wq('02', 'post', (select val::uuid from hx where k = 'T'), '{"body":"call 98765 43210"}'), 'no_phone'));
create temp table hy as select pg_temp.w('03', 'create', null, jsonb_build_object('kind','yatra','name','Vemulawada trip','place','Vemulawada',
  'starts_on', (now() at time zone 'Asia/Kolkata')::date, 'ends_on', (now() at time zone 'Asia/Kolkata')::date + 1)) x;
insert into hx select 'Y', x->>'id' from hy;
insert into hx select 'YC', x->>'code' from hy;
select t.ok('bot groups: a yatra made from WhatsApp is found by its code and joining waits',
  (pg_temp.w('02', 'find_code', null, jsonb_build_object('code', (select val from hx where k = 'YC'))))->>'name' = 'Vemulawada trip'
  and (pg_temp.w('02', 'join', (select val::uuid from hx where k = 'Y'), jsonb_build_object('code', (select val from hx where k = 'YC'))))->>'role' = 'pending');
select t.ok('bot groups: the organiser accepts by the member code, and a shared location shows by name',
  (pg_temp.w('03', 'accept', (select val::uuid from hx where k = 'Y'), jsonb_build_object('mid',
    (select e->>'mid' from jsonb_array_elements(pg_temp.w('03', 'members', (select val::uuid from hx where k = 'Y'))->'list') e where e->>'name' = 'Lakshmi'))))->>'ok' = 'true'
  and (pg_temp.w('02', 'locate', (select val::uuid from hx where k = 'Y'), '{"lat":18.4651,"lng":78.8697}'))->>'ok' = 'true'
  and exists (select 1 from jsonb_array_elements(pg_temp.w('03', 'locations', (select val::uuid from hx where k = 'Y'))) e where e->>'name' = 'Lakshmi'));
reset role;
select t.ok('bot groups: the page entry still works through the device key', (select count(*) from jsonb_array_elements(public.temple_group_do(
  (select public.temple_web_claim(public.temple_web_link_svc('919000066002'))->>'token'), 'list'))) >= 1);
