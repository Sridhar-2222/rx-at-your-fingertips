-- SEC-16 Kshetra Packages (20261217170000 + seed 20261217170100): 112 stored travel rows linked to existing places.
reset role;
create temp table sx(k text primary key, val text);
grant all on sx to anon, authenticated, service_role;
set role service_role;
insert into sx select 'n_' || t, n::text from (values
  ('circuits', (select count(*) from public.temple_kb_circuits)), ('travel', (select count(*) from public.temple_kb_travel)),
  ('plans', (select count(*) from public.temple_kb_start_plans)), ('segments', (select count(*) from public.temple_kb_route_segments)),
  ('waters', (select count(*) from public.temple_kb_waters)), ('rituals', (select count(*) from public.temple_kb_rituals)),
  ('services', (select count(*) from public.temple_kb_services)), ('phrases', (select count(*) from public.temple_kb_phrases)),
  ('places', (select count(*) from public.temple_kb_places))) v(t, n);
-- Repeatable import: the same row again updates, never duplicates.
insert into public.temple_kb_waters (water_id, place_id, name, type) values ('WTR_01', 'chotachar-1', 'Surya Kund & Yamuna River', 'Thermal Spring & River')
  on conflict (water_id) do update set name = excluded.name;
insert into sx values ('n_waters2', (select count(*) from public.temple_kb_waters)::text);
-- A hidden place shows nothing.
update public.temple_kb_places set visibility = 'hidden' where id = 'jl-somnath';
select t.as_user(null);
insert into sx values ('hidden', public.temple_kb_pack('place', '{"id":"jl-somnath"}')->>'found');
reset role;
update public.temple_kb_places set visibility = 'public' where id = 'jl-somnath';
select t.as_user(null);

select t.ok('sec16: tables closed to visitors', t.fails($$select * from public.temple_kb_travel$$) and t.fails($$select * from public.temple_kb_circuits$$)
  and t.fails($$select * from public.temple_kb_services$$) and t.fails($$select * from public.temple_kb_phrases$$));
select t.ok('sec16: 112 rows in the right tables', (select val from sx where k = 'n_circuits') = '14' and (select val from sx where k = 'n_travel') = '21'
  and (select val from sx where k = 'n_plans') = '10' and (select val from sx where k = 'n_segments') = '13'
  and (select val from sx where k = 'n_waters') = '21' and (select val from sx where k = 'n_rituals') = '21'
  and (select val from sx where k = 'n_services') = '7' and (select val from sx where k = 'n_phrases') = '5');
select t.ok('sec16: no new temples, the 281 places are untouched', (select val from sx where k = 'n_places') = '281');
select t.ok('sec16: the import can run again without duplicates', (select val from sx where k = 'n_waters2') = '21');
select t.ok('sec16: Kedarnath is one temple with its three circuits', public.temple_kb_pack('place', '{"id":"jl-kedarnath"}')->>'found' = 'true'
  and jsonb_array_length(public.temple_kb_pack('place', '{"id":"jl-kedarnath"}')->'circuits') = 3
  and public.temple_kb_pack('place', '{"id":"jl-kedarnath"}')->'travel'->>'altitude_m' = '3583');
select t.ok('sec16: a circuit our list does not agree with is not shown (Puri is not a Sapta Puri)',
  not exists (select 1 from jsonb_array_elements(public.temple_kb_pack('place', '{"id":"temple-puri-jagannatha"}')->'circuits') c
              where c->>'circuit_id' = 'CIR_SAPTA_PURI_07'));
select t.ok('sec16: temple page gets waters, puja, services and phrases', jsonb_array_length(public.temple_kb_pack('place', '{"id":"chotachar-1"}')->'waters') >= 1
  and jsonb_array_length(public.temple_kb_pack('place', '{"id":"chotachar-1"}')->'rituals') >= 1
  and jsonb_array_length(public.temple_kb_pack('place', '{"id":"chotachar-1"}')->'services') >= 1
  and jsonb_array_length(public.temple_kb_pack('place', '{"id":"chotachar-1"}')->'phrases') = 5);
select t.ok('sec16: Jyotirlinga list gets regional starting plans and road segments', public.temple_kb_pack('group', '{"id":"jyotirlinga"}')->>'found' = 'true'
  and jsonb_array_length(public.temple_kb_pack('group', '{"id":"jyotirlinga"}')->'plans') >= 1
  and jsonb_array_length(public.temple_kb_pack('group', '{"id":"jyotirlinga"}')->'segments') >= 1);
select t.ok('sec16: a temple or list without SEC-16 data says not found', public.temple_kb_pack('place', '{"id":"tk-vemulawada"}')->>'found' = 'false'
  and public.temple_kb_pack('group', '{"id":"karimnagar-region"}')->>'found' = 'false');
select t.ok('sec16: a hidden temple shows nothing', (select val from sx where k = 'hidden') = 'false');
select t.ok('sec16: unknown request refused', t.fails($$select public.temple_kb_pack('drop', '{}')$$, 'bad_op'));
select t.ok('sec16: all 14 circuits listed, 12 linked to our lists', jsonb_array_length(public.temple_kb_pack('circuits')) = 14
  and (select count(*) from jsonb_array_elements(public.temple_kb_pack('circuits')) c where c->>'group_id' is not null) = 12);
reset role;
