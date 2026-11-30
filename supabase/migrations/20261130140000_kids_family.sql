-- Kids' Corner Family circle (owner, 30 Nov 2026): a parent goes to work, and grandpa — wherever he is — changes the child's
-- Kids' Corner from WhatsApp (typed or voice: more games, stop for today, music only, play times, today's show), asks for a
-- short report, and opens a private link that mirrors the game the child is playing (no camera, no video, no microphone).
--
-- Additive. Only for families who switch it on (with the parent's yes on the child's phone); everyone else stays on-phone.
-- What leaves the phone: game counts for today, the screen being shown (which game and question), and remote settings.
-- Never the child's name, photo, voice or anything typed by the child.
--
--   kids_devices – one row per child's phone. The phone holds a random secret; only its SHA-256 is kept here.
--   kids_family  – WhatsApp numbers the parent approved for that phone (max 5). They join with a 6-digit code that the
--                  parent shows on the child's phone (15 minutes), and the parent approves or removes them there.
--   kids_views   – private mirror links (3 hours), made by the bot for an approved family member; only SHA-256 kept.
--
-- RLS ON, no policies, no table grants: the child's phone uses kids_dev_* functions (anon, proves the secret every call),
-- the mirror page uses kids_view* (anon, proves the link token), the bot uses kids_fam_* (service role only).

create table if not exists public.kids_devices (
  id uuid primary key default gen_random_uuid(),
  secret_hash text not null check (secret_hash ~ '^[0-9a-f]{64}$'),
  settings jsonb not null default '{}'::jsonb check (pg_column_size(settings) < 2000),
  settings_rev int not null default 0,
  today jsonb not null default '{}'::jsonb check (pg_column_size(today) < 1500),
  live jsonb not null default '{}'::jsonb check (pg_column_size(live) < 3000),
  live_at timestamptz,
  cheer jsonb check (cheer is null or pg_column_size(cheer) < 300),
  seen_at timestamptz,
  pair_hash text,
  pair_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.kids_family (
  device_id uuid not null references public.kids_devices(id) on delete cascade,
  phone text not null check (phone ~ '^[0-9]{6,15}$'),
  name text check (name is null or char_length(name) between 1 and 30),
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (device_id, phone)
);
create index if not exists kids_family_phone_idx on public.kids_family (phone);

create table if not exists public.kids_views (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  device_id uuid not null references public.kids_devices(id) on delete cascade,
  phone text not null,
  until timestamptz not null
);

alter table public.kids_devices enable row level security;
alter table public.kids_family enable row level security;
alter table public.kids_views enable row level security;
revoke all on public.kids_devices, public.kids_family, public.kids_views from public, anon, authenticated;
grant select, insert, update, delete on public.kids_devices, public.kids_family, public.kids_views to service_role;

create or replace function public.kids_hash(p text) returns text
language sql immutable set search_path = public as $$ select encode(sha256(convert_to(coalesce(p, ''), 'UTF8')), 'hex') $$;

/** The device row when the secret matches, else an error. */
create or replace function public.kids_dev_check(p_id uuid, p_secret text) returns public.kids_devices
language plpgsql security definer set search_path = public as $$
declare d public.kids_devices;
begin
  if p_secret is null or char_length(p_secret) not between 32 and 80 then raise exception 'bad_secret'; end if;
  select * into d from public.kids_devices where id = p_id and secret_hash = public.kids_hash(p_secret);
  if not found then raise exception 'no_device'; end if;
  return d;
end $$;

/** Remote settings a family member may set; anything else is refused. */
create or replace function public.kids_settings_ok(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select jsonb_typeof(p) = 'object' and pg_column_size(p) < 1500
    and not exists (select 1 from jsonb_object_keys(p) k where k not in ('extra', 'extra_day', 'stop_day', 'only', 'from', 'to', 'show'))
    and (not p ? 'extra' or (jsonb_typeof(p->'extra') = 'number' and (p->>'extra')::int between 0 and 30))
    and (not p ? 'only' or p->'only' = 'null'::jsonb or p->>'only' in ('riddle', 'maths', 'draw', 'music', 'watch', 'thing'))
    and (not p ? 'from' or p->'from' = 'null'::jsonb or p->>'from' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
    and (not p ? 'to' or p->'to' = 'null'::jsonb or p->>'to' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
    and (not p ? 'show' or p->'show' = 'null'::jsonb or (char_length(p->>'show') <= 200 and p->>'show' ~ '^(https?://)?(www\.|m\.)?(youtube\.com|youtu\.be)/'))
    and (not p ? 'extra_day' or p->'extra_day' = 'null'::jsonb or p->>'extra_day' ~ '^\d{4}-\d{2}-\d{2}$')
    and (not p ? 'stop_day' or p->'stop_day' = 'null'::jsonb or p->>'stop_day' ~ '^\d{4}-\d{2}-\d{2}$')
$$;

-- ---- The child's phone (anon) -------------------------------------------------------------------------------------

create or replace function public.kids_dev_register(p_secret text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if p_secret is null or char_length(p_secret) not between 32 and 80 then raise exception 'bad_secret'; end if;
  if (select count(*) from public.kids_devices where created_at > now() - interval '1 hour') >= 300 then raise exception 'busy'; end if;
  insert into public.kids_devices (secret_hash) values (public.kids_hash(p_secret)) returning id into v;
  return v;
end $$;

/** Every few seconds while Kids' Corner is open: saves today's counts and the screen shown; returns settings + family. */
create or replace function public.kids_dev_sync(p_id uuid, p_secret text, p_today jsonb, p_live jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d public.kids_devices; v_cheer jsonb;
begin
  d := public.kids_dev_check(p_id, p_secret);
  if jsonb_typeof(coalesce(p_today, '{}')) <> 'object' or pg_column_size(coalesce(p_today, '{}')) >= 1500 then raise exception 'bad_today'; end if;
  if jsonb_typeof(coalesce(p_live, '{}')) <> 'object' or pg_column_size(coalesce(p_live, '{}')) >= 3000 then raise exception 'bad_live'; end if;
  -- A cheer is handed over once, then cleared.
  v_cheer := case when d.cheer is not null and (d.cheer->>'at')::timestamptz > now() - interval '1 minute' then d.cheer end;
  update public.kids_devices set today = coalesce(p_today, '{}'), live = coalesce(p_live, '{}'), live_at = now(), seen_at = now(), cheer = null
    where id = p_id;
  return jsonb_build_object('settings', d.settings, 'rev', d.settings_rev, 'cheer', v_cheer,
    'family', coalesce((select jsonb_agg(jsonb_build_object('phone', f.phone, 'name', f.name, 'approved', f.approved) order by f.created_at)
      from public.kids_family f where f.device_id = p_id), '[]'::jsonb));
end $$;

/** A 6-digit code for a family member to send to Bharose AI (KIDS FAMILY 123456), valid 15 minutes. */
create or replace function public.kids_dev_code(p_id uuid, p_secret text) returns text
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  perform public.kids_dev_check(p_id, p_secret);
  v := lpad((floor(random() * 1000000))::int::text, 6, '0');
  update public.kids_devices set pair_hash = public.kids_hash(v), pair_until = now() + interval '15 minutes' where id = p_id;
  return v;
end $$;

/** The parent approves or removes a family member on the child's phone. */
create or replace function public.kids_dev_family(p_id uuid, p_secret text, p_phone text, p_action text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.kids_dev_check(p_id, p_secret);
  if p_action = 'approve' then
    update public.kids_family set approved = true where device_id = p_id and phone = p_phone;
  elsif p_action = 'remove' then
    delete from public.kids_family where device_id = p_id and phone = p_phone;
    delete from public.kids_views where device_id = p_id and phone = p_phone;
  else raise exception 'bad_action'; end if;
end $$;

/** The parent clears every remote setting ("back to my settings"). */
create or replace function public.kids_dev_reset(p_id uuid, p_secret text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.kids_dev_check(p_id, p_secret);
  update public.kids_devices set settings = '{}'::jsonb, settings_rev = settings_rev + 1 where id = p_id;
end $$;

/** Switching Family circle off removes everything kept about this phone. */
create or replace function public.kids_dev_forget(p_id uuid, p_secret text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.kids_dev_check(p_id, p_secret);
  delete from public.kids_devices where id = p_id;
end $$;

-- ---- The mirror page (anon, holds a 3-hour link token) --------------------------------------------------------------

create or replace function public.kids_view(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v public.kids_views; d public.kids_devices;
begin
  select * into v from public.kids_views where token_hash = public.kids_hash(p_token) and until > now();
  if not found then raise exception 'link_expired'; end if;
  if not exists (select 1 from public.kids_family where device_id = v.device_id and phone = v.phone and approved) then raise exception 'link_expired'; end if;
  select * into d from public.kids_devices where id = v.device_id;
  return jsonb_build_object('live', d.live, 'live_at', d.live_at, 'today', d.today, 'settings', d.settings, 'until', v.until);
end $$;

create or replace function public.kids_view_cheer(p_token text, p_emoji text) returns void
language plpgsql security definer set search_path = public as $$
declare v public.kids_views;
begin
  if p_emoji not in ('👏', '❤️', '⭐', '😄', '💡') then raise exception 'bad_emoji'; end if;
  select * into v from public.kids_views where token_hash = public.kids_hash(p_token) and until > now();
  if not found or not exists (select 1 from public.kids_family where device_id = v.device_id and phone = v.phone and approved) then raise exception 'link_expired'; end if;
  update public.kids_devices set cheer = jsonb_build_object('emoji', p_emoji, 'at', now(),
    'name', (select name from public.kids_family where device_id = v.device_id and phone = v.phone)) where id = v.device_id;
end $$;

-- ---- The bot (service role) -----------------------------------------------------------------------------------------

/** KIDS FAMILY 123456 from a WhatsApp number: joins as "waiting for the parent's OK". */
create or replace function public.kids_fam_join(p_phone text, p_code text, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare d public.kids_devices;
begin
  select * into d from public.kids_devices where pair_hash = public.kids_hash(p_code) and pair_until > now() limit 1;
  if not found then return 'bad_code'; end if;
  if exists (select 1 from public.kids_family where device_id = d.id and phone = p_phone) then return 'already'; end if;
  if (select count(*) from public.kids_family where device_id = d.id) >= 5 then return 'full'; end if;
  insert into public.kids_family (device_id, phone, name) values (d.id, p_phone, nullif(left(coalesce(p_name, ''), 30), ''));
  update public.kids_devices set pair_hash = null, pair_until = null where id = d.id;
  return 'pending';
end $$;

/** The children's phones this number may look after (approved), newest seen first. */
create or replace function public.kids_fam_devices(p_phone text) returns table (device_id uuid, approved boolean, today jsonb, settings jsonb, seen_at timestamptz)
language sql security definer set search_path = public as $$
  select d.id, f.approved, d.today, d.settings, d.seen_at from public.kids_family f join public.kids_devices d on d.id = f.device_id
  where f.phone = p_phone order by d.seen_at desc nulls last limit 5
$$;

/** An approved family member changes settings (merged into the remote settings); returns the new settings. */
create or replace function public.kids_fam_set(p_phone text, p_device uuid, p_patch jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not exists (select 1 from public.kids_family where device_id = p_device and phone = p_phone and approved) then raise exception 'not_family'; end if;
  if not public.kids_settings_ok(p_patch) then raise exception 'bad_settings'; end if;
  update public.kids_devices set settings = jsonb_strip_nulls(settings || p_patch), settings_rev = settings_rev + 1
    where id = p_device returning settings into v;
  if not public.kids_settings_ok(v) then raise exception 'bad_settings'; end if;
  return v;
end $$;

/** A private mirror link for 3 hours (the bot sends https://…/kids/watch/<token>). */
create or replace function public.kids_fam_view(p_phone text, p_device uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  if not exists (select 1 from public.kids_family where device_id = p_device and phone = p_phone and approved) then raise exception 'not_family'; end if;
  delete from public.kids_views where until < now();
  if (select count(*) from public.kids_views where phone = p_phone) >= 10 then raise exception 'too_many'; end if;
  v := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/=', '-_');
  insert into public.kids_views (token_hash, device_id, phone, until) values (public.kids_hash(v), p_device, p_phone, now() + interval '3 hours');
  return v;
end $$;

revoke all on function public.kids_hash(text), public.kids_dev_check(uuid, text), public.kids_settings_ok(jsonb),
  public.kids_dev_register(text), public.kids_dev_sync(uuid, text, jsonb, jsonb), public.kids_dev_code(uuid, text),
  public.kids_dev_family(uuid, text, text, text), public.kids_dev_reset(uuid, text), public.kids_dev_forget(uuid, text),
  public.kids_view(text), public.kids_view_cheer(text, text),
  public.kids_fam_join(text, text, text), public.kids_fam_devices(text), public.kids_fam_set(text, uuid, jsonb), public.kids_fam_view(text, uuid)
  from public, anon, authenticated;
grant execute on function public.kids_dev_register(text), public.kids_dev_sync(uuid, text, jsonb, jsonb), public.kids_dev_code(uuid, text),
  public.kids_dev_family(uuid, text, text, text), public.kids_dev_reset(uuid, text), public.kids_dev_forget(uuid, text),
  public.kids_view(text), public.kids_view_cheer(text, text) to anon, authenticated;
grant execute on function public.kids_fam_join(text, text, text), public.kids_fam_devices(text), public.kids_fam_set(text, uuid, jsonb),
  public.kids_fam_view(text, uuid), public.kids_settings_ok(jsonb) to service_role;
