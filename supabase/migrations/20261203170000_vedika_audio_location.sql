-- Gudi / Daiva Karya Vedika (owner approval 3 Dec 2026): a programme may also carry a short audio clip and a live location
-- (venue name + map point). Additive on 20261203140000_sadhana_programmes: new nullable columns, one new read function,
-- and temple_space_programmes / temple_space_programme_do replaced (same names and signatures, more fields).
alter table public.temple_space_programmes
  add column if not exists audio text check (audio is null or (audio ~ '^data:audio/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$' and char_length(audio) <= 400000)),
  add column if not exists place text check (place is null or char_length(place) <= 80),
  add column if not exists lat double precision check (lat is null or lat between -90 and 90),
  add column if not exists lng double precision check (lng is null or lng between -180 and 180);
alter table public.temple_space_programmes alter column youtube_id drop not null;
alter table public.temple_space_programmes drop constraint if exists temple_space_programmes_has_media;
alter table public.temple_space_programmes add constraint temple_space_programmes_has_media
  check (youtube_id is not null or audio is not null);
alter table public.temple_space_programmes drop constraint if exists temple_space_programmes_latlng_pair;
alter table public.temple_space_programmes add constraint temple_space_programmes_latlng_pair
  check ((lat is null) = (lng is null));

create or replace function public.temple_space_programmes(p_temple uuid default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x->>'sort') desc), '[]'::jsonb) from (
    select jsonb_build_object('id', p.id, 'group_name', p.group_name, 'kind', p.kind, 'title', p.title, 'youtube_id', p.youtube_id,
        'mode', case when p.mode = 'live' and coalesce(p.starts_at, p.created_at) > now() - interval '1 day' then 'live' else 'recorded' end,
        'starts_at', p.starts_at, 'temple', p.temple_id, 'temple_name', t.name,
        'has_audio', p.audio is not null, 'place', p.place, 'lat', p.lat, 'lng', p.lng,
        'sort', coalesce(p.starts_at, p.created_at)) x
    from public.temple_space_programmes p join public.temple_temples t on t.id = p.temple_id
    where p.status = 'published' and not t.hidden and (p_temple is null or p.temple_id = p_temple)
    order by coalesce(p.starts_at, p.created_at) desc limit 40) s;
$$;

-- One audio clip (kept out of the list so it stays small).
create or replace function public.temple_space_programme_audio(p_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select p.audio from public.temple_space_programmes p join public.temple_temples t on t.id = p.temple_id
  where p.id = p_id and p.status = 'published' and not t.hidden;
$$;

create or replace function public.temple_space_programme_do(p_token text, p_op text, p_temple uuid, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb);
  g text; k text; t text; yt text; m text; st timestamptz; pid uuid; au text; pl text; la double precision; ln double precision;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;
  if not public.temple_space_admin(v, p_temple) then raise exception 'not_pujari'; end if;

  if p_op = 'add' then
    g := btrim(coalesce(a->>'group_name', '')); k := coalesce(a->>'kind', 'other'); t := btrim(coalesce(a->>'title', ''));
    m := coalesce(a->>'mode', 'live'); st := nullif(a->>'starts_at', '')::timestamptz;
    yt := nullif(btrim(coalesce(a->>'youtube', '')), ''); au := nullif(a->>'audio', ''); pl := nullif(btrim(coalesce(a->>'place', '')), '');
    la := nullif(a->>'lat', '')::double precision; ln := nullif(a->>'lng', '')::double precision;
    if yt is not null then yt := public.temple_yt_id(yt); if yt is null then raise exception 'bad_link'; end if; end if;
    if yt is null and au is null then raise exception 'bad_link'; end if;
    if au is not null and (au !~ '^data:audio/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$' or char_length(au) > 400000) then raise exception 'bad_audio'; end if;
    if k not in ('yoga', 'meditation', 'bhajan', 'pranayama', 'other') or m not in ('live', 'recorded') then raise exception 'bad_choice'; end if;
    if char_length(g) not between 3 and 60 or char_length(t) not between 3 and 80 or char_length(coalesce(pl, '')) > 80
       or not (public.temple_text_ok(g) and public.temple_text_ok(t) and public.temple_text_ok(pl)) then raise exception 'bad_text'; end if;
    if (la is null) <> (ln is null) or la not between -90 and 90 or ln not between -180 and 180 then raise exception 'bad_place'; end if;
    if st is not null and (st < now() - interval '400 days' or st > now() + interval '400 days') then raise exception 'bad_time'; end if;
    if (select count(*) from public.temple_space_programmes where by_phone = v and created_at > now() - interval '1 day') >= 10 then raise exception 'too_often'; end if;
    insert into public.temple_space_programmes(temple_id, by_phone, group_name, kind, title, youtube_id, audio, place, lat, lng, mode, starts_at)
      values (p_temple, v, g, k, t, yt, au, pl, la, ln, m, st) returning id into pid;
    return jsonb_build_object('id', pid);
  end if;
  if p_op = 'end' then
    update public.temple_space_programmes set mode = 'recorded' where id = (a->>'id')::uuid and temple_id = p_temple;
    return jsonb_build_object('ok', true);
  end if;
  if p_op = 'del' then
    delete from public.temple_space_programmes where id = (a->>'id')::uuid and temple_id = p_temple;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'bad_op';
end $$;

revoke all on function public.temple_space_programme_audio(uuid) from public;
grant execute on function public.temple_space_programme_audio(uuid) to anon, authenticated, service_role;
