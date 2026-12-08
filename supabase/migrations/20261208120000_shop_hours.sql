-- Shop open / closed status (owner, 8 Dec 2026: "approve shop status", the one circle feature built before the
-- one-loop target because it serves "ask before you go"). A chemist sets opening hours once and can mark the shop
-- "closed now" or "open now" for a while (power cut, lunch, festival). A customer joined to that shop sees
-- "Open now · closes 10 pm". Only the shop's members and its actively joined customers can read it. No medicine or
-- patient data. Additive: one new table, four functions.
-- Rollback:
--   drop function if exists public.set_shop_hours(uuid, boolean, time, time, smallint[]), public.set_shop_now(uuid, text, integer),
--     public.get_shop_hours(uuid), public.my_shops_hours();
--   drop table if exists public.shop_hours;

create table public.shop_hours (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  open_24x7 boolean not null default false,
  opens time,
  closes time,
  closed_days smallint[] not null default '{}',
  now_state text check (now_state in ('open', 'closed')),
  now_until timestamptz,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  constraint shop_hours_pair check ((opens is null) = (closes is null) and (opens is null or opens <> closes)),
  constraint shop_hours_days check (closed_days <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[] and cardinality(closed_days) <= 6),
  constraint shop_hours_now check ((now_state is null) = (now_until is null))
);
alter table public.shop_hours enable row level security;
revoke all on public.shop_hours from anon, authenticated;
grant all on public.shop_hours to service_role;

-- Owner/admin of a chemist shop sets the regular hours. 24x7 clears opening/closing times.
create or replace function public.set_shop_hours(p_business uuid, p_open_24x7 boolean, p_opens time, p_closes time,
  p_closed_days smallint[])
returns void language plpgsql security definer set search_path = public as $$
declare d smallint[];
begin
  if auth.uid() is null or not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.businesses where id = p_business and kind = 'chemist') then raise exception 'not_chemist'; end if;
  select coalesce(array_agg(distinct x order by x), '{}') into d from unnest(coalesce(p_closed_days, '{}')) x;
  if not (d <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]) or cardinality(d) > 6 then raise exception 'bad_days'; end if;
  if coalesce(p_open_24x7, false) then
    p_opens := null; p_closes := null;
  elsif p_opens is null or p_closes is null or p_opens = p_closes then
    raise exception 'bad_hours';
  end if;
  insert into public.shop_hours (business_id, open_24x7, opens, closes, closed_days, updated_at, updated_by)
  values (p_business, coalesce(p_open_24x7, false), p_opens, p_closes, d, now(), auth.uid())
  on conflict (business_id) do update set open_24x7 = excluded.open_24x7, opens = excluded.opens, closes = excluded.closes,
    closed_days = excluded.closed_days, updated_at = now(), updated_by = auth.uid();
end $$;

-- Any member at the counter marks "closed now" / "open now" for 15 minutes to 24 hours, or clears it (p_state null).
create or replace function public.set_shop_now(p_business uuid, p_state text, p_minutes integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.businesses where id = p_business and kind = 'chemist') then raise exception 'not_chemist'; end if;
  if p_state is null then
    update public.shop_hours set now_state = null, now_until = null, updated_at = now(), updated_by = auth.uid()
      where business_id = p_business;
    return;
  end if;
  if p_state not in ('open', 'closed') then raise exception 'bad_state'; end if;
  if p_minutes is null or p_minutes < 15 or p_minutes > 1440 then raise exception 'bad_minutes'; end if;
  insert into public.shop_hours (business_id, now_state, now_until, updated_at, updated_by)
  values (p_business, p_state, now() + make_interval(mins => p_minutes), now(), auth.uid())
  on conflict (business_id) do update set now_state = excluded.now_state, now_until = excluded.now_until,
    updated_at = now(), updated_by = auth.uid();
end $$;

-- One shop's hours: its members (to edit) or its actively joined customers. A past "now" mark reads as none.
create or replace function public.get_shop_hours(p_business uuid)
returns table (business_id uuid, open_24x7 boolean, opens time, closes time, closed_days smallint[], now_state text,
  now_until timestamptz, updated_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not (public.is_business_member(p_business) or exists (
    select 1 from public.patient_shop_links l where l.business_id = p_business and l.patient_id = auth.uid() and l.status = 'active'))
  then raise exception 'not_allowed'; end if;
  return query select h.business_id, h.open_24x7, h.opens, h.closes, h.closed_days,
    case when h.now_until > now() then h.now_state end, case when h.now_until > now() then h.now_until end, h.updated_at
    from public.shop_hours h where h.business_id = p_business;
end $$;

-- A customer's own joined shops, with hours where the shop has set them.
create or replace function public.my_shops_hours()
returns table (business_id uuid, open_24x7 boolean, opens time, closes time, closed_days smallint[], now_state text,
  now_until timestamptz)
language sql stable security definer set search_path = public as $$
  select h.business_id, h.open_24x7, h.opens, h.closes, h.closed_days,
    case when h.now_until > now() then h.now_state end, case when h.now_until > now() then h.now_until end
  from public.patient_shop_links l join public.shop_hours h on h.business_id = l.business_id
  where l.patient_id = auth.uid() and l.status = 'active';
$$;

revoke all on function public.set_shop_hours(uuid, boolean, time, time, smallint[]), public.set_shop_now(uuid, text, integer),
  public.get_shop_hours(uuid), public.my_shops_hours() from public, anon, authenticated;
grant execute on function public.set_shop_hours(uuid, boolean, time, time, smallint[]), public.set_shop_now(uuid, text, integer),
  public.get_shop_hours(uuid), public.my_shops_hours() to authenticated;
