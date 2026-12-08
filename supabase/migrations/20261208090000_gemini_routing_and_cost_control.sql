-- Gemini AI routing and cost-control system
-- Supports free tier (Gemini Developer API) and paid tier (Google Cloud AI)
-- Tracks usage, enforces spending limits, and routes sensitive data only to paid tier

-- Track all API usage for cost analysis and quota management
create table if not exists ai_api_usage (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  vertical text not null check (vertical in ('chemist', 'distributor', 'hospital', 'doctor', 'patient')),
  feature text not null, -- 'product_read', 'bill_read', 'shortage_read', 'explain', 'rx_read', etc.
  model text not null, -- 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemma-4', 'claude', 'openai', 'mock'
  tier text not null check (tier in ('free', 'paid', 'mock')), -- which tier was used
  input_tokens int, -- token count sent to model
  output_tokens int, -- token count received from model
  success boolean not null, -- true if request succeeded
  error_code text, -- null if success, else error type ('quota', 'blocked', 'timeout', etc.)
  estimated_cost_usd numeric(10, 6), -- for free: 0, for paid: calculated, for mock: 0
  request_id text, -- trace back to draft_id, capture_id, etc.
  metadata jsonb -- extra context (sensitive_data, bypass_reason, etc.)
);

create index on ai_api_usage(created_at);
create index on ai_api_usage(vertical, created_at);
create index on ai_api_usage(feature, created_at);
create index on ai_api_usage(tier, created_at);
create index on ai_api_usage(success, created_at);

-- Daily free-tier quota tracking (mirror of Google's 1,500 req/day limit)
create table if not exists ai_free_quota_daily (
  date date primary key,
  requests_allowed int not null default 1500, -- Google's daily limit per project
  requests_used int not null default 0,
  reset_at timestamptz default now()
);

create index on ai_free_quota_daily(date);

-- Spending controls and operational mode (owner settings)
create table if not exists ai_spending_controls (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'hybrid' check (mode in ('free_only', 'hybrid', 'paid_only')),
  -- Free tier: auto-resets daily at UTC midnight (no limit beyond Google's 1,500 req/day)
  -- Paid tier: soft limit (warn at 80%) and hard limit (reject at 100%)
  daily_limit_usd numeric(10, 2), -- soft: warn and log, continue anyway
  monthly_limit_usd numeric(10, 2), -- hard: reject new requests when reached
  current_month_spent numeric(10, 2) not null default 0,
  current_day_spent numeric(10, 2) not null default 0,
  last_reset_month date, -- for monthly spend reset
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(owner_id) -- one settings row per owner
);

create index on ai_spending_controls(owner_id);

-- RLS policies for ai_api_usage (logging table, internal only)
-- Users cannot read usage logs directly (owner dashboard queries the table server-side)
alter table ai_api_usage enable row level security;
create policy "api_usage_internal_only" on ai_api_usage
  as permissive for all
  using (false)
  with check (false);

-- Service role (server-only) can insert logs
create policy "api_usage_service_insert" on ai_api_usage
  as permissive for insert
  with check (true);

-- RLS policies for spending controls
alter table ai_spending_controls enable row level security;
create policy "spending_controls_own_only" on ai_spending_controls
  as permissive for select
  using (auth.uid() = owner_id);

create policy "spending_controls_own_update" on ai_spending_controls
  as permissive for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "spending_controls_own_insert" on ai_spending_controls
  as permissive for insert
  with check (auth.uid() = owner_id);

-- Service role (server-only) can read spending controls
create policy "spending_controls_service_read" on ai_spending_controls
  as permissive for select
  using (true);

-- Helper function: Get current free-tier quota status
create or replace function get_free_quota_status()
returns table (date date, requests_allowed int, requests_used int, requests_remaining int) as $$
declare
  today date := current_date;
begin
  insert into ai_free_quota_daily (date, requests_allowed, requests_used)
  values (today, 1500, 0)
  on conflict (date) do nothing;

  return query
  select
    q.date,
    q.requests_allowed,
    q.requests_used,
    q.requests_allowed - q.requests_used as requests_remaining
  from ai_free_quota_daily q
  where q.date = today;
end;
$$ language plpgsql;

-- Helper function: Increment free-tier quota usage
create or replace function increment_free_quota_usage(requests int default 1)
returns void as $$
begin
  update ai_free_quota_daily
  set requests_used = requests_used + requests,
      reset_at = now()
  where date = current_date;
end;
$$ language plpgsql;

-- Helper function: Get spending controls for owner
create or replace function get_spending_controls(owner_id uuid)
returns table (
  mode text,
  daily_limit_usd numeric,
  monthly_limit_usd numeric,
  current_month_spent numeric,
  current_day_spent numeric
) as $$
begin
  return query
  select
    sc.mode,
    sc.daily_limit_usd,
    sc.monthly_limit_usd,
    sc.current_month_spent,
    sc.current_day_spent
  from ai_spending_controls sc
  where sc.owner_id = get_spending_controls.owner_id;
end;
$$ language plpgsql;

-- Helper function: Get API usage summary (by feature, vertical, tier)
create or replace function get_api_usage_summary(
  since_days int default 30,
  group_by text default 'feature' -- 'feature', 'vertical', 'tier'
)
returns table (
  dimension text,
  total_requests bigint,
  successful_requests bigint,
  failed_requests bigint,
  estimated_cost_usd numeric,
  avg_tokens_per_request numeric
) as $$
begin
  if group_by = 'feature' then
    return query
    select
      u.feature as dimension,
      count(*)::bigint as total_requests,
      count(*) filter (where u.success = true)::bigint as successful_requests,
      count(*) filter (where u.success = false)::bigint as failed_requests,
      coalesce(sum(u.estimated_cost_usd), 0)::numeric as estimated_cost_usd,
      round(avg(coalesce(u.input_tokens, 0) + coalesce(u.output_tokens, 0)))::numeric as avg_tokens_per_request
    from ai_api_usage u
    where u.created_at > now() - (since_days || ' days')::interval
    group by u.feature
    order by total_requests desc;
  elsif group_by = 'vertical' then
    return query
    select
      u.vertical as dimension,
      count(*)::bigint as total_requests,
      count(*) filter (where u.success = true)::bigint as successful_requests,
      count(*) filter (where u.success = false)::bigint as failed_requests,
      coalesce(sum(u.estimated_cost_usd), 0)::numeric as estimated_cost_usd,
      round(avg(coalesce(u.input_tokens, 0) + coalesce(u.output_tokens, 0)))::numeric as avg_tokens_per_request
    from ai_api_usage u
    where u.created_at > now() - (since_days || ' days')::interval
    group by u.vertical
    order by total_requests desc;
  elsif group_by = 'tier' then
    return query
    select
      u.tier as dimension,
      count(*)::bigint as total_requests,
      count(*) filter (where u.success = true)::bigint as successful_requests,
      count(*) filter (where u.success = false)::bigint as failed_requests,
      coalesce(sum(u.estimated_cost_usd), 0)::numeric as estimated_cost_usd,
      round(avg(coalesce(u.input_tokens, 0) + coalesce(u.output_tokens, 0)))::numeric as avg_tokens_per_request
    from ai_api_usage u
    where u.created_at > now() - (since_days || ' days')::interval
    group by u.tier
    order by total_requests desc;
  end if;
end;
$$ language plpgsql;

-- Grants for service role (server-side functions only)
grant select, insert on ai_api_usage to service_role;
grant select, update on ai_free_quota_daily to service_role;
grant select on ai_spending_controls to service_role;
grant execute on function get_free_quota_status to service_role;
grant execute on function increment_free_quota_usage to service_role;
grant execute on function get_spending_controls to service_role;
grant execute on function get_api_usage_summary to service_role;
