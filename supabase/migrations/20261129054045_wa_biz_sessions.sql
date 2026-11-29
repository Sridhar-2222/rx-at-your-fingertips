-- Recorded from the live ledger (schema_migrations 20261129054045, applied 29 Nov 2026 for bot v30).
-- This file was not in GitHub when it went live; copied here unchanged so the repo matches the database.
create table if not exists public.wa_biz_sessions (
  wa_number text primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  business_name text not null,
  kind text not null check (kind in ('owner', 'worker')),
  worker_n int check (worker_n is null or worker_n between 1 and 50),
  expires_at timestamptz not null default (now() + interval '15 minutes'),
  check ((kind = 'owner' and worker_n is null) or (kind = 'worker' and worker_n is not null))
);
alter table public.wa_biz_sessions enable row level security;
revoke all on public.wa_biz_sessions from anon, authenticated;
