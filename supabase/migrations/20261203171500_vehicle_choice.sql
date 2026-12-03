-- Vehicle choice (owner, 3 Dec 2026): a passenger picks car, auto or bike; a driver sets which vehicle they drive; a ride
-- is offered only to drivers of the chosen vehicle. ADDITIVE ONLY: two new columns with default 'auto' (every existing
-- driver and ride stays "auto", so behaviour today is unchanged), two new service-role functions, and the two driver
-- search functions get one extra condition. Nothing is dropped or deleted. No payments, no new service.
-- ROLLBACK (run in this order):
--   alter table public.drivers drop column if exists vehicle;
--   alter table public.ride_requests drop column if exists vehicle;
--   drop function if exists public.set_ride_vehicle_svc(uuid, text);
--   drop function if exists public.set_driver_vehicle_svc(text, text);
--   then re-create start_search_svc and ka_wa_search_svc from migrations before this one (remove "and d.vehicle = r.vehicle").
alter table public.drivers add column if not exists vehicle text not null default 'auto';
alter table public.ride_requests add column if not exists vehicle text not null default 'auto';
alter table public.drivers drop constraint if exists drivers_vehicle_check;
alter table public.drivers add constraint drivers_vehicle_check check (vehicle in ('auto', 'car', 'bike'));
alter table public.ride_requests drop constraint if exists ride_requests_vehicle_check;
alter table public.ride_requests add constraint ride_requests_vehicle_check check (vehicle in ('auto', 'car', 'bike'));

-- Passenger side: set the vehicle on a ride that is still waiting for the pickup point.
create or replace function public.set_ride_vehicle_svc(p_ride_id uuid, p_vehicle text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if p_vehicle not in ('auto', 'car', 'bike') then raise exception 'bad vehicle'; end if;
  update ride_requests set vehicle = p_vehicle where id = p_ride_id and status = 'AWAITING_LOCATION';
end $$;

-- Driver side: a driver sets the vehicle they drive (by their own WhatsApp number).
create or replace function public.set_driver_vehicle_svc(p_phone text, p_vehicle text)
returns boolean language plpgsql security definer set search_path to 'public' as $$
declare n integer;
begin
  if p_vehicle not in ('auto', 'car', 'bike') then raise exception 'bad vehicle'; end if;
  update drivers set vehicle = p_vehicle where phone = p_phone and active;
  get diagnostics n = row_count;
  return n > 0;
end $$;

revoke all on function public.set_ride_vehicle_svc(uuid, text) from public, anon, authenticated;
revoke all on function public.set_driver_vehicle_svc(text, text) from public, anon, authenticated;
grant execute on function public.set_ride_vehicle_svc(uuid, text) to service_role;
grant execute on function public.set_driver_vehicle_svc(text, text) to service_role;

-- Search: same as before plus "and d.vehicle = r.vehicle".
CREATE OR REPLACE FUNCTION public.start_search_svc(p_ride_id uuid, p_lat double precision, p_lng double precision)
 RETURNS TABLE(driver_id uuid, driver_name text, driver_phone text, push_token text, distance_km numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
#variable_conflict use_column
declare
  s   dispatch_settings;
  r   ride_requests;
  pt  geography := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;
  n   integer := 0;
  rad integer;
begin
  select * into s from dispatch_settings;
  select * into r from ride_requests where id = p_ride_id for update;
  if r.id is null or r.status <> 'AWAITING_LOCATION' then
    return;
  end if;

  update ride_requests
     set pickup_location   = pt,
         status            = 'SEARCHING',
         search_started_at = now(),
         expires_at        = now() + make_interval(secs => s.search_window_seconds)
   where id = p_ride_id
  returning * into r;

  foreach rad in array array(select distinct x from unnest(array[1000, 3000, s.search_radius_m]) x
                              where x <= s.search_radius_m order by x) loop
    insert into driver_pings (ride_id, driver_id, distance_km, destination_name, expires_at)
    select r.id, d.id, round((ST_Distance(d.last_location, pt) / 1000)::numeric, 2),
           r.destination_name, r.expires_at
      from drivers d
     where d.active
       and d.vehicle = r.vehicle
       and d.status = 'AVAILABLE' and (not d.is_test or exists (select 1 from public.auto_test_phones t where t.phone = r.passenger_phone))
       and d.last_location is not null
       and (d.last_ping_at > now() - make_interval(secs => s.gps_fresh_seconds)
            or d.wa_online_until > now())
       and ST_DWithin(d.last_location, pt, rad)
     order by ST_Distance(d.last_location, pt)
     limit s.max_drivers_pinged;
    get diagnostics n = row_count;
    exit when n > 0;
  end loop;

  if n = 0 then
    update ride_requests set status = 'NO_AUTO', closed_at = now(), cancel_reason = 'no_driver_in_radius'
     where id = p_ride_id;
    return;
  end if;

  if s.wa_accept_seconds > s.search_window_seconds and exists (
       select 1 from driver_pings p join drivers d on d.id = p.driver_id
        where p.ride_id = p_ride_id and d.wa_online_until > now()) then
    update ride_requests set expires_at = now() + make_interval(secs => s.wa_accept_seconds) where id = p_ride_id
    returning * into r;
    update driver_pings set expires_at = r.expires_at where ride_id = p_ride_id;
  end if;

  return query
    select d.id, d.name, d.phone, d.push_token, p.distance_km
      from driver_pings p join drivers d on d.id = p.driver_id
     where p.ride_id = p_ride_id
     order by p.distance_km;
end $function$;

CREATE OR REPLACE FUNCTION public.ka_wa_search_svc(p_ride_id uuid)
 RETURNS TABLE(driver_phone text, driver_name text, distance_km numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
#variable_conflict use_column
declare s dispatch_settings; r ride_requests; n integer; has_pin boolean;
begin
  select * into s from dispatch_settings;
  select * into r from ride_requests where id = p_ride_id for update;
  if r.id is null or r.status <> 'AWAITING_LOCATION' then return; end if;
  if r.pickup_location is null and coalesce(btrim(r.village), '') = '' then return; end if;
  has_pin := r.pickup_location is not null;
  update ride_requests set status = 'SEARCHING', search_started_at = now(),
         expires_at = now() + make_interval(secs => s.wa_search_window_seconds)
   where id = p_ride_id returning * into r;
  if has_pin then
    insert into driver_pings (ride_id, driver_id, distance_km, destination_name, expires_at)
    select r.id, d.id, round((ST_Distance(d.last_location, r.pickup_location) / 1000)::numeric, 2), r.village, r.expires_at
      from drivers d
     where d.active and d.vehicle = r.vehicle and d.status = 'AVAILABLE' and (not d.is_test or exists (select 1 from public.auto_test_phones t where t.phone = r.passenger_phone)) and d.phone is distinct from r.passenger_phone
       and (d.last_ping_at > now() - make_interval(secs => s.gps_fresh_seconds)
            or d.wa_loc_at > now() - make_interval(mins => s.wa_loc_fresh_minutes))
       and ST_DWithin(d.last_location, r.pickup_location, s.search_radius_m)
     order by ST_Distance(d.last_location, r.pickup_location)
     limit s.max_drivers_pinged;
  else
    -- No GPS pin: the passenger named their place in words instead. There is no coordinate to measure distance
    -- from, so every available, recently-located driver is alerted (freshest location first) and shown the
    -- place name; the driver (who knows the area) decides whether to accept.
    insert into driver_pings (ride_id, driver_id, distance_km, destination_name, expires_at)
    select r.id, d.id, null, r.village, r.expires_at
      from drivers d
     where d.active and d.vehicle = r.vehicle and d.status = 'AVAILABLE' and (not d.is_test or exists (select 1 from public.auto_test_phones t where t.phone = r.passenger_phone)) and d.phone is distinct from r.passenger_phone
       and (d.last_ping_at > now() - make_interval(secs => s.gps_fresh_seconds)
            or d.wa_loc_at > now() - make_interval(mins => s.wa_loc_fresh_minutes))
     order by greatest(d.last_ping_at, d.wa_loc_at) desc
     limit s.max_drivers_pinged;
  end if;
  get diagnostics n = row_count;
  if n = 0 then
    update ride_requests set status = 'NO_AUTO', closed_at = now(), cancel_reason = 'no_driver_in_radius' where id = p_ride_id;
    return;
  end if;
  return query select d.phone, coalesce(d.name_te, d.name), p.distance_km
    from driver_pings p join drivers d on d.id = p.driver_id where p.ride_id = p_ride_id order by p.distance_km nulls last;
end $function$;
