-- Sanatana AI — Temple Space (2 Dec 2026). ADDITIVE ONLY: four new server-only tables and four new functions.
-- Reuses the Temple Doorway sign-in (temple_web_codes / temple_web_devices / temple_phone), the Pujari roles
-- (temple_pujaris), daily sevas (temple_sevas) and live events (temple_events). Nothing existing is altered.
-- Same rules as the other temple_* tables: RLS on, no anon/authenticated grants; the screen reaches data only through
-- the functions at the bottom. Text fields refuse links and phone numbers (temple_text_ok).

create table if not exists public.temple_space_posts (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  kind text not null check (kind in ('special', 'notice')),
  sub text check (sub in ('mala', 'bhiksha', 'annadanam', 'seva', 'pooja')),
  title text not null check (char_length(title) between 3 and 80),
  body text check (body is null or char_length(body) <= 400),
  place text check (place is null or char_length(place) <= 80),
  starts_at timestamptz,
  by_phone text not null,
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  check ((kind = 'special') = (sub is not null))
);
create index if not exists temple_space_posts_temple on public.temple_space_posts (temple_id, created_at desc);

create table if not exists public.temple_space_rsvp (
  post_id uuid not null references public.temple_space_posts(id) on delete cascade,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, phone_e164)
);

create table if not exists public.temple_space_media (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid not null references public.temple_temples(id) on delete cascade,
  by_phone text not null references public.temple_bot_users(phone_e164) on delete cascade,
  kind text not null check (kind in ('photo', 'video')),
  caption text check (caption is null or char_length(caption) <= 100),
  youtube_id text,
  image text check (image is null or (image ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' and char_length(image) <= 250000)),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now(),
  check ((kind = 'photo' and image is not null) or (kind = 'video' and youtube_id is not null))
);
create index if not exists temple_space_media_temple on public.temple_space_media (temple_id, status, created_at desc);

create table if not exists public.temple_space_help (
  id uuid primary key default gen_random_uuid(),
  temple_id uuid references public.temple_temples(id) on delete cascade,
  by_phone text not null references public.temple_bot_users(phone_e164) on delete cascade,
  topic text not null check (topic in ('pilgrimage', 'other')),
  body text not null check (char_length(body) between 5 and 300),
  status text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists temple_space_help_temple on public.temple_space_help (temple_id, status, created_at desc);

alter table public.temple_space_posts enable row level security;
alter table public.temple_space_rsvp enable row level security;
alter table public.temple_space_media enable row level security;
alter table public.temple_space_help enable row level security;
revoke all on public.temple_space_posts, public.temple_space_rsvp, public.temple_space_media, public.temple_space_help from anon, authenticated;
grant all on public.temple_space_posts, public.temple_space_rsvp, public.temple_space_media, public.temple_space_help to service_role;

-- Owner of the temple or an approved Pujari.
create or replace function public.temple_space_admin(p_phone text, p_temple uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_phone is not null and p_temple is not null and exists (
    select 1 from public.temple_temples t where t.id = p_temple and not t.hidden and (t.added_by = p_phone
      or exists (select 1 from public.temple_pujaris p where p.temple_id = t.id and p.phone_e164 = p_phone and p.status = 'approved')));
$$;

-- Public view for everyone (no sign-in, no phone numbers): one temple, or the feed across all temples when p_temple is null.
create or replace function public.temple_space_public(p_temple uuid default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'temple', (select jsonb_build_object('id', t.id, 'name', t.name, 'town', t.town, 'deity', t.deity, 'about', t.about,
        'timings', t.timings, 'festivals', t.festivals) from public.temple_temples t where t.id = p_temple and not t.hidden),
    'sevas', case when p_temple is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'at', s.at_time, 'name', s.name) order by s.at_time, s.created_at)
        from public.temple_sevas s where s.temple_id = p_temple), '[]'::jsonb) end,
    'posts', coalesce((select jsonb_agg(x order by (x->>'created_at') desc) from (
        select jsonb_build_object('id', p.id, 'kind', p.kind, 'sub', p.sub, 'title', p.title, 'body', p.body, 'place', p.place,
            'starts_at', p.starts_at, 'temple', p.temple_id, 'temple_name', t.name, 'going', (select count(*) from public.temple_space_rsvp r where r.post_id = p.id),
            'created_at', p.created_at) x
          from public.temple_space_posts p join public.temple_temples t on t.id = p.temple_id
          where p.status = 'published' and not t.hidden and (p_temple is null or p.temple_id = p_temple)
            and ((p.kind = 'special' and (p.starts_at is null or p.starts_at > now() - interval '1 day')) or (p.kind = 'notice' and p.created_at > now() - interval '30 days'))
          order by p.created_at desc limit 60) s), '[]'::jsonb),
    'live', coalesce((select jsonb_agg(public.temple_event_json(e, true) order by e.updated_at desc) from public.temple_events e
        where e.is_public and e.status = 'live' and e.expires_at > now() and (p_temple is null or e.temple_id = p_temple)
          and e.id in (select y.id from public.temple_events y where y.is_public and y.status = 'live' and y.expires_at > now() and (p_temple is null or y.temple_id = p_temple) order by y.updated_at desc limit 10)), '[]'::jsonb),
    'media', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'caption', m.caption, 'youtube_id', m.youtube_id, 'temple', m.temple_id, 'temple_name', t.name) order by m.created_at desc)
        from (select * from public.temple_space_media where status = 'approved' and (p_temple is null or temple_id = p_temple) order by created_at desc limit 24) m
        join public.temple_temples t on t.id = m.temple_id where not t.hidden), '[]'::jsonb));
$$;

-- One approved photo (kept out of the lists so they stay small).
create or replace function public.temple_space_image(p_id uuid) returns text
language sql stable security definer set search_path = public as $$
  select m.image from public.temple_space_media m join public.temple_temples t on t.id = m.temple_id
  where m.id = p_id and m.status = 'approved' and m.kind = 'photo' and not t.hidden;
$$;

-- Every signed-in action. p_token = the device key made by the existing Temple sign-in.
create or replace function public.temple_space_do(p_token text, p_op text, p_temple uuid default null, p_args jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); a jsonb := coalesce(p_args, '{}'::jsonb); adm boolean;
  t text; b text; k text; s text; pl text; yt text; img text; st timestamptz; pid uuid; n int; code text; ev public.temple_events;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = v) then raise exception 'not_signed_in'; end if;

  if p_op = 'me' then
    return jsonb_build_object(
      'admin', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'town', x.town) order by x.name)
        from public.temple_temples x where not x.hidden and public.temple_space_admin(v, x.id)), '[]'::jsonb),
      'going', coalesce((select jsonb_agg(r.post_id) from public.temple_space_rsvp r where r.phone_e164 = v), '[]'::jsonb),
      'name', (select display_name from public.temple_bot_users where phone_e164 = v));
  end if;

  -- ---- devotee actions
  if p_op = 'rsvp' or p_op = 'unrsvp' then
    pid := (a->>'post')::uuid;
    if not exists (select 1 from public.temple_space_posts where id = pid and status = 'published' and kind = 'special') then raise exception 'not_found'; end if;
    if p_op = 'rsvp' then insert into public.temple_space_rsvp(post_id, phone_e164) values (pid, v) on conflict do nothing;
    else delete from public.temple_space_rsvp where post_id = pid and phone_e164 = v; end if;
    return jsonb_build_object('going', (select count(*) from public.temple_space_rsvp where post_id = pid));
  end if;

  if p_op = 'help_add' then
    b := btrim(coalesce(a->>'body', '')); k := coalesce(a->>'topic', 'pilgrimage');
    if k not in ('pilgrimage', 'other') or char_length(b) not between 5 and 300 or not public.temple_text_ok(b) then raise exception 'bad_text'; end if;
    if p_temple is not null and not exists (select 1 from public.temple_temples where id = p_temple and not hidden) then raise exception 'not_found'; end if;
    if (select count(*) from public.temple_space_help where by_phone = v and created_at > now() - interval '1 day') >= 5 then raise exception 'too_often'; end if;
    insert into public.temple_space_help(temple_id, by_phone, topic, body) values (p_temple, v, k, b) returning id into pid;
    return jsonb_build_object('id', pid);
  end if;

  if p_op = 'media_add' then
    if p_temple is null or not exists (select 1 from public.temple_temples where id = p_temple and not hidden) then raise exception 'not_found'; end if;
    k := a->>'kind'; b := nullif(btrim(coalesce(a->>'caption', '')), '');
    if k not in ('photo', 'video') or not public.temple_text_ok(b) or char_length(coalesce(b, '')) > 100 then raise exception 'bad_text'; end if;
    if (select count(*) from public.temple_space_media where by_phone = v and created_at > now() - interval '1 day') >= 5 then raise exception 'too_often'; end if;
    if k = 'video' then
      yt := public.temple_yt_id(coalesce(a->>'youtube', ''));
      if yt is null then raise exception 'bad_link'; end if;
    else
      img := a->>'image';
      if img is null or img !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' or char_length(img) > 250000 then raise exception 'bad_image'; end if;
    end if;
    -- the temple's own admins publish at once; everyone else waits for a Pujari to approve
    insert into public.temple_space_media(temple_id, by_phone, kind, caption, youtube_id, image, status)
      values (p_temple, v, k, b, yt, img, case when public.temple_space_admin(v, p_temple) then 'approved' else 'pending' end) returning id into pid;
    return jsonb_build_object('id', pid, 'status', (select status from public.temple_space_media where id = pid));
  end if;

  -- ---- everything below: owner or approved Pujari of p_temple
  adm := public.temple_space_admin(v, p_temple);
  if not adm then raise exception 'not_pujari'; end if;

  if p_op = 'post_add' then
    k := a->>'kind'; s := nullif(a->>'sub', ''); t := btrim(coalesce(a->>'title', '')); b := nullif(btrim(coalesce(a->>'body', '')), ''); pl := nullif(btrim(coalesce(a->>'place', '')), '');
    st := nullif(a->>'starts_at', '')::timestamptz;
    if k not in ('special', 'notice') or (k = 'special') <> (s is not null) or (s is not null and s not in ('mala', 'bhiksha', 'annadanam', 'seva', 'pooja')) then raise exception 'bad_choice'; end if;
    if char_length(t) not between 3 and 80 or char_length(coalesce(b, '')) > 400 or char_length(coalesce(pl, '')) > 80
       or not (public.temple_text_ok(t) and public.temple_text_ok(b) and public.temple_text_ok(pl)) then raise exception 'bad_text'; end if;
    if st is not null and (st < now() - interval '1 day' or st > now() + interval '400 days') then raise exception 'bad_time'; end if;
    if (select count(*) from public.temple_space_posts where by_phone = v and created_at > now() - interval '1 day') >= 20 then raise exception 'too_often'; end if;
    insert into public.temple_space_posts(temple_id, kind, sub, title, body, place, starts_at, by_phone) values (p_temple, k, s, t, b, pl, st, v) returning id into pid;
    return jsonb_build_object('id', pid);
  end if;
  if p_op = 'post_del' then
    delete from public.temple_space_posts where id = (a->>'id')::uuid and temple_id = p_temple;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'media_list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'caption', m.caption, 'youtube_id', m.youtube_id, 'status', m.status,
        'image', case when m.kind = 'photo' then m.image end) order by m.created_at desc)
      from (select * from public.temple_space_media where temple_id = p_temple and status in ('pending', 'approved') order by (status = 'pending') desc, created_at desc limit 40) m), '[]'::jsonb);
  end if;
  if p_op = 'media_set' then
    if a->>'status' not in ('approved', 'hidden') then raise exception 'bad_choice'; end if;
    update public.temple_space_media set status = a->>'status' where id = (a->>'id')::uuid and temple_id = p_temple;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'help_list' then
    -- the Pujari may message the person on WhatsApp: the number is shown to this temple's admins only
    return coalesce((select jsonb_agg(jsonb_build_object('id', h.id, 'topic', h.topic, 'body', h.body, 'status', h.status, 'at', h.created_at,
        'name', coalesce(u.display_name, '—'), 'phone', h.by_phone) order by (h.status = 'open') desc, h.created_at desc)
      from (select * from public.temple_space_help where temple_id = p_temple order by created_at desc limit 40) h
      left join public.temple_bot_users u on u.phone_e164 = h.by_phone), '[]'::jsonb);
  end if;
  if p_op = 'help_set' then
    update public.temple_space_help set status = case when a->>'status' = 'open' then 'open' else 'done' end where id = (a->>'id')::uuid and temple_id = p_temple;
    return jsonb_build_object('ok', true);
  end if;

  if p_op = 'live_start' then
    t := btrim(coalesce(a->>'title', ''));
    code := public.temple_web_create_event(p_token, 'darshan', t, a->>'youtube', p_temple, null, true);
    return jsonb_build_object('code', code);
  end if;
  if p_op = 'live_end' then
    select * into ev from public.temple_events where code = a->>'code' and temple_id = p_temple;
    if ev.id is null then raise exception 'not_found'; end if;
    update public.temple_events set status = 'ended', updated_at = now() where id = ev.id;
    return jsonb_build_object('ok', true);
  end if;
  if p_op = 'live_list' then
    return coalesce((select jsonb_agg(public.temple_event_json(e, true) order by e.updated_at desc)
      from (select * from public.temple_events where temple_id = p_temple and event_type = 'darshan' and status = 'live' and expires_at > now() order by updated_at desc limit 10) e), '[]'::jsonb);
  end if;

  raise exception 'bad_op';
end $$;

revoke all on function public.temple_space_admin(text, uuid), public.temple_space_do(text, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.temple_space_admin(text, uuid), public.temple_space_do(text, text, uuid, jsonb) to service_role;
revoke all on function public.temple_space_public(uuid), public.temple_space_image(uuid) from public;
grant execute on function public.temple_space_public(uuid), public.temple_space_image(uuid) to anon, authenticated;
-- the screen calls the token function; it does its own sign-in check (temple_phone), so anon/authenticated may execute it
grant execute on function public.temple_space_do(text, text, uuid, jsonb) to anon, authenticated;
