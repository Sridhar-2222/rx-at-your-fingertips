-- Karimnagar Auto without sign-in (owner, 21 Nov 2026: "Everyone is illiterate, most of them at least" — email codes
-- and passwords do not work). The phone keeps a long random key of its own (never shown); the database keeps only its
-- SHA-256. Everything goes through the functions below, which anyone with the app may call. The tables keep their
-- signed-in rules; visitors get no direct access to them.
alter table public.transport_trip_requests alter column user_id drop not null;
alter table public.transport_trip_requests add column if not exists device_hash text;
alter table public.transport_driver_announcements alter column user_id drop not null;
alter table public.transport_driver_announcements add column if not exists device_hash text;
create index if not exists transport_trip_requests_device on public.transport_trip_requests (device_hash) where device_hash is not null;
create index if not exists transport_driver_announcements_device on public.transport_driver_announcements (device_hash) where device_hash is not null;

create or replace function public.ka_device(p_key text) returns text language plpgsql immutable as $$
begin
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' then raise exception 'bad_device'; end if;
  return encode(sha256(convert_to(p_key, 'UTF8')), 'hex');
end $$;

-- Passengers waiting (open, unexpired). `mine` marks this phone's own.
create or replace function public.ka_trips(p_key text)
returns table (id uuid, to_place text, lat numeric, lng numeric, phone text, created_at timestamptz, located_at timestamptz, expires_at timestamptz, mine boolean)
language sql stable security definer set search_path = public as $$
  select r.id, r.to_place, r.lat, r.lng, r.phone, r.created_at, r.located_at, r.expires_at,
         coalesce(r.device_hash = public.ka_device(p_key), false)
    from public.transport_trip_requests r
   where r.status = 'open' and r.expires_at > now()
   order by r.created_at desc limit 300;
$$;

create or replace function public.ka_post_trip(p_key text, p_to text, p_lat numeric, p_lng numeric, p_phone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare d text := public.ka_device(p_key); new_id uuid;
begin
  if (select count(*) from public.transport_trip_requests where device_hash = d and status = 'open' and expires_at > now()) >= 2 then
    raise exception 'too_many_open';
  end if;
  if (select count(*) from public.transport_trip_requests where created_at > now() - interval '1 minute') >= 60 then
    raise exception 'busy';
  end if;
  insert into public.transport_trip_requests (user_id, device_hash, to_place, lat, lng, phone)
  values (null, d, btrim(p_to), round(p_lat, 4), round(p_lng, 4), nullif(btrim(p_phone), ''))
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.ka_move_trip(p_key text, p_id uuid, p_lat numeric, p_lng numeric)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_lat is null or p_lng is null or p_lat not between 6 and 38 or p_lng not between 68 and 98 then raise exception 'bad_location'; end if;
  update public.transport_trip_requests set lat = round(p_lat, 4), lng = round(p_lng, 4), located_at = now()
   where id = p_id and device_hash = public.ka_device(p_key) and status = 'open' and expires_at > now()
     and located_at <= now() - interval '10 seconds';
  get diagnostics n = row_count;
  return n > 0;
end $$;

create or replace function public.ka_cancel_trip(p_key text, p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.transport_trip_requests set status = 'cancelled'
   where id = p_id and device_hash = public.ka_device(p_key) and status = 'open';
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- Driver announcements, from 30 minutes ago on, soonest first.
create or replace function public.ka_announcements(p_key text)
returns table (id uuid, from_place text, to_place text, leaves_at timestamptz, phone text, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = public as $$
  select a.id, a.from_place, a.to_place, a.leaves_at, a.phone, a.created_at,
         coalesce(a.device_hash = public.ka_device(p_key), false)
    from public.transport_driver_announcements a
   where a.status = 'open' and a.leaves_at > now() - interval '30 minutes'
   order by a.leaves_at asc limit 300;
$$;

create or replace function public.ka_announce(p_key text, p_from text, p_to text, p_leaves_at timestamptz, p_phone text)
returns uuid language plpgsql security definer set search_path = public as $$
declare d text := public.ka_device(p_key); new_id uuid;
begin
  if (select count(*) from public.transport_driver_announcements
       where device_hash = d and status = 'open' and leaves_at > now() - interval '30 minutes') >= 3 then
    raise exception 'too_many_open';
  end if;
  if (select count(*) from public.transport_driver_announcements where created_at > now() - interval '1 minute') >= 60 then
    raise exception 'busy';
  end if;
  insert into public.transport_driver_announcements (user_id, device_hash, from_place, to_place, leaves_at, phone)
  values (null, d, btrim(p_from), btrim(p_to), p_leaves_at, nullif(btrim(p_phone), ''))
  returning id into new_id;
  return new_id;
end $$;

create or replace function public.ka_cancel_announcement(p_key text, p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.transport_driver_announcements set status = 'cancelled'
   where id = p_id and device_hash = public.ka_device(p_key) and status = 'open';
  get diagnostics n = row_count;
  return n > 0;
end $$;

revoke all on function public.ka_device(text) from public, anon, authenticated;
revoke all on function public.ka_trips(text), public.ka_post_trip(text, text, numeric, numeric, text),
  public.ka_move_trip(text, uuid, numeric, numeric), public.ka_cancel_trip(text, uuid),
  public.ka_announcements(text), public.ka_announce(text, text, text, timestamptz, text),
  public.ka_cancel_announcement(text, uuid) from public;
grant execute on function public.ka_trips(text), public.ka_post_trip(text, text, numeric, numeric, text),
  public.ka_move_trip(text, uuid, numeric, numeric), public.ka_cancel_trip(text, uuid),
  public.ka_announcements(text), public.ka_announce(text, text, text, timestamptz, text),
  public.ka_cancel_announcement(text, uuid) to anon, authenticated;
