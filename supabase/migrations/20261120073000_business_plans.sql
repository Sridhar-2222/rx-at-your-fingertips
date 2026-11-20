-- Free / Premium plan per business (owner, 20 Nov 2026: "Start premium"). Step 1: the platform owner switches
-- Premium on by hand for pilot shops; no payments yet. Later steps read business_plan_of() to unlock the AI
-- assistant and premium photo reading. Additive only: nothing existing reads this table yet.
create table if not exists public.business_plans (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  premium_until date,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.business_plans enable row level security;
revoke all on public.business_plans from public, anon, authenticated;

-- Effective plan: premium only while premium_until is empty or today (India) or later.
create or replace function public.business_plan_of(p_business uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select case when p.plan = 'premium'
                                and (p.premium_until is null or p.premium_until >= (now() at time zone 'Asia/Kolkata')::date)
                               then 'premium' else 'free' end
                     from public.business_plans p where p.business_id = p_business), 'free');
$$;

-- A member sees their own business's plan.
create or replace function public.my_business_plan(p_business uuid)
returns table(plan text, premium_until date)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.business_members where business_id = p_business and user_id = auth.uid())
     and not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  return query select public.business_plan_of(p_business),
                      (select p.premium_until from public.business_plans p where p.business_id = p_business);
end $$;

-- Platform owner: every business with its plan.
create or replace function public.list_business_plans()
returns table(business_id uuid, business_name text, kind text, plan text, premium_until date)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  return query
    select b.id, b.legal_name::text, b.kind::text, public.business_plan_of(b.id),
           (select p.premium_until from public.business_plans p where p.business_id = b.id)
      from public.businesses b order by 4 desc, 2;
end $$;

-- Platform owner: set one business's plan. Audited.
create or replace function public.set_business_plan(p_business uuid, p_plan text, p_until date default null)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  if p_plan is null or p_plan not in ('free', 'premium') then raise exception 'bad_plan'; end if;
  if not exists (select 1 from public.businesses where id = p_business) then raise exception 'not_found'; end if;
  insert into public.business_plans(business_id, plan, premium_until, updated_by)
  values (p_business, p_plan, case when p_plan = 'premium' then p_until end, auth.uid())
  on conflict (business_id) do update set plan = excluded.plan, premium_until = excluded.premium_until,
    updated_at = now(), updated_by = auth.uid();
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_plan', p_business, 'set',
          jsonb_build_object('plan', p_plan, 'premium_until', p_until));
  return p_plan;
end $$;

revoke all on function public.business_plan_of(uuid) from public, anon, authenticated;
revoke all on function public.my_business_plan(uuid) from public, anon;
revoke all on function public.list_business_plans() from public, anon;
revoke all on function public.set_business_plan(uuid, text, date) from public, anon;
grant execute on function public.my_business_plan(uuid) to authenticated;
grant execute on function public.list_business_plans() to authenticated;
grant execute on function public.set_business_plan(uuid, text, date) to authenticated;
