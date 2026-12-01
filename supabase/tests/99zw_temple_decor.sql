-- Temple Doorway "Decorate & share" (20261201031816_temple_decor). Synthetic numbers only.
-- 919000050001 uploader (Ravi), 919000050002 another person (Lakshmi).
reset role;
insert into public.temple_bot_users(phone_e164, display_name, role, language, registered_at) values
  ('919000050001', 'Ravi', 'uploader', 'en', now()), ('919000050002', 'Lakshmi', 'watcher', 'te', now());
insert into public.temple_events(owner_phone_e164, title, event_type, status, is_public, code, share_token, expires_at)
  values ('919000050001', 'Morning aarti', 'darshan', 'live', true, 'TD-DEC2RM', repeat('ab', 16), now() + interval '1 day');
create temp table tdx(k text primary key, val text);
grant all on tdx to anon, authenticated, service_role;
set role service_role;
insert into tdx values ('c1', public.temple_web_link_svc('919000050001')), ('c2', public.temple_web_link_svc('919000050002'));
select t.as_user(null);
insert into tdx select 'k1', public.temple_web_claim((select val from tdx where k = 'c1'))->>'token';
insert into tdx select 'k2', public.temple_web_claim((select val from tdx where k = 'c2'))->>'token';

-- tables and helpers stay closed
select t.ok('td: visitors cannot read decor tables', t.fails($$select * from public.temple_decor$$) and t.fails($$select * from public.temple_decor_photos$$));
select t.ok('td: shape check is private', t.fails($$select public.temple_decor_ok('{}'::jsonb)$$));

-- owner reads and saves
select t.ok('td: owner sees no decor yet, and the share token', (public.temple_web_decor((select val from tdx where k = 'k1'), 'TD-DEC2RM'))->>'version' = '0'
  and (public.temple_web_decor((select val from tdx where k = 'k1'), 'TD-DEC2RM'))->>'share_token' = repeat('ab', 16));
select t.ok('td: someone else cannot read it', t.fails(format('select public.temple_web_decor(%L, %L)', (select val from tdx where k = 'k2'), 'TD-DEC2RM'), 'not_yours'));
select t.ok('td: not signed in', t.fails($$select public.temple_web_decor(repeat('a', 64), 'TD-DEC2RM')$$, 'not_signed_in'));
select t.ok('td: save works and counts versions',
  public.temple_web_save_decor((select val from tdx where k = 'k1'), 'TD-DEC2RM', '{"theme":"deepam","frame":"kumkum","slokas":["sh1","al1"],"occasion":"festival","show_name":true}'::jsonb) = 1
  and public.temple_web_save_decor((select val from tdx where k = 'k1'), 'TD-DEC2RM', '{"theme":"lotus","slokas":["la1"]}'::jsonb) = 2);
select t.ok('td: someone else cannot save', t.fails(format('select public.temple_web_save_decor(%L, %L, %L::jsonb)', (select val from tdx where k = 'k2'), 'TD-DEC2RM', '{"theme":"lotus"}'), 'not_yours'));
select t.ok('td: unknown theme refused', t.fails(format('select public.temple_web_save_decor(%L, %L, %L::jsonb)', (select val from tdx where k = 'k1'), 'TD-DEC2RM', '{"theme":"neon"}'), 'bad_choice'));
select t.ok('td: four slokas refused', t.fails(format('select public.temple_web_save_decor(%L, %L, %L::jsonb)', (select val from tdx where k = 'k1'), 'TD-DEC2RM', '{"slokas":["ga1","ga2","sh1","sh2"]}'), 'bad_choice'));
select t.ok('td: a phone number in own lines refused', t.fails(format('select public.temple_web_save_decor(%L, %L, %L::jsonb)', (select val from tdx where k = 'k1'), 'TD-DEC2RM', '{"own_lines":"call 98765 43210"}'), 'bad_choice'));
select t.ok('td: a link in family names refused', t.fails(format('select public.temple_web_save_decor(%L, %L, %L::jsonb)', (select val from tdx where k = 'k1'), 'TD-DEC2RM', '{"family":"see www.x.com"}'), 'bad_choice'));
select t.ok('td: unknown keys refused', t.fails(format('select public.temple_web_save_decor(%L, %L, %L::jsonb)', (select val from tdx where k = 'k1'), 'TD-DEC2RM', '{"script":"x"}'), 'bad_choice'));
select t.ok('td: show flags must be true/false', t.fails(format('select public.temple_web_save_decor(%L, %L, %L::jsonb)', (select val from tdx where k = 'k1'), 'TD-DEC2RM', '{"show_time":"yes"}'), 'bad_choice'));

-- photos: at most five per event, paths in the event's own folder shape
reset role;
select t.ok('td: bucket is private, photos only', (select not public and allowed_mime_types = array['image/jpeg','image/png','image/webp'] from storage.buckets where id = 'temple-media'));
insert into public.temple_decor_photos(event_id, path, mime, sort)
  select e.id, e.id::text || '/' || gen_random_uuid()::text || '.jpg', 'image/jpeg', g from public.temple_events e, generate_series(1, 5) g where e.code = 'TD-DEC2RM';
select t.ok('td: five photos fit, a sixth is refused', (select count(*) from public.temple_decor_photos p join public.temple_events e on e.id = p.event_id where e.code = 'TD-DEC2RM') = 5
  and t.fails($$insert into public.temple_decor_photos(event_id, path, mime) select id, id::text || '/' || gen_random_uuid()::text || '.jpg', 'image/jpeg' from public.temple_events where code = 'TD-DEC2RM'$$, 'photo_limit'));
select t.ok('td: a path outside the shape is refused', t.fails($$insert into public.temple_decor_photos(event_id, path, mime) select id, '../x.jpg', 'image/jpeg' from public.temple_events where code = 'TD-DEC2RM'$$));
select t.ok('td: owner page data counts photos', (select public.temple_web_decor((select val from tdx where k = 'k1'), 'TD-DEC2RM'))->>'photos' = '5');
select t.ok('td: deleting the event removes its decor and photo rows', (
  with d as (delete from public.temple_events where code = 'TD-DEC2RM' returning id) select count(*) from d) = 1
  and not exists (select 1 from public.temple_decor d join public.temple_events e on e.id = d.event_id where e.code = 'TD-DEC2RM')
  and (select count(*) from public.temple_decor_photos p where not exists (select 1 from public.temple_events e where e.id = p.event_id)) = 0);
