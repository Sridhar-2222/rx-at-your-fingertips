-- Ananda Vedika rooms (20261203200000). Synthetic numbers only: 919000090001 host, 919000090002 guest, 919000090003 stranger.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000090001', 'Host', 'watcher', 'te', now()), ('919000090002', 'Guest', 'watcher', 'te', now()), ('919000090003', 'Stranger', 'watcher', 'te', now());
create temp table anr(k text primary key, val text);
grant all on anr to anon, authenticated, service_role;
set role service_role;
insert into anr values ('c1', public.temple_web_link_svc('919000090001')), ('c2', public.temple_web_link_svc('919000090002')), ('c3', public.temple_web_link_svc('919000090003'));
select t.as_user(null);
insert into anr select 'k1', public.temple_web_claim((select val from anr where k = 'c1'))->>'token';
insert into anr select 'k2', public.temple_web_claim((select val from anr where k = 'c2'))->>'token';
insert into anr select 'k3', public.temple_web_claim((select val from anr where k = 'c3'))->>'token';
set role service_role;
insert into anr select 'room', public.ananda_room_do((select val from anr where k = 'k1'), 'create', '{"game":36,"name":"Amma"}'::jsonb)->>'code';

select t.as_user(null);
select t.ok('ar: visitors cannot read tables or call the function', t.fails($$select * from public.ananda_room$$) and t.fails($$select public.ananda_room_do('x', 'state')$$));
set role service_role;
select t.ok('ar: room code has six safe letters', (select val from anr where k = 'room') ~ '^[A-Z2-9]{6}$');
select t.ok('ar: a stranger cannot read before joining', t.fails(format('select public.ananda_room_do(%L, %L, %L::jsonb)', (select val from anr where k = 'k3'), 'state', jsonb_build_object('code', (select val from anr where k = 'room'))::text), 'not_member'));
select public.ananda_room_do((select val from anr where k = 'k2'), 'join', jsonb_build_object('code', (select val from anr where k = 'room'), 'name', 'Raju'));
select t.ok('ar: guest joins by code and sees two members', jsonb_array_length(public.ananda_room_do((select val from anr where k = 'k2'), 'state', jsonb_build_object('code', (select val from anr where k = 'room')))->'members') = 2);
select public.ananda_room_do((select val from anr where k = 'k2'), 'say', jsonb_build_object('code', (select val from anr where k = 'room'), 'id', '00000000-0000-4000-8000-000000000001', 'text', 'Once there was a bird'));
select public.ananda_room_do((select val from anr where k = 'k2'), 'say', jsonb_build_object('code', (select val from anr where k = 'room'), 'id', '00000000-0000-4000-8000-000000000001', 'text', 'Once there was a bird'));
select t.ok('ar: a retried message is stored once', jsonb_array_length(public.ananda_room_do((select val from anr where k = 'k1'), 'state', jsonb_build_object('code', (select val from anr where k = 'room')))->'moves') = 1);
select t.ok('ar: state never contains phone numbers', public.ananda_room_do((select val from anr where k = 'k1'), 'state', jsonb_build_object('code', (select val from anr where k = 'room')))::text !~ '9190000900');
select t.ok('ar: phone numbers and links refused in text', t.fails(format('select public.ananda_room_do(%L, %L, %L::jsonb)', (select val from anr where k = 'k2'), 'say',
  jsonb_build_object('code', (select val from anr where k = 'room'), 'id', '00000000-0000-4000-8000-000000000002', 'text', 'call 9876543210')::text), 'bad_text'));
select t.ok('ar: bad game number refused', t.fails(format('select public.ananda_room_do(%L, %L, %L::jsonb)', (select val from anr where k = 'k1'), 'create', '{"game":101,"name":"A"}'), 'bad_game'));
select t.ok('ar: wrong code is room_gone', t.fails(format('select public.ananda_room_do(%L, %L, %L::jsonb)', (select val from anr where k = 'k3'), 'join', '{"code":"ZZZZZZ","name":"X"}'), 'room_gone'));
update public.ananda_room set expires_at = now() - interval '1 minute' where code = (select val from anr where k = 'room');
select t.ok('ar: expired rooms are gone', t.fails(format('select public.ananda_room_do(%L, %L, %L::jsonb)', (select val from anr where k = 'k1'), 'state', jsonb_build_object('code', (select val from anr where k = 'room'))::text), 'room_gone'));
select public.ananda_room_do((select val from anr where k = 'k1'), 'create', '{"game":1,"name":"B"}'::jsonb);
select t.ok('ar: creating a room purges expired ones', not exists (select 1 from public.ananda_room where code = (select val from anr where k = 'room')));
