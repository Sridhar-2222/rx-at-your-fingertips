-- Karimnagar Auto, follow-up after a live ride test (owner, 28 Nov 2026): "once the request is put forth by
-- passenger, live location has to be switched on... places which are not suggested by board cannot be used."
-- v25.1 (whatsapp/smooth-responder-v25/autos.ts): the bot now asks ONCE for pickup and accepts a location pin,
-- any typed place name, or a voice note as enough to start the search — never only the 6 suggested places.
-- A typed/heard place name (public.ride_requests.village, already free text, unrestricted) has no coordinates
-- of its own, so ka_wa_search_svc could never dispatch from it before this change (it required pickup_location).
-- This migration only widens ka_wa_search_svc: when there is no pin yet but a village/place IS set, every
-- AVAILABLE driver with a fresh GPS/WhatsApp location is alerted (bounded by max_drivers_pinged, freshest-first,
-- no distance filter — there is no coordinate to filter by), carrying the typed place name so the driver (who
-- knows the area) judges it themselves. Nothing else changes: with a pin, dispatch is exactly as before
-- (nearest first, within search_radius_m). No fares, no new columns, no new tables.

-- A text-only pickup (no GPS pin) has no real distance to report; driver_pings.distance_km must allow null for
-- that case. Every reader already treats it as optional JSON (auto_driver_poll, driver_open_ping_self pass it
-- straight through; this bot's own offerFor() already renders no distance line when km is null) — but the
-- separate driver Android app (fingertip-auto-dispatch) should be checked to make sure it shows "distance
-- unknown" rather than crashing on a missing/null value before this ships.
alter table public.driver_pings alter column distance_km drop not null;

create or replace function public.ka_wa_search_svc(p_ride_id uuid)
 returns table(driver_phone text, driver_name text, distance_km numeric)
 language plpgsql security definer set search_path to 'public', 'extensions' as $$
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
     where d.active and d.status = 'AVAILABLE' and d.phone is distinct from r.passenger_phone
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
     where d.active and d.status = 'AVAILABLE' and d.phone is distinct from r.passenger_phone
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
end $$;

revoke all on function public.ka_wa_search_svc(uuid) from public, anon, authenticated;
grant execute on function public.ka_wa_search_svc(uuid) to service_role;
