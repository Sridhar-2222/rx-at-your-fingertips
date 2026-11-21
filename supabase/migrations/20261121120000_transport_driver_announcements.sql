-- Driver trip announcements (owner, 21 Nov 2026: "let the driver announce the time he is starting from a point and the
-- place he is going to reach; all those sentences should be available in the app"). Karimnagar Auto shows them on one
-- page that reads them aloud in a loop. Signed-in only. An announcement shows until 30 minutes after its start time.
create table if not exists public.transport_driver_announcements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  from_place text not null check (length(btrim(from_place)) between 2 and 60),
  to_place text not null check (length(btrim(to_place)) between 2 and 60),
  leaves_at timestamptz not null,
  phone text check (phone is null or phone ~ '^\+?[0-9 \-]{6,20}$'),
  status text not null default 'open' check (status in ('open', 'cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists transport_driver_announcements_open on public.transport_driver_announcements (leaves_at) where status = 'open';
alter table public.transport_driver_announcements enable row level security;
revoke all on public.transport_driver_announcements from public, anon, authenticated;
grant select, insert on public.transport_driver_announcements to authenticated;
grant update (status) on public.transport_driver_announcements to authenticated;

drop policy if exists tda_read on public.transport_driver_announcements;
create policy tda_read on public.transport_driver_announcements for select to authenticated
  using (user_id = auth.uid() or (status = 'open' and leaves_at > now() - interval '30 minutes'));
drop policy if exists tda_insert on public.transport_driver_announcements;
create policy tda_insert on public.transport_driver_announcements for insert to authenticated
  with check (user_id = auth.uid() and status = 'open');
drop policy if exists tda_own_update on public.transport_driver_announcements;
create policy tda_own_update on public.transport_driver_announcements for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and status = 'cancelled');

-- Start time between 10 minutes ago and 24 hours ahead; at most 3 open announcements per driver (stops spam).
create or replace function public.tda_check() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.leaves_at < now() - interval '10 minutes' or new.leaves_at > now() + interval '24 hours' then
    raise exception 'bad_time';
  end if;
  if (select count(*) from public.transport_driver_announcements
       where user_id = new.user_id and status = 'open' and leaves_at > now() - interval '30 minutes') >= 3 then
    raise exception 'too_many_open';
  end if;
  return new;
end $$;
drop trigger if exists tda_check on public.transport_driver_announcements;
create trigger tda_check before insert on public.transport_driver_announcements for each row execute function public.tda_check();
revoke all on function public.tda_check() from public, anon, authenticated;
