-- Sanatana AI temple stories and photo rights (20261203124234). Synthetic numbers only.
-- 919000070001 Pujari-owner (added the temple), 919000070002 devotee.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000070001', 'Owner', 'uploader', 'te', now()), ('919000070002', 'Devotee', 'watcher', 'te', now());
insert into public.temple_temples(name, town, added_by) values ('Test Space Temple', 'Karimnagar', '919000070001');
create temp table tsm(k text primary key, val text);
grant all on tsm to anon, authenticated, service_role;
insert into tsm select 'tid', id::text from public.temple_temples where name = 'Test Space Temple';
set role service_role;
insert into tsm values ('c1', public.temple_web_link_svc('919000070001')), ('c2', public.temple_web_link_svc('919000070002'));
select t.as_user(null);
insert into tsm select 'k1', public.temple_web_claim((select val from tsm where k = 'c1'))->>'token';
insert into tsm select 'k2', public.temple_web_claim((select val from tsm where k = 'c2'))->>'token';

select t.ok('ss: story table closed to visitors', t.fails($$select * from public.temple_space_story$$));
select t.ok('sm: the old function is closed to visitors', t.fails($$select public.temple_space_do_v1(repeat('a', 64), 'me')$$));
select t.ok('sm: not signed in', t.fails($$select public.temple_space_do(repeat('a', 64), 'me')$$, 'not_signed_in'));
select t.ok('sm: old operations still work (me)', (public.temple_space_do((select val from tsm where k = 'k2'), 'me')) ? 'admin');

select t.ok('sm: a devotee cannot add temple stories',
  t.fails(format('select public.temple_space_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tsm where k = 'k2'), 'story_add', (select val from tsm where k = 'tid')::uuid, '{"kind":"legend","body":"A long local legend of the temple"}'), 'not_pujari'));
select t.ok('sm: history needs a source, a legend does not',
  t.fails(format('select public.temple_space_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tsm where k = 'k1'), 'story_add', (select val from tsm where k = 'tid')::uuid, '{"kind":"history","body":"Built by the Chalukyas in an early century"}'))
  and (public.temple_space_do((select val from tsm where k = 'k1'), 'story_add', (select val from tsm where k = 'tid')::uuid, '{"kind":"history","body":"Built by the Chalukyas in an early century","source":"State archaeology survey"}'::jsonb)) ? 'id'
  and (public.temple_space_do((select val from tsm where k = 'k1'), 'story_add', (select val from tsm where k = 'tid')::uuid, '{"kind":"legend","body":"People say the lamp has burned for ages"}'::jsonb)) ? 'id');
select t.ok('sm: the public view shows history and legend apart',
  jsonb_array_length(public.temple_space_public((select val from tsm where k = 'tid')::uuid)->'stories') = 2
  and (select count(*) from jsonb_array_elements(public.temple_space_public((select val from tsm where k = 'tid')::uuid)->'stories') x where x->>'kind' = 'history' and x->>'source' is not null) = 1);
select t.ok('sm: a Pujari photo needs a rights statement',
  t.fails(format('select public.temple_space_do(%L, %L, %L::uuid, %L::jsonb)', (select val from tsm where k = 'k1'), 'media_add', (select val from tsm where k = 'tid')::uuid, '{"kind":"photo","image":"data:image/jpeg;base64,AAAA"}'), 'rights_needed'));
select t.ok('sm: a Pujari photo with rights is published at once',
  (public.temple_space_do((select val from tsm where k = 'k1'), 'media_add', (select val from tsm where k = 'tid')::uuid, '{"kind":"photo","rights":"own","image":"data:image/jpeg;base64,AAAA"}'::jsonb)->>'status') = 'approved');
select t.ok('sm: and shows as a temple photo with its rights',
  jsonb_array_length(public.temple_space_public((select val from tsm where k = 'tid')::uuid)->'media') >= 1
  and (public.temple_space_public((select val from tsm where k = 'tid')::uuid)->'media'->0->>'rights') = 'own');
