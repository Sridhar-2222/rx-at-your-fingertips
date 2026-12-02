-- v71 (GitHub issue #516): saved Bharose Auto / Bharose Jobs role per WhatsApp number.
-- Written by the bot with the service role only; the app and anonymous visitors cannot read or write it.
-- Rollback: drop table public.wa_entry_prefs;
create table if not exists public.wa_entry_prefs (
  number text primary key check (number ~ '^[0-9]{6,20}$'),
  service text not null check (service in ('auto', 'jobs')),
  role text not null check (role in ('passenger', 'driver', 'jobseeker', 'employer')),
  updated_at timestamptz not null default now()
);
alter table public.wa_entry_prefs enable row level security;
revoke all on public.wa_entry_prefs from anon, authenticated;
