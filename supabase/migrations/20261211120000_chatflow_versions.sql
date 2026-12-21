-- Chatflow Builder slice 2 (owner go-ahead 11 Dec 2026). NOT APPLIED: needs the owner's OK. Additive only.
-- One row per saved version of the Hi menu. Clients have NO table access; the owner uses the functions below and the
-- bot (service role) reads the one published row. The config itself is validated again in the app (chatflow.ts) before use.
create table if not exists public.bot_chatflow_versions (
  id bigint generated always as identity primary key,
  state text not null check (state in ('draft','published','previous','rolled_back')),
  config jsonb not null,
  note text not null default '' check (length(note) <= 200),
  created_by uuid not null,
  created_at timestamptz not null default now()
);
create unique index if not exists bot_chatflow_one_published on public.bot_chatflow_versions ((state)) where state = 'published';
create unique index if not exists bot_chatflow_one_draft on public.bot_chatflow_versions ((state)) where state = 'draft';
alter table public.bot_chatflow_versions enable row level security;
revoke all on public.bot_chatflow_versions from anon, authenticated;

-- Owner-only: list versions (newest first, no more than 20).
create or replace function public.chatflow_list() returns setof public.bot_chatflow_versions
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  return query select * from public.bot_chatflow_versions order by id desc limit 20;
end $$;

-- Owner-only: save the single draft (replaces the earlier draft).
create or replace function public.chatflow_save_draft(p_config jsonb, p_note text default '') returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  if jsonb_typeof(p_config) <> 'object' or jsonb_typeof(p_config->'rows') <> 'array' then raise exception 'bad config'; end if;
  if length(p_config::text) > 20000 then raise exception 'config too large'; end if;
  delete from public.bot_chatflow_versions where state = 'draft';
  insert into public.bot_chatflow_versions(state, config, note, created_by) values ('draft', p_config, left(coalesce(p_note,''),200), auth.uid()) returning id into v;
  return v;
end $$;

-- Owner-only: publish the draft. The old published row becomes 'previous' (one level of instant rollback).
create or replace function public.chatflow_publish() returns bigint
language plpgsql security definer set search_path = public as $$
declare d public.bot_chatflow_versions;
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  select * into d from public.bot_chatflow_versions where state = 'draft';
  if not found then raise exception 'no draft'; end if;
  delete from public.bot_chatflow_versions where state = 'previous';
  update public.bot_chatflow_versions set state = 'previous' where state = 'published';
  update public.bot_chatflow_versions set state = 'published' where id = d.id;
  return d.id;
end $$;

-- Owner-only: one-click rollback to the previous version; the version being replaced is kept as 'rolled_back' (history).
create or replace function public.chatflow_rollback() returns bigint
language plpgsql security definer set search_path = public as $$
declare p public.bot_chatflow_versions;
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  select * into p from public.bot_chatflow_versions where state = 'previous';
  if not found then raise exception 'nothing to roll back to'; end if;
  update public.bot_chatflow_versions set state = 'rolled_back' where state = 'published';
  update public.bot_chatflow_versions set state = 'published' where id = p.id;
  return p.id;
end $$;

-- Bot (service role only): the one published config, or null (then the built-in menu is used).
create or replace function public.chatflow_published() returns jsonb
language sql security definer set search_path = public stable as $$
  select config from public.bot_chatflow_versions where state = 'published' limit 1
$$;

revoke all on function public.chatflow_list(), public.chatflow_save_draft(jsonb, text), public.chatflow_publish(), public.chatflow_rollback(), public.chatflow_published() from public, anon, authenticated;
grant execute on function public.chatflow_list(), public.chatflow_save_draft(jsonb, text), public.chatflow_publish(), public.chatflow_rollback() to authenticated;
grant execute on function public.chatflow_published() to service_role;
