-- Temple Circles groups (20261208120000). Synthetic numbers only.
-- 919000065001 adds temple G (Pujari side), 065002 devotee in G's circle, 065003 another devotee, 065004 central editor.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000065001', 'PujariG', 'uploader', 'te', now()), ('919000065002', 'Sita', 'watcher', 'te', now()),
  ('919000065003', 'Ravi', 'watcher', 'te', now()), ('919000065004', 'Editor', 'watcher', 'te', now());
insert into public.temple_temples(name, town, added_by) values ('Groups Test G', 'Karimnagar', '919000065001');
insert into public.temple_space_editors(phone_e164) values ('919000065004') on conflict do nothing;
insert into public.temple_space_circle(temple_id, phone_e164) select id, '919000065002' from public.temple_temples where name = 'Groups Test G';
create temp table gx(k text primary key, val text);
grant all on gx to anon, authenticated, service_role;
set role service_role;
insert into gx select 'c'||right(p,1), public.temple_web_link_svc(p) from unnest(array['919000065001','919000065002','919000065003','919000065004']) p;
select t.as_user(null);
insert into gx select 'k'||substr(k,2), public.temple_web_claim(val)->>'token' from gx where k like 'c%';
create or replace function pg_temp.g(who text, op text, grp uuid default null, args jsonb default '{}') returns jsonb language sql as $$
  select public.temple_group_do((select val from gx where k = 'k'||who), op, grp, args) $$;
create or replace function pg_temp.gq(who text, op text, grp uuid default null, args jsonb default '{}') returns text language sql as $$
  select format('select public.temple_group_do(%L, %L, %L::uuid, %L::jsonb)', (select val from gx where k = 'k'||who), op, grp, args) $$;
create or replace function pg_temp.gid(who text, kind text) returns uuid language sql as $$
  select (e->>'id')::uuid from jsonb_array_elements(pg_temp.g(who, 'list')) e where e->>'kind' = kind limit 1 $$;

select t.ok('groups: tables closed to visitors', t.fails($$select * from public.temple_groups$$) and t.fails($$select * from public.temple_group_posts$$));
select t.ok('groups: no sign-in, no list', t.fails(format('select public.temple_group_do(%L, %L)', repeat('a', 64), 'list'), 'not_signed_in'));

-- temple group
select t.ok('temple: the circle member sees the temple group as member', (select e->>'role' from jsonb_array_elements(pg_temp.g('2', 'list')) e where e->>'kind' = 'temple') = 'member');
select t.ok('temple: the Pujari side is its admin and sees the Pujari group', (select e->>'role' from jsonb_array_elements(pg_temp.g('1', 'list')) e where e->>'kind' = 'temple') = 'admin'
  and exists (select 1 from jsonb_array_elements(pg_temp.g('1', 'list')) e where e->>'kind' = 'pujari' and e->>'role' = 'member'));
insert into gx values ('T', pg_temp.gid('1', 'temple')::text), ('P', pg_temp.gid('1', 'pujari')::text);
select t.ok('temple: a devotee post waits for the Pujari', (pg_temp.g('2', 'post', (select val::uuid from gx where k = 'T'), '{"body":"Karthika deepam photos"}'))->>'status' = 'pending');
select t.ok('temple: the Pujari post shows at once', (pg_temp.g('1', 'post', (select val::uuid from gx where k = 'T'), '{"body":"Abhishekam 6 am"}'))->>'status' = 'shown');
select t.ok('temple: the devotee sees their own pending post, the Pujari sees it too',
  (select count(*) from jsonb_array_elements(pg_temp.g('2', 'posts', (select val::uuid from gx where k = 'T'))) e) = 2
  and (select count(*) from jsonb_array_elements(pg_temp.g('1', 'posts', (select val::uuid from gx where k = 'T'))) e where e->>'status' = 'pending') = 1);
select t.ok('temple: someone outside the circle cannot read it', t.fails(pg_temp.gq('3', 'posts', (select val::uuid from gx where k = 'T')), 'not_member'));
select t.ok('temple: joining the temple group joins the circle', (pg_temp.g('3', 'join', (select val::uuid from gx where k = 'T')))->>'role' = 'member'
  and (select e->>'role' from jsonb_array_elements(pg_temp.g('3', 'list')) e where e->>'kind' = 'temple') = 'member');
select t.ok('temple: the new member does not see the pending post of someone else',
  (select count(*) from jsonb_array_elements(pg_temp.g('3', 'posts', (select val::uuid from gx where k = 'T'))) e where e->>'status' = 'pending') = 0);
select t.ok('temple: the Pujari approves it', (pg_temp.g('1', 'approve', (select val::uuid from gx where k = 'T'),
  jsonb_build_object('post', (select e->>'id' from jsonb_array_elements(pg_temp.g('1', 'posts', (select val::uuid from gx where k = 'T'))) e where e->>'status' = 'pending'))))->>'ok' = 'true');
select t.ok('temple: a devotee cannot approve or hide', t.fails(pg_temp.gq('2', 'hide', (select val::uuid from gx where k = 'T'), '{"post":"00000000-0000-0000-0000-000000000000"}'), 'not_admin'));

-- pujari group
select t.ok('pujari: a devotee never sees the Pujari group', not exists (select 1 from jsonb_array_elements(pg_temp.g('2', 'list')) e where e->>'kind' = 'pujari'));
select t.ok('pujari: a devotee cannot join or read it', t.fails(pg_temp.gq('2', 'join', (select val::uuid from gx where k = 'P')), 'not_pujari')
  and t.fails(pg_temp.gq('2', 'posts', (select val::uuid from gx where k = 'P')), 'not_member'));
select t.ok('pujari: Pujaris post, the central editor moderates', (pg_temp.g('1', 'post', (select val::uuid from gx where k = 'P'), '{"body":"Karthika masam rules?"}'))->>'status' = 'shown'
  and (select e->>'role' from jsonb_array_elements(pg_temp.g('4', 'list')) e where e->>'kind' = 'pujari') = 'admin');

-- devotee group (open)
insert into gx values ('D', (pg_temp.g('2', 'create', null, '{"kind":"devotee","name":"Hanuman Chalisa group","about":"Every Tuesday"}'))->>'id');
select t.ok('devotee: anyone signed in sees the open group and joins at once',
  exists (select 1 from jsonb_array_elements(pg_temp.g('3', 'list')) e where e->>'id' = (select val from gx where k = 'D') and e->>'role' is null)
  and (pg_temp.g('3', 'join', (select val::uuid from gx where k = 'D')))->>'role' = 'member');
select t.ok('devotee: members post at once', (pg_temp.g('3', 'post', (select val::uuid from gx where k = 'D'), '{"body":"Jai Hanuman"}'))->>'status' = 'shown');
select t.ok('devotee: phone numbers are refused', t.fails(pg_temp.gq('3', 'post', (select val::uuid from gx where k = 'D'), '{"body":"call 98765 43210"}'), 'no_phone'));
select t.ok('devotee: a name with a phone number is refused', t.fails(pg_temp.gq('3', 'create', null, '{"kind":"devotee","name":"Group 9876543210"}'), 'no_phone'));
select pg_temp.g(w, 'join', (select val::uuid from gx where k = 'D')) from unnest(array['1','4']) w;
insert into gx values ('S', (pg_temp.g('2', 'post', (select val::uuid from gx where k = 'D'), '{"body":"spam"}'))->>'id');
select t.ok('devotee: two reports keep a post, the third hides it',
  (pg_temp.g('1', 'report', (select val::uuid from gx where k = 'D'), jsonb_build_object('post', (select val from gx where k = 'S'))))->>'ok' = 'true'
  and (pg_temp.g('3', 'report', (select val::uuid from gx where k = 'D'), jsonb_build_object('post', (select val from gx where k = 'S'))))->>'ok' = 'true'
  and exists (select 1 from jsonb_array_elements(pg_temp.g('3', 'posts', (select val::uuid from gx where k = 'D'))) e where e->>'body' = 'spam')
  and (pg_temp.g('4', 'report', (select val::uuid from gx where k = 'D'), jsonb_build_object('post', (select val from gx where k = 'S'))))->>'ok' = 'true'
  and not exists (select 1 from jsonb_array_elements(pg_temp.g('3', 'posts', (select val::uuid from gx where k = 'D'))) e where e->>'body' = 'spam'));

-- pilgrimage group
create temp table gy as select pg_temp.g('2', 'create', null, jsonb_build_object('kind','yatra','name','Srisailam trip','place','Srisailam',
  'starts_on', (now() at time zone 'Asia/Kolkata')::date, 'ends_on', (now() at time zone 'Asia/Kolkata')::date + 2)) x;
insert into gx select 'Y', x->>'id' from gy;
insert into gx select 'YC', x->>'code' from gy;
select t.ok('yatra: never listed to outsiders', not exists (select 1 from jsonb_array_elements(pg_temp.g('3', 'list')) e where e->>'id' = (select val from gx where k = 'Y')));
select t.ok('yatra: joining needs the right code', t.fails(pg_temp.gq('3', 'join', (select val::uuid from gx where k = 'Y'), '{"code":"00000000"}'), 'bad_code'));
select t.ok('yatra: the code finds the trip and joining waits for the organiser',
  (pg_temp.g('3', 'find_code', null, jsonb_build_object('code', lower((select val from gx where k = 'YC')))))->>'name' = 'Srisailam trip'
  and (pg_temp.g('3', 'join', (select val::uuid from gx where k = 'Y'), jsonb_build_object('code', (select val from gx where k = 'YC'))))->>'role' = 'pending');
select t.ok('yatra: a pending member cannot read posts', t.fails(pg_temp.gq('3', 'posts', (select val::uuid from gx where k = 'Y')), 'not_member'));
select t.ok('yatra: the organiser sees the pending person by name, without a phone number',
  (pg_temp.g('2', 'members', (select val::uuid from gx where k = 'Y')))::text !~ '9190000650'
  and exists (select 1 from jsonb_array_elements(pg_temp.g('2', 'members', (select val::uuid from gx where k = 'Y'))->'list') e where e->>'name' = 'Ravi' and e->>'role' = 'pending'));
select t.ok('yatra: the organiser accepts', (pg_temp.g('2', 'accept', (select val::uuid from gx where k = 'Y'),
  jsonb_build_object('mid', (select e->>'mid' from jsonb_array_elements(pg_temp.g('2', 'members', (select val::uuid from gx where k = 'Y'))->'list') e where e->>'name' = 'Ravi'))))->>'ok' = 'true');
select t.ok('yatra: on a trip day a member shares a rounded location and others see the name',
  (pg_temp.g('3', 'locate', (select val::uuid from gx where k = 'Y'), '{"lat":16.07412345,"lng":78.86811111}'))->>'ok' = 'true'
  and (select e->>'lat' from jsonb_array_elements(pg_temp.g('2', 'locations', (select val::uuid from gx where k = 'Y'))) e where e->>'name' = 'Ravi') = '16.0741');
select t.ok('yatra: stop sharing removes it', (pg_temp.g('3', 'stop_locate', (select val::uuid from gx where k = 'Y')))->>'ok' = 'true'
  and jsonb_array_length(pg_temp.g('2', 'locations', (select val::uuid from gx where k = 'Y'))) = 0);
reset role;
update public.temple_groups set starts_on = current_date - 30, ends_on = current_date - 20 where id = (select val::uuid from gx where k = 'Y');
select t.as_user(null);
select t.ok('yatra: after the trip no location is taken', t.fails(pg_temp.gq('3', 'locate', (select val::uuid from gx where k = 'Y'), '{"lat":16,"lng":78}'), 'not_trip_day'));
select t.ok('yatra: 7 days after the trip it is closed and gone from lists', t.fails(pg_temp.gq('3', 'post', (select val::uuid from gx where k = 'Y'), '{"body":"hello"}'), 'closed')
  and not exists (select 1 from jsonb_array_elements(pg_temp.g('2', 'list')) e where e->>'id' = (select val from gx where k = 'Y')));
select t.ok('groups: an unknown operation is refused', t.fails(pg_temp.gq('2', 'drop', (select val::uuid from gx where k = 'D')), 'bad_op'));
reset role;
