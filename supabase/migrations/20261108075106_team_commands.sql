-- Team commands (owner request 8 Nov 2026): a hospital, clinic, chemist or distributor saves its own named
-- instructions for the Meta AI app ("7-day diet plan", "Check 10 products in Telugu"). The whole team can see and
-- run them; only the owner or an admin creates, changes or deletes them. The app only builds the text and opens the
-- phone's Share list; nothing is sent to an AI by our servers.
create table public.team_commands (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  instruction text not null check (char_length(btrim(instruction)) between 1 and 2000),
  needs_photos boolean not null default false,
  answer_lang text check (answer_lang is null or answer_lang in ('te', 'en', 'hi', 'te+en')),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, name)
);
alter table public.team_commands enable row level security;
revoke all on public.team_commands from anon, authenticated;
grant select, insert, update, delete on public.team_commands to authenticated;

create policy team_commands_read on public.team_commands for select to authenticated
  using (public.is_business_member(business_id));
create policy team_commands_add on public.team_commands for insert to authenticated
  with check (public.member_role(business_id) in ('owner', 'admin') and created_by = auth.uid());
create policy team_commands_edit on public.team_commands for update to authenticated
  using (public.member_role(business_id) in ('owner', 'admin'))
  with check (public.member_role(business_id) in ('owner', 'admin'));
create policy team_commands_remove on public.team_commands for delete to authenticated
  using (public.member_role(business_id) in ('owner', 'admin'));

create or replace function public.team_commands_keep()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.business_id := old.business_id;
  new.created_by := old.created_by;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end $$;
revoke all on function public.team_commands_keep() from public, anon, authenticated;
create trigger team_commands_keep before update on public.team_commands
  for each row execute function public.team_commands_keep();
