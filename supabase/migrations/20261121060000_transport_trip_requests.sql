-- Transport trip requests (owner, 21 Nov 2026: a village patient SAYS the village they are going to; the app takes their
-- location and shows it on the page so an auto driver can find them). Signed-in only. A request is visible to every
-- signed-in user for at most 2 hours, then disappears. The passenger chooses to share the location; it is rounded to
-- about 10 m. The phone number is optional and only what the passenger typed.
create table if not exists public.transport_trip_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  to_place text not null check (length(btrim(to_place)) between 2 and 60),
  lat numeric(8,4) not null check (lat between 6 and 38),
  lng numeric(8,4) not null check (lng between 68 and 98),
  phone text check (phone is null or phone ~ '^\+?[0-9 \-]{6,20}$'),
  status text not null default 'open' check (status in ('open', 'taken', 'cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 hours' check (expires_at <= created_at + interval '2 hours')
);
create index if not exists transport_trip_requests_open on public.transport_trip_requests (expires_at) where status = 'open';
alter table public.transport_trip_requests enable row level security;
revoke all on public.transport_trip_requests from public, anon, authenticated;
grant select, insert on public.transport_trip_requests to authenticated;
grant update (status) on public.transport_trip_requests to authenticated;

drop policy if exists ttr_read on public.transport_trip_requests;
create policy ttr_read on public.transport_trip_requests for select to authenticated
  using (user_id = auth.uid() or (status = 'open' and expires_at > now()));
drop policy if exists ttr_insert on public.transport_trip_requests;
create policy ttr_insert on public.transport_trip_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'open');
drop policy if exists ttr_own_update on public.transport_trip_requests;
create policy ttr_own_update on public.transport_trip_requests for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and status in ('taken', 'cancelled'));

-- At most 2 open requests per person (stops spam).
create or replace function public.ttr_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.transport_trip_requests
       where user_id = new.user_id and status = 'open' and expires_at > now()) >= 2 then
    raise exception 'too_many_open';
  end if;
  return new;
end $$;
drop trigger if exists ttr_limit on public.transport_trip_requests;
create trigger ttr_limit before insert on public.transport_trip_requests for each row execute function public.ttr_limit();
revoke all on function public.ttr_limit() from public, anon, authenticated;
