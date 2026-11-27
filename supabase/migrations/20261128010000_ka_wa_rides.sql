-- Karimnagar Auto: the whole ride inside WhatsApp (bot v25, whatsapp/smooth-responder-v25/autos.ts).
-- Owner, 28 Nov 2026: passenger and driver both use only the bot (+91 78424 49808) with buttons; web/app optional.
-- Additive only: new columns, new service-role functions (ka_wa_*), one new setting, and auto_wa_event learns ARRIVED.
-- The auto app keeps working unchanged (start_search_svc, accept/decline/complete, the PIN start in the app).
-- No fares anywhere in these functions.

alter table public.ride_requests add column if not exists village text;
alter table public.ride_requests add column if not exists arrived_at timestamptz;
alter table public.drivers add column if not exists wa_loc_at timestamptz;
alter table public.dispatch_settings add column if not exists wa_search_window_seconds integer not null default 180;
alter table public.dispatch_settings add column if not exists wa_loc_fresh_minutes integer not null default 480;

-- Ride news events: ARRIVED sits between CONFIRMED and STARTED (only WhatsApp drivers set arrived_at).
create or replace function public.auto_wa_event(r ride_requests)
 returns text language sql immutable as $$
  select case
    when r.status = 'CONFIRMED' and r.started_at is null and r.arrived_at is not null then 'ARRIVED'
    when r.status = 'CONFIRMED' and r.started_at is null then 'CONFIRMED'
    when r.status = 'CONFIRMED' then 'STARTED'
    when r.status = 'COMPLETED' then 'COMPLETED'
    when r.status = 'NO_AUTO' and coalesce(r.cancel_reason, '') <> 'no_driver_in_radius' then 'NO_AUTO'
    when r.status = 'CANCELLED' and coalesce(r.cancel_reason, '') not in ('passenger', 'superseded', 'no_location') then 'CANCELLED'
  end
$$;

-- Ride as the bot sees it (no PIN, no token).
create or replace function public.ka_wa_ride_json(r ride_requests)
 returns jsonb language sql stable security definer set search_path to 'public', 'extensions' as $$
  select case when r.id is null then null else jsonb_build_object(
    'id', r.id, 'status', r.status, 'passenger_phone', r.passenger_phone, 'village', r.village,
    'has_pin', r.pickup_location is not null,
    'lat', case when r.pickup_location is null then null else ST_Y(r.pickup_location::geometry) end,
    'lng', case when r.pickup_location is null then null else ST_X(r.pickup_location::geometry) end,
    'arrived', r.arrived_at is not null, 'started', r.started_at is not null,
    'driver_phone', d.phone, 'driver_name', coalesce(d.name_te, d.name), 'auto_number', d.auto_number) end
  from (select 1) x left join drivers d on d.id = r.assigned_driver_id
$$;

-- The driver with this WhatsApp number (active), with their current ride.
create or replace function public.ka_wa_driver_svc(p_phone text)
 returns jsonb language plpgsql stable security definer set search_path to 'public', 'extensions' as $$
declare d drivers; r ride_requests;
begin
  select * into d from drivers where phone = auto_norm_phone(p_phone) and active limit 1;
  if d.id is null then return null; end if;
  select * into r from ride_requests where assigned_driver_id = d.id and status = 'CONFIRMED' order by confirmed_at desc limit 1;
  return jsonb_build_object('id', d.id, 'name', coalesce(d.name_te, d.name), 'status', d.status,
    'has_loc', d.last_location is not null, 'ride', ka_wa_ride_json(r));
end $$;

-- Go online / offline. A BUSY driver stays BUSY (one ride at a time).
create or replace function public.ka_wa_duty_svc(p_phone text, p_on boolean)
 returns text language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare st text;
begin
  update drivers set status = case when p_on then 'AVAILABLE' else 'OFFLINE' end
   where phone = auto_norm_phone(p_phone) and active and status <> 'BUSY' returning status into st;
  return coalesce(st, (select status from drivers where phone = auto_norm_phone(p_phone) and active limit 1));
end $$;

-- A driver's shared WhatsApp location (fresh for wa_loc_fresh_minutes, as a WhatsApp pin is not a live GPS beat).
create or replace function public.ka_wa_driver_loc_svc(p_phone text, p_lat double precision, p_lng double precision)
 returns boolean language plpgsql security definer set search_path to 'public', 'extensions' as $$
begin
  if p_lat not between -90 and 90 or p_lng not between -180 and 180 then return false; end if;
  update drivers set last_location = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography, last_ping_at = now(), wa_loc_at = now()
   where phone = auto_norm_phone(p_phone) and active;
  return found;
end $$;

-- The passenger's active ride (waiting for details, searching, or confirmed), or null.
create or replace function public.ka_wa_my_ride_svc(p_phone text)
 returns jsonb language sql stable security definer set search_path to 'public', 'extensions' as $$
  select ka_wa_ride_json(r) from ride_requests r
   where r.passenger_phone = p_phone and r.status in ('AWAITING_LOCATION','SEARCHING','CONFIRMED')
     and r.created_at > now() - interval '3 hours'
   order by r.created_at desc limit 1
$$;

-- Book: one active ride per passenger. Returns {ride, existing}.
create or replace function public.ka_wa_book_svc(p_phone text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare cur jsonb := ka_wa_my_ride_svc(p_phone); r ride_requests;
begin
  if cur is not null and cur->>'status' <> 'AWAITING_LOCATION' then return jsonb_build_object('ride', cur, 'existing', true); end if;
  if cur is not null then return jsonb_build_object('ride', cur, 'existing', false); end if;
  r := auto_wa_book_svc(p_phone, null, null);
  return jsonb_build_object('ride', ka_wa_ride_json(r), 'existing', false);
end $$;

-- Pickup details for a waiting ride: the location pin and/or the village name (either order).
create or replace function public.ka_wa_pickup_svc(p_ride_id uuid, p_lat double precision, p_lng double precision, p_village text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare r ride_requests;
begin
  update ride_requests set
    pickup_location = case when p_lat between -90 and 90 and p_lng between -180 and 180
                           then ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography else pickup_location end,
    village = coalesce(nullif(left(btrim(p_village), 60), ''), village)
   where id = p_ride_id and status = 'AWAITING_LOCATION' returning * into r;
  return ka_wa_ride_json(r);
end $$;

-- Search: the nearest online drivers (app GPS beat, or a WhatsApp location shared within wa_loc_fresh_minutes).
-- The ride waits wa_search_window_seconds (3 min) for an Accept; expire_due_rides_svc then closes it as NO_AUTO.
create or replace function public.ka_wa_search_svc(p_ride_id uuid)
 returns table(driver_phone text, driver_name text, distance_km numeric)
 language plpgsql security definer set search_path to 'public', 'extensions' as $$
#variable_conflict use_column
declare s dispatch_settings; r ride_requests; n integer;
begin
  select * into s from dispatch_settings;
  select * into r from ride_requests where id = p_ride_id for update;
  if r.id is null or r.status <> 'AWAITING_LOCATION' or r.pickup_location is null then return; end if;
  update ride_requests set status = 'SEARCHING', search_started_at = now(),
         expires_at = now() + make_interval(secs => s.wa_search_window_seconds)
   where id = p_ride_id returning * into r;
  insert into driver_pings (ride_id, driver_id, distance_km, destination_name, expires_at)
  select r.id, d.id, round((ST_Distance(d.last_location, r.pickup_location) / 1000)::numeric, 2), r.village, r.expires_at
    from drivers d
   where d.active and d.status = 'AVAILABLE' and d.phone is distinct from r.passenger_phone
     and (d.last_ping_at > now() - make_interval(secs => s.gps_fresh_seconds)
          or d.wa_loc_at > now() - make_interval(mins => s.wa_loc_fresh_minutes))
     and ST_DWithin(d.last_location, r.pickup_location, s.search_radius_m)
   order by ST_Distance(d.last_location, r.pickup_location)
   limit s.max_drivers_pinged;
  get diagnostics n = row_count;
  if n = 0 then
    update ride_requests set status = 'NO_AUTO', closed_at = now(), cancel_reason = 'no_driver_in_radius' where id = p_ride_id;
    return;
  end if;
  return query select d.phone, coalesce(d.name_te, d.name), p.distance_km
    from driver_pings p join drivers d on d.id = p.driver_id where p.ride_id = p_ride_id order by p.distance_km;
end $$;

-- Try again after no auto: a new ride with the same pin and village (last 2 hours).
create or replace function public.ka_wa_retry_svc(p_phone text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare old ride_requests; r ride_requests;
begin
  if ka_wa_my_ride_svc(p_phone) is not null then return null; end if;
  select * into old from ride_requests where passenger_phone = p_phone and status = 'NO_AUTO'
     and pickup_location is not null and created_at > now() - interval '2 hours' order by created_at desc limit 1;
  if old.id is null then return null; end if;
  r := auto_wa_book_svc(p_phone, null, null);
  update ride_requests set pickup_location = old.pickup_location, village = old.village where id = r.id returning * into r;
  return ka_wa_ride_json(r);
end $$;

-- Accept from WhatsApp. First Accept wins (accept_ride_svc locks the ride); returns the others to tell "Ride taken".
create or replace function public.ka_wa_accept_svc(p_phone text, p_ride_id uuid)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare d drivers; a jsonb; r ride_requests;
begin
  select * into d from drivers where phone = auto_norm_phone(p_phone) and active limit 1;
  if d.id is null then return jsonb_build_object('ok', false, 'reason', 'not_driver'); end if;
  a := accept_ride_svc(p_ride_id, d.id);
  if not coalesce((a->>'ok')::boolean, false) then return jsonb_build_object('ok', false, 'reason', a->>'reason'); end if;
  update ride_requests set wa_told = 'CONFIRMED' where id = p_ride_id returning * into r;
  return jsonb_build_object('ok', true, 'ride', ka_wa_ride_json(r), 'driver_phone', d.phone,
    'others', coalesce((select jsonb_agg(x.phone) from drivers x
                         where x.id in (select (jsonb_array_elements_text(a->'other_driver_ids'))::uuid) and x.phone is not null), '[]'::jsonb));
end $$;

-- Skip from WhatsApp. When nobody is left, the ride closes (all_declined) and the timer tells the passenger.
create or replace function public.ka_wa_skip_svc(p_phone text, p_ride_id uuid)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare d drivers;
begin
  select * into d from drivers where phone = auto_norm_phone(p_phone) and active limit 1;
  if d.id is null then return jsonb_build_object('ok', false, 'reason', 'not_driver'); end if;
  return jsonb_build_object('ok', true) || decline_ride_svc(p_ride_id, d.id);
end $$;

-- Driver buttons on their own confirmed ride: arrived → start → done. Each marks wa_told so news is not sent twice.
create or replace function public.ka_wa_step_svc(p_phone text, p_ride_id uuid, p_step text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare d drivers; r ride_requests;
begin
  select * into d from drivers where phone = auto_norm_phone(p_phone) and active limit 1;
  if d.id is null then return jsonb_build_object('ok', false, 'reason', 'not_driver'); end if;
  select * into r from ride_requests where id = p_ride_id and assigned_driver_id = d.id and status = 'CONFIRMED' for update;
  if r.id is null then return jsonb_build_object('ok', false, 'reason', 'not_your_ride'); end if;
  if p_step = 'arrived' then
    if r.started_at is not null then return jsonb_build_object('ok', false, 'reason', 'started'); end if;
    update ride_requests set arrived_at = coalesce(arrived_at, now()), wa_told = 'ARRIVED' where id = r.id returning * into r;
  elsif p_step = 'start' then
    if r.started_at is not null then return jsonb_build_object('ok', false, 'reason', 'started'); end if;
    update ride_requests set arrived_at = coalesce(arrived_at, now()), started_at = now(), wa_told = 'STARTED' where id = r.id returning * into r;
  elsif p_step = 'done' then
    if r.started_at is null then return jsonb_build_object('ok', false, 'reason', 'not_started'); end if;
    if not complete_ride_svc(r.id, d.id) then return jsonb_build_object('ok', false, 'reason', 'not_your_ride'); end if;
    update ride_requests set wa_told = 'COMPLETED' where id = r.id returning * into r;
  else
    return jsonb_build_object('ok', false, 'reason', 'bad_step');
  end if;
  return jsonb_build_object('ok', true, 'ride', ka_wa_ride_json(r));
end $$;

-- Passenger cancel: allowed until the ride starts. Returns the driver's number to tell them.
create or replace function public.ka_wa_cancel_svc(p_phone text)
 returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $$
declare r ride_requests; c jsonb;
begin
  select * into r from ride_requests where passenger_phone = p_phone and status in ('AWAITING_LOCATION','SEARCHING','CONFIRMED')
     and created_at > now() - interval '3 hours' order by created_at desc limit 1;
  if r.id is null then return jsonb_build_object('ok', false, 'reason', 'none'); end if;
  if r.started_at is not null then return jsonb_build_object('ok', false, 'reason', 'started'); end if;
  c := cancel_ride_by_token_svc(r.access_token);
  return jsonb_build_object('ok', coalesce((c->>'ok')::boolean, false), 'driver_phone', c->>'driver_phone');
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'ka_wa_ride_json(ride_requests)', 'ka_wa_driver_svc(text)', 'ka_wa_duty_svc(text,boolean)',
    'ka_wa_driver_loc_svc(text,double precision,double precision)', 'ka_wa_my_ride_svc(text)', 'ka_wa_book_svc(text)',
    'ka_wa_pickup_svc(uuid,double precision,double precision,text)', 'ka_wa_search_svc(uuid)', 'ka_wa_retry_svc(text)',
    'ka_wa_accept_svc(text,uuid)', 'ka_wa_skip_svc(text,uuid)', 'ka_wa_step_svc(text,uuid,text)', 'ka_wa_cancel_svc(text)']
  loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
