-- Per-shop monthly share of the paid Claude Haiku label reader (owner request 7 Nov 2026).
-- One Anthropic credit serves every shop; each shop may use up to its monthly limit (default 500 products,
-- India calendar month). The count lives here so phones cannot change it: /api/claude-read calls
-- claim_claude_read AS the signed-in person before every Claude call, and it refuses once the share is used.
-- Only the platform owner sets limits. Additive: two new tables, no changes to existing data.

create table if not exists public.claude_read_limits (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  monthly_limit integer not null check (monthly_limit between 0 and 100000),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
create table if not exists public.claude_read_usage (
  business_id uuid not null references public.businesses(id) on delete cascade,
  month date not null,
  reads integer not null default 0 check (reads >= 0),
  primary key (business_id, month)
);
alter table public.claude_read_limits enable row level security;
alter table public.claude_read_usage enable row level security;
-- No direct access at all: only the functions below read or change these tables.
revoke all on public.claude_read_limits from public, anon, authenticated;
revoke all on public.claude_read_usage from public, anon, authenticated;

create or replace function public.claude_read_month() returns date
language sql stable set search_path = public as $$
  select date_trunc('month', now() at time zone 'Asia/Kolkata')::date;
$$;

create or replace function public.claude_read_limit_of(p_business uuid) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select monthly_limit from public.claude_read_limits where business_id = p_business), 500);
$$;

-- Takes one read from the shop's share for this month. True = go ahead; false = share used up.
create or replace function public.claim_claude_read(p_draft uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare d record; m date := public.claude_read_month(); used integer;
begin
  if auth.uid() is null then raise exception 'not_allowed'; end if;
  select id, business_id, created_by, status, operation into d from public.chemist_capture_drafts where id = p_draft;
  if d.id is null or d.created_by is distinct from auth.uid() or d.status <> 'draft' or d.operation <> 'product'
     or not exists (select 1 from public.business_members where business_id = d.business_id and user_id = auth.uid())
  then raise exception 'not_allowed'; end if;
  insert into public.claude_read_usage(business_id, month) values (d.business_id, m) on conflict do nothing;
  update public.claude_read_usage set reads = reads + 1
   where business_id = d.business_id and month = m and reads < public.claude_read_limit_of(d.business_id)
  returning reads into used;
  return used is not null;
end $$;

-- A shop member sees how much of this month's share is left (shown on Batch photos).
create or replace function public.my_claude_read_share(p_business uuid)
returns table(used integer, monthly_limit integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.business_members where business_id = p_business and user_id = auth.uid())
     and not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  return query select coalesce((select u.reads from public.claude_read_usage u where u.business_id = p_business and u.month = public.claude_read_month()), 0),
                      public.claude_read_limit_of(p_business);
end $$;

-- Platform owner: every chemist shop with this month's use and its limit.
create or replace function public.list_claude_read_shares()
returns table(business_id uuid, shop_name text, used integer, monthly_limit integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  return query
    select b.id, b.legal_name::text,
           coalesce((select u.reads from public.claude_read_usage u where u.business_id = b.id and u.month = public.claude_read_month()), 0),
           public.claude_read_limit_of(b.id)
      from public.businesses b where b.kind = 'chemist' order by 3 desc, 2;
end $$;

-- Platform owner: change one shop's monthly limit (0 turns Claude off for that shop). Audited.
create or replace function public.set_claude_read_limit(p_business uuid, p_limit integer) returns integer
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  if p_limit is null or p_limit < 0 or p_limit > 100000 then raise exception 'bad_limit'; end if;
  if not exists (select 1 from public.businesses where id = p_business and kind = 'chemist') then raise exception 'not_chemist'; end if;
  insert into public.claude_read_limits(business_id, monthly_limit, updated_by) values (p_business, p_limit, auth.uid())
  on conflict (business_id) do update set monthly_limit = excluded.monthly_limit, updated_at = now(), updated_by = auth.uid();
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'claude_read_limit', p_business, 'set', jsonb_build_object('monthly_limit', p_limit));
  return p_limit;
end $$;

revoke all on function public.claude_read_month() from public, anon;
revoke all on function public.claude_read_limit_of(uuid) from public, anon, authenticated;
revoke all on function public.claim_claude_read(uuid) from public, anon;
revoke all on function public.my_claude_read_share(uuid) from public, anon;
revoke all on function public.list_claude_read_shares() from public, anon;
revoke all on function public.set_claude_read_limit(uuid, integer) from public, anon;
grant execute on function public.claude_read_month() to authenticated;
grant execute on function public.claim_claude_read(uuid) to authenticated;
grant execute on function public.my_claude_read_share(uuid) to authenticated;
grant execute on function public.list_claude_read_shares() to authenticated;
grant execute on function public.set_claude_read_limit(uuid, integer) to authenticated;
