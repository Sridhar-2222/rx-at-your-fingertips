-- Sanatana AI nationwide centres (20261203180000). Synthetic numbers only.
-- 919000080001 editor, 919000080002 devotee.
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000080001', 'Editor', 'uploader', 'te', now()), ('919000080002', 'Devotee', 'watcher', 'te', now());
insert into public.temple_space_editors(phone_e164) values ('919000080001');
create temp table tsk(k text primary key, val text);
grant all on tsk to anon, authenticated, service_role;
set role service_role;
insert into tsk values ('c1', public.temple_web_link_svc('919000080001')), ('c2', public.temple_web_link_svc('919000080002'));
select t.as_user(null);
insert into tsk select 'k1', public.temple_web_claim((select val from tsk where k = 'c1'))->>'token';
insert into tsk select 'k2', public.temple_web_claim((select val from tsk where k = 'c2'))->>'token';

select t.ok('sk: tables closed to visitors', t.fails($$select * from public.temple_space_kshetra$$) and t.fails($$select * from public.temple_space_editors$$));
select t.ok('sk: empty list is empty', jsonb_array_length(public.temple_space_kshetras()) = 0);
select t.ok('sk: editor flag', (public.temple_space_kshetra_do((select val from tsk where k = 'k1'), 'me')->>'editor') = 'true'
  and (public.temple_space_kshetra_do((select val from tsk where k = 'k2'), 'me')->>'editor') = 'false');
select t.ok('sk: a devotee cannot save', t.fails(format('select public.temple_space_kshetra_do(%L, %L, %L::jsonb)', (select val from tsk where k = 'k2'), 'save',
  '{"id":"kashi","name":"Kashi","place":"Varanasi","state":"UP","deity":"Shiva","known":"Jyotirlinga"}'), 'not_editor'));
select public.temple_space_kshetra_do((select val from tsk where k = 'k1'), 'save', '{"id":"kashi","name":"Kashi","place":"Varanasi","state":"UP","deity":"Shiva","known":"Jyotirlinga"}'::jsonb);
select t.ok('sk: editor saves, public sees it', jsonb_array_length(public.temple_space_kshetras()) = 1);
select t.ok('sk: links and phones refused', t.fails(format('select public.temple_space_kshetra_do(%L, %L, %L::jsonb)', (select val from tsk where k = 'k1'), 'save',
  '{"id":"x1","name":"Call 9876543210","place":"A1","state":"B1","deity":"C1","known":"D1"}')) );
select public.temple_space_kshetra_do((select val from tsk where k = 'k1'), 'hide', '{"id":"kashi"}'::jsonb);
select t.ok('sk: hide removes it from the public list', jsonb_array_length(public.temple_space_kshetras()) = 0);
select public.temple_space_kshetra_do((select val from tsk where k = 'k1'), 'show', '{"id":"kashi"}'::jsonb);
select t.ok('sk: show brings it back', jsonb_array_length(public.temple_space_kshetras()) = 1);
