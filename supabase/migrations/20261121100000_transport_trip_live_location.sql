-- Live location for trip requests (owner, 21 Nov 2026: "enable live location"). While the passenger keeps the app open,
-- their phone moves the pin so the auto driver finds them. Only the passenger's own OPEN, unexpired request; only
-- lat/lng (rounded to about 10 m) and the time; at most one move per 10 seconds. Nothing else about the row can change.
alter table public.transport_trip_requests add column if not exists located_at timestamptz not null default now();

create or replace function public.ttr_move(p_id uuid, p_lat numeric, p_lng numeric) returns boolean
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if p_lat is null or p_lng is null or p_lat not between 6 and 38 or p_lng not between 68 and 98 then
    raise exception 'bad_location';
  end if;
  update public.transport_trip_requests
     set lat = round(p_lat, 4), lng = round(p_lng, 4), located_at = now()
   where id = p_id and user_id = auth.uid() and status = 'open' and expires_at > now()
     and located_at <= now() - interval '10 seconds';
  get diagnostics n = row_count;
  return n > 0;
end $$;
revoke all on function public.ttr_move(uuid, numeric, numeric) from public, anon, authenticated;
grant execute on function public.ttr_move(uuid, numeric, numeric) to authenticated;
