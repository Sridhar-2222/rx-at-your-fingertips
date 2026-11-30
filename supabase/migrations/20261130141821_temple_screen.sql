-- Temple Doorway screen (owner, 30 Nov 2026: "temple is going to be the screen work … information on temples and inputs
-- in vault … make very devotee lovable"). Public page /temple on the Fingertip site + the same data as the WhatsApp bot.
--
-- Sign-in without email or password: the bot's "🖥️ Temple screen" button makes a one-time code (15 minutes) and sends
-- <site>/temple?c=<code>. The page swaps it once for a device key (90 days) kept on that phone. Only SHA-256 hashes of
-- codes and keys are stored. Every devotee action goes through these SECURITY DEFINER functions with that key; tables
-- stay closed (RLS on, no client grants). Messages to other people (blessing, praying, live now) are queued in
-- temple_outbox and sent by the bot, woken through the same Vault-keyed path as the other bot timers.

-- Temple information (all optional, editable by the person who added the temple)
alter table public.temple_temples
  add column if not exists deity text,
  add column if not exists about text,
  add column if not exists timings text,
  add column if not exists festivals text,
  add column if not exists updated_at timestamptz not null default now();
alter table public.temple_temples drop constraint if exists temple_temples_info;
alter table public.temple_temples add constraint temple_temples_info check (
  (deity is null or char_length(deity) between 2 and 60)
  and (about is null or char_length(about) between 2 and 600)
  and (timings is null or char_length(timings) between 2 and 200)
  and (festivals is null or char_length(festivals) between 2 and 300));

create table if not exists public.temple_web_codes (
  code_hash text primary key,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  expires_at timestamptz not null default now() + interval '15 minutes',
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists temple_web_codes_phone on public.temple_web_codes (phone_e164, created_at desc);
create table if not exists public.temple_web_devices (
  token_hash text primary key,
  phone_e164 text not null references public.temple_bot_users(phone_e164) on delete cascade,
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '90 days'
);
create index if not exists temple_web_devices_phone on public.temple_web_devices (phone_e164, created_at desc);
create table if not exists public.temple_outbox (
  id bigint generated always as identity primary key,
  to_phone text not null check (to_phone ~ '^[0-9]{6,15}$'),
  body text not null check (char_length(body) between 1 and 1000),
  code text check (code is null or code ~ '^TD-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$'),
  kind text not null check (kind in ('note', 'live')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists temple_outbox_due on public.temple_outbox (created_at) where sent_at is null;

alter table public.temple_web_codes enable row level security;
alter table public.temple_web_devices enable row level security;
alter table public.temple_outbox enable row level security;
revoke all on public.temple_web_codes, public.temple_web_devices, public.temple_outbox from anon, authenticated;
grant all on public.temple_web_codes, public.temple_web_devices, public.temple_outbox to service_role;

-- ---------- helpers (internal) ----------
create or replace function public.temple_hash(p text) returns text language sql immutable
set search_path = public, extensions as $$ select encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;

create or replace function public.temple_text_ok(p text) returns boolean language sql immutable
set search_path = public as $$
  select p is null or not (p ~* '(https?://|www\.|wa\.me|\.(com|in|net|org|xyz|me|ly)\M)' or p ~ '([0-9][ -]?){8,}')
$$;

create or replace function public.temple_phone(p_token text) returns text language plpgsql security definer
set search_path = public, extensions as $$
declare v_phone text;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'not_signed_in'; end if;
  update public.temple_web_devices set last_used_at = now()
    where token_hash = public.temple_hash(p_token) and expires_at > now()
    returning phone_e164 into v_phone;
  if v_phone is null then raise exception 'not_signed_in'; end if;
  return v_phone;
end $$;

create or replace function public.temple_kick() returns boolean language plpgsql security definer
set search_path = public, extensions as $$
declare url text; secret text;
begin
  select decrypted_secret into url    from vault.decrypted_secrets where name = 'fingertip_bot_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'fingertip_bot_secret';
  if url is null or secret is null then return false; end if;
  perform net.http_post(url := url, headers := jsonb_build_object('Content-Type', 'application/json', 'x-auto-notify', secret), body := '{"kind":"temple"}'::jsonb);
  return true;
exception when others then return false; -- a missing pg_net / vault must never stop the devotee's action
end $$;

create or replace function public.temple_new_code() returns text language plpgsql
set search_path = public, extensions as $$
declare a text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea := extensions.gen_random_bytes(6); s text := 'TD-'; i int;
begin
  for i in 0..5 loop s := s || substr(a, (get_byte(b, i) % 31) + 1, 1); end loop;
  return s;
end $$;

create or replace function public.temple_yt_id(p text) returns text language sql immutable set search_path = public as $$
  select substring(p from '^https://www\.youtube\.com/watch\?v=([A-Za-z0-9_-]{11})$')
$$;

create or replace function public.temple_event_json(e public.temple_events, p_with_code boolean) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'code', case when p_with_code or e.is_public then e.code end,
    'title', e.title, 'type', e.event_type, 'status', e.status, 'is_public', e.is_public,
    'starts_at', e.starts_at, 'expires_at', e.expires_at,
    'youtube_id', public.temple_yt_id(e.youtube_url), 'has_video_file', e.video_media_id is not null,
    'owner_name', (select display_name from public.temple_bot_users u where u.phone_e164 = e.owner_phone_e164),
    'temple', (select jsonb_build_object('id', t.id, 'name', t.name, 'town', t.town, 'deity', t.deity, 'lat', t.lat, 'lng', t.lng)
               from public.temple_temples t where t.id = e.temple_id),
    'praying', (select count(*) from public.temple_participation p where p.event_id = e.id and p.action = 'praying_now'),
    'blessings', (select count(*) from public.temple_participation p where p.event_id = e.id and p.action = 'blessing'))
$$;

-- ---------- bot side ----------
-- The bot asks for a one-time screen code for a registered number (service role only).
create or replace function public.temple_web_link_svc(p_number text) returns text language plpgsql security definer
set search_path = public, extensions as $$
declare v_code text;
begin
  if not exists (select 1 from public.temple_bot_users where phone_e164 = p_number and registered_at is not null) then return null; end if;
  delete from public.temple_web_codes where phone_e164 = p_number and (used_at is not null or expires_at < now());
  delete from public.temple_web_codes where code_hash in (
    select code_hash from public.temple_web_codes where phone_e164 = p_number order by created_at desc offset 4);
  v_code := encode(extensions.gen_random_bytes(12), 'hex');
  insert into public.temple_web_codes(code_hash, phone_e164) values (public.temple_hash(v_code), p_number);
  return v_code;
end $$;

-- The bot takes the queued messages (each handed over once).
create or replace function public.temple_outbox_due_svc() returns setof public.temple_outbox language sql security definer
set search_path = public as $$
  update public.temple_outbox set sent_at = now()
  where id in (select id from public.temple_outbox where sent_at is null and created_at > now() - interval '1 day' order by id limit 60)
  returning *
$$;

-- ---------- screen side ----------
create or replace function public.temple_web_claim(p_code text) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v_phone text; v_token text;
begin
  if p_code is null or p_code !~ '^[0-9a-f]{24}$' then raise exception 'bad_code'; end if;
  update public.temple_web_codes set used_at = now()
    where code_hash = public.temple_hash(p_code) and used_at is null and expires_at > now()
    returning phone_e164 into v_phone;
  if v_phone is null then raise exception 'bad_code'; end if;
  delete from public.temple_web_devices where phone_e164 = v_phone and (expires_at < now() or token_hash in (
    select token_hash from public.temple_web_devices where phone_e164 = v_phone order by created_at desc offset 9));
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.temple_web_devices(token_hash, phone_e164) values (public.temple_hash(v_token), v_phone);
  return jsonb_build_object('token', v_token,
    'name', (select display_name from public.temple_bot_users where phone_e164 = v_phone));
end $$;

create or replace function public.temple_web_signout(p_token text) returns boolean language plpgsql security definer
set search_path = public, extensions as $$
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from public.temple_web_devices where token_hash = public.temple_hash(p_token);
  return true;
end $$;

-- Everyone: temples, live darshan now, poojas coming up (public only; no phone numbers).
create or replace function public.temple_web_browse() returns jsonb language sql stable security definer
set search_path = public as $$
  select jsonb_build_object(
    'temples', coalesce((select jsonb_agg(x order by (x->>'live')::int desc, x->>'name') from (
      select jsonb_build_object('id', t.id, 'name', t.name, 'town', t.town, 'deity', t.deity, 'timings', t.timings,
        'lat', t.lat, 'lng', t.lng,
        'live', (select count(*) from public.temple_events e where e.temple_id = t.id and e.is_public and e.status = 'live' and e.expires_at > now())) x
      from public.temple_temples t where not t.hidden order by t.created_at desc limit 60) s), '[]'::jsonb),
    'live', coalesce((select jsonb_agg(public.temple_event_json(e, true) order by e.updated_at desc) from public.temple_events e
      where e.id in (select x.id from public.temple_events x where x.is_public and x.status = 'live' and x.expires_at > now() order by x.updated_at desc limit 12)), '[]'::jsonb),
    'soon', coalesce((select jsonb_agg(public.temple_event_json(e, true) order by e.starts_at) from public.temple_events e
      where e.id in (select x.id from public.temple_events x where x.is_public and x.status = 'scheduled'
        and x.starts_at between now() - interval '1 hour' and now() + interval '14 days' order by x.starts_at limit 12)), '[]'::jsonb))
$$;

create or replace function public.temple_web_temple(p_id uuid) returns jsonb language sql stable security definer
set search_path = public as $$
  select jsonb_build_object('id', t.id, 'name', t.name, 'town', t.town, 'deity', t.deity, 'about', t.about,
    'timings', t.timings, 'festivals', t.festivals, 'lat', t.lat, 'lng', t.lng,
    'events', coalesce((select jsonb_agg(public.temple_event_json(e, true) order by e.status, e.starts_at nulls first) from public.temple_events e
      where e.temple_id = t.id and e.is_public and e.status in ('live', 'scheduled') and e.expires_at > now()), '[]'::jsonb))
  from public.temple_temples t where t.id = p_id and not t.hidden
$$;

-- An event by its code (the code is the invitation, same as on WhatsApp).
create or replace function public.temple_web_event(p_code text) returns jsonb language sql stable security definer
set search_path = public as $$
  select public.temple_event_json(e, true) from public.temple_events e
  where p_code ~ '^TD-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$' and e.code = p_code and e.status <> 'cancelled' and e.expires_at > now()
$$;

-- My Temple Store: my name and role, my events (with blessings received), events I joined, temples I added.
create or replace function public.temple_web_me(p_token text) returns jsonb language plpgsql security definer
set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token);
begin
  return (select jsonb_build_object(
    'name', u.display_name, 'role', u.role, 'language', u.language,
    'mine', coalesce((select jsonb_agg(public.temple_event_json(e, true) || jsonb_build_object('joined', (select count(*) from public.temple_invites i where i.event_id = e.id),
        'watched', (select count(*) from public.temple_participation p where p.event_id = e.id and p.action = 'watch')) order by e.created_at desc)
      from public.temple_events e where e.id in (select x.id from public.temple_events x where x.owner_phone_e164 = v and x.status <> 'cancelled' order by x.created_at desc limit 30)), '[]'::jsonb),
    'joined', coalesce((select jsonb_agg(public.temple_event_json(e, true) order by e.created_at desc) from public.temple_events e
      where e.status <> 'cancelled' and e.expires_at > now()
        and e.id in (select i.event_id from public.temple_invites i where i.phone_e164 = v order by i.joined_at desc limit 30)), '[]'::jsonb),
    'blessings', coalesce((select jsonb_agg(b order by b->>'at' desc) from (
      select jsonb_build_object('name', w.display_name, 'note', p.note, 'title', e.title, 'code', e.code, 'at', p.created_at) b
      from public.temple_participation p join public.temple_events e on e.id = p.event_id
      left join public.temple_bot_users w on w.phone_e164 = p.watcher_phone_e164
      where e.owner_phone_e164 = v and p.action = 'blessing' order by p.created_at desc limit 40) s), '[]'::jsonb),
    'sent', coalesce((select jsonb_agg(b order by b->>'at' desc) from (
      select jsonb_build_object('note', p.note, 'title', e.title, 'code', e.code, 'at', p.created_at) b
      from public.temple_participation p join public.temple_events e on e.id = p.event_id
      where p.watcher_phone_e164 = v and p.action = 'blessing' order by p.created_at desc limit 40) s), '[]'::jsonb),
    'temples', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'town', t.town, 'deity', t.deity, 'about', t.about,
        'timings', t.timings, 'festivals', t.festivals, 'lat', t.lat, 'lng', t.lng) order by t.created_at desc)
      from public.temple_temples t where t.added_by = v), '[]'::jsonb))
  from public.temple_bot_users u where u.phone_e164 = v);
end $$;

create or replace function public.temple_web_profile(p_token text, p_name text, p_language text, p_role text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); n text := btrim(coalesce(p_name, ''));
begin
  if char_length(n) not between 2 and 30 or not public.temple_text_ok(n) then raise exception 'bad_name'; end if;
  if p_language not in ('en', 'te') or p_role not in ('watcher', 'uploader') then raise exception 'bad_choice'; end if;
  update public.temple_bot_users set display_name = n, language = p_language, role = p_role, updated_at = now() where phone_e164 = v;
  return true;
end $$;

create or replace function public.temple_web_join(p_token text, p_code text) returns boolean language plpgsql security definer
set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); e public.temple_events;
begin
  select * into e from public.temple_events where code = p_code and status <> 'cancelled' and expires_at > now();
  if e.id is null then raise exception 'not_found'; end if;
  if e.owner_phone_e164 <> v and (select count(*) from public.temple_invites where event_id = e.id) < 500 then
    insert into public.temple_invites(event_id, phone_e164) values (e.id, v) on conflict do nothing;
  end if;
  return true;
end $$;

-- Watch / praying now / blessing / report from the screen. Same limits as WhatsApp.
create or replace function public.temple_web_act(p_token text, p_code text, p_action text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); e public.temple_events; me public.temple_bot_users; ow public.temple_bot_users;
  n text := nullif(btrim(coalesce(p_note, '')), ''); fresh boolean := true; tell text;
begin
  select * into e from public.temple_events where code = p_code and status <> 'cancelled' and expires_at > now();
  if e.id is null then raise exception 'not_found'; end if;
  if p_action not in ('watch', 'praying_now', 'blessing', 'report') then raise exception 'bad_choice'; end if;
  select * into me from public.temple_bot_users where phone_e164 = v;
  select * into ow from public.temple_bot_users where phone_e164 = e.owner_phone_e164;
  -- the code is the invitation: acting on a family event joins it
  if e.owner_phone_e164 <> v then insert into public.temple_invites(event_id, phone_e164) values (e.id, v) on conflict do nothing; end if;
  if p_action = 'blessing' then
    if n is null or char_length(n) > 300 or not public.temple_text_ok(n) then raise exception 'bad_note'; end if;
    if (select count(*) from public.temple_participation where watcher_phone_e164 = v and action = 'blessing' and created_at > now() - interval '1 hour') >= 5 then raise exception 'too_many'; end if;
  elsif p_action = 'praying_now' then
    fresh := not exists (select 1 from public.temple_participation where watcher_phone_e164 = v and event_id = e.id and action = 'praying_now' and created_at > now() - interval '1 hour');
  elsif p_action = 'report' then
    if not e.is_public or e.owner_phone_e164 = v then raise exception 'not_found'; end if;
    fresh := not exists (select 1 from public.temple_participation where watcher_phone_e164 = v and event_id = e.id and action = 'report');
  elsif p_action = 'watch' then
    fresh := e.owner_phone_e164 <> v;
  end if;
  if fresh then insert into public.temple_participation(event_id, watcher_phone_e164, action, note) values (e.id, v, p_action, case when p_action = 'blessing' then n end); end if;
  if p_action = 'report' and (select count(distinct watcher_phone_e164) from public.temple_participation where event_id = e.id and action = 'report') >= 3 then
    update public.temple_events set is_public = false, updated_at = now() where id = e.id;
  end if;
  if fresh and e.owner_phone_e164 <> v and p_action in ('praying_now', 'blessing') then
    tell := case when p_action = 'blessing' then
        case when ow.language = 'te' then '🌸 ' || coalesce(me.display_name, 'ఒకరు') || ' గారి ఆశీర్వాదం ("' || e.title || '"):' || chr(10) || n
             else '🌸 Blessing from ' || coalesce(me.display_name, 'someone') || ' ("' || e.title || '"):' || chr(10) || n end
      else
        case when ow.language = 'te' then '🙏 ' || coalesce(me.display_name, 'ఒకరు') || ' మీ "' || e.title || '" తో ఇప్పుడు ప్రార్థిస్తున్నారు.'
             else '🙏 ' || coalesce(me.display_name, 'Someone') || ' is praying with your "' || e.title || '" now.' end
      end;
    insert into public.temple_outbox(to_phone, body, kind) values (e.owner_phone_e164, left(tell, 1000), 'note');
    perform public.temple_kick();
  end if;
  return jsonb_build_object('ok', true,
    'praying', (select count(*) from public.temple_participation p where p.event_id = e.id and p.action = 'praying_now'),
    'blessings', (select count(*) from public.temple_participation p where p.event_id = e.id and p.action = 'blessing'));
end $$;

-- Add or edit a temple (5 per person; only the person who added it edits it).
create or replace function public.temple_web_save_temple(p_token text, p_id uuid, p_name text, p_town text, p_deity text,
  p_about text, p_timings text, p_festivals text, p_lat double precision, p_lng double precision) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); r uuid;
  nm text := btrim(coalesce(p_name, '')); tw text := nullif(btrim(coalesce(p_town, '')), '');
  dt text := nullif(btrim(coalesce(p_deity, '')), ''); ab text := nullif(btrim(coalesce(p_about, '')), '');
  tm text := nullif(btrim(coalesce(p_timings, '')), ''); fs text := nullif(btrim(coalesce(p_festivals, '')), '');
begin
  if not (public.temple_text_ok(nm) and public.temple_text_ok(tw) and public.temple_text_ok(dt) and public.temple_text_ok(ab)
      and public.temple_text_ok(tm) and public.temple_text_ok(fs)) then raise exception 'no_links_or_phones'; end if;
  if (p_lat is null) <> (p_lng is null) then raise exception 'bad_location'; end if;
  if p_id is null then
    if (select count(*) from public.temple_temples where added_by = v) >= 5 then raise exception 'too_many'; end if;
    insert into public.temple_temples(name, town, deity, about, timings, festivals, lat, lng, added_by)
      values (nm, tw, dt, ab, tm, fs, p_lat, p_lng, v) returning id into r;
  else
    update public.temple_temples set name = nm, town = tw, deity = dt, about = ab, timings = tm, festivals = fs,
      lat = p_lat, lng = p_lng, updated_at = now() where id = p_id and added_by = v returning id into r;
    if r is null then raise exception 'not_yours'; end if;
  end if;
  return r;
end $$;

-- Share a live darshan, temple video, friend's visit or family pooja from the screen. Returns the code.
create or replace function public.temple_web_create_event(p_token text, p_type text, p_title text, p_youtube text,
  p_temple uuid, p_starts_at timestamptz, p_public boolean) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); t text := btrim(coalesce(p_title, '')); c text; i int;
  yt text := nullif(btrim(coalesce(p_youtube, '')), ''); st text; ex timestamptz; pub boolean;
begin
  if p_type not in ('darshan', 'video', 'friend_visit', 'family_pooja') then raise exception 'bad_choice'; end if;
  if char_length(t) not between 3 and 80 or not public.temple_text_ok(t) then raise exception 'bad_title'; end if;
  if yt is not null and public.temple_yt_id(yt) is null then raise exception 'bad_link'; end if;
  if p_type <> 'family_pooja' and yt is null then raise exception 'bad_link'; end if;
  if p_type = 'family_pooja' and (p_starts_at is null or p_starts_at < now() - interval '1 hour' or p_starts_at > now() + interval '60 days') then raise exception 'bad_time'; end if;
  if p_temple is not null and not exists (select 1 from public.temple_temples where id = p_temple and not hidden) then raise exception 'not_found'; end if;
  if (select count(*) from public.temple_events where owner_phone_e164 = v and created_at > now() - interval '1 day') >= 20 then raise exception 'too_many'; end if;
  pub := coalesce(p_public, false) and p_type in ('darshan', 'video');
  st := case when p_type = 'family_pooja' and (p_starts_at > now() or yt is null) then 'scheduled' else 'live' end;
  ex := case when p_type = 'family_pooja' then p_starts_at + interval '1 day' when p_type = 'darshan' then now() + interval '1 day' else now() + interval '30 days' end;
  for i in 1..6 loop
    c := public.temple_new_code();
    begin
      insert into public.temple_events(owner_phone_e164, title, youtube_url, event_type, mode, status, is_public, share_token, expires_at, temple_id, starts_at, code)
        values (v, t, yt, p_type, 'normal', st, pub, encode(extensions.gen_random_bytes(16), 'hex'), ex, p_temple,
                case when p_type = 'family_pooja' then p_starts_at end, c);
      update public.temple_bot_users set role = 'uploader', updated_at = now() where phone_e164 = v and role <> 'uploader';
      return c;
    exception when unique_violation then null;
    end;
  end loop;
  raise exception 'try_again';
end $$;

-- Owner: go live (everyone who joined gets a WhatsApp message), end, cancel, or change the link.
create or replace function public.temple_web_set_event(p_token text, p_code text, p_status text, p_youtube text default null) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
declare v text := public.temple_phone(p_token); e public.temple_events; ow text; yt text := nullif(btrim(coalesce(p_youtube, '')), ''); n int := 0;
begin
  select * into e from public.temple_events where code = p_code and owner_phone_e164 = v;
  if e.id is null then raise exception 'not_yours'; end if;
  if p_status not in ('live', 'ended', 'cancelled', 'link') then raise exception 'bad_choice'; end if;
  if yt is not null and public.temple_yt_id(yt) is null then raise exception 'bad_link'; end if;
  if yt is not null then update public.temple_events set youtube_url = yt, updated_at = now() where id = e.id; e.youtube_url := yt; end if;
  if p_status = 'link' then return true; end if;
  if p_status = 'live' then
    if e.youtube_url is null and e.video_media_id is null then raise exception 'bad_link'; end if;
    update public.temple_events set status = 'live', expires_at = greatest(coalesce(expires_at, now()), now() + interval '1 day'), updated_at = now() where id = e.id;
    select display_name into ow from public.temple_bot_users where phone_e164 = v;
    insert into public.temple_outbox(to_phone, body, code, kind)
      select i.phone_e164,
        case when u.language = 'te' then '🔴 ' || coalesce(ow || ' — ', '') || '"' || e.title || '" ఇప్పుడు ప్రత్యక్షం 🙏'
             else '🔴 ' || coalesce(ow || ' — ', '') || '"' || e.title || '" is live now 🙏' end,
        e.code, 'live'
      from public.temple_invites i join public.temple_bot_users u on u.phone_e164 = i.phone_e164
      where i.event_id = e.id and i.phone_e164 <> v limit 100;
    get diagnostics n = row_count;
    if n > 0 then perform public.temple_kick(); end if;
  else
    update public.temple_events set status = p_status, updated_at = now() where id = e.id;
  end if;
  return true;
end $$;

-- ---------- access ----------
revoke all on function public.temple_hash(text), public.temple_text_ok(text), public.temple_phone(text), public.temple_kick(),
  public.temple_new_code(), public.temple_yt_id(text), public.temple_event_json(public.temple_events, boolean),
  public.temple_web_link_svc(text), public.temple_outbox_due_svc() from public, anon, authenticated;
grant execute on function public.temple_web_link_svc(text), public.temple_outbox_due_svc() to service_role;
revoke all on function public.temple_web_claim(text), public.temple_web_signout(text), public.temple_web_browse(),
  public.temple_web_temple(uuid), public.temple_web_event(text), public.temple_web_me(text),
  public.temple_web_profile(text, text, text, text), public.temple_web_join(text, text), public.temple_web_act(text, text, text, text),
  public.temple_web_save_temple(text, uuid, text, text, text, text, text, text, double precision, double precision),
  public.temple_web_create_event(text, text, text, text, uuid, timestamptz, boolean),
  public.temple_web_set_event(text, text, text, text) from public;
grant execute on function public.temple_web_claim(text), public.temple_web_signout(text), public.temple_web_browse(),
  public.temple_web_temple(uuid), public.temple_web_event(text), public.temple_web_me(text),
  public.temple_web_profile(text, text, text, text), public.temple_web_join(text, text), public.temple_web_act(text, text, text, text),
  public.temple_web_save_temple(text, uuid, text, text, text, text, text, text, double precision, double precision),
  public.temple_web_create_event(text, text, text, text, uuid, timestamptz, boolean),
  public.temple_web_set_event(text, text, text, text) to anon, authenticated, service_role;
