-- Stand-ins for Supabase-only extensions, used ONLY by scripts/ci-local.sh on a throwaway copy.
-- Plain Postgres has no pg_cron, pg_net or Supabase Vault, so migrations that schedule jobs or read
-- secrets (20261124160000_push_reminders_cron, 20261128130000_special_weekly_wa) could not apply.
-- These stubs do nothing: no job runs, no web call is made, no secret exists.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists cron;
create table if not exists cron.job (jobid bigserial primary key, jobname text, schedule text, command text);
create or replace function cron.schedule(n text, s text, c text) returns bigint language sql as
  $$ insert into cron.job(jobname, schedule, command) values (n, s, c) returning jobid $$;
create or replace function cron.unschedule(n text) returns boolean language sql as
  $$ with d as (delete from cron.job where jobname = n returning 1) select exists(select 1 from d) $$;
create or replace function cron.unschedule(id bigint) returns boolean language sql as
  $$ with d as (delete from cron.job where jobid = id returning 1) select exists(select 1 from d) $$;

create schema if not exists net;
create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}',
  headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ select 1::bigint $$;

create schema if not exists vault;
create table if not exists vault.decrypted_secrets (name text, decrypted_secret text, created_at timestamptz default now());

-- The Karimnagar Auto project shares this database and owns public.drivers (its migrations live in that repo),
-- so a fresh copy has no such table and 20261130090000_stand_circle could not apply. Empty stand-in with only
-- the columns these migrations read; RLS on, no policies, like the real table's client access.
create table if not exists public.drivers (
  id bigserial primary key, phone text, name text, name_te text,
  active boolean not null default true, status text
);
alter table public.drivers enable row level security;
revoke all on public.drivers from public, anon, authenticated;
