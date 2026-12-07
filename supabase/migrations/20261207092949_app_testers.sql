-- Tester switch (owner "Approve A and B", 7 Dec 2026; issue #682 plan, Stage 0.1).
-- Bot-only mode (src/lib/bot-only.ts) hides the patient, chemist and distributor screens from everyone. Approved TEST
-- accounts may open a fixed list of those screens again so the Examination 02 flows can be tried on the live site.
-- This is a UI switch only: every screen still reads and writes through the same RLS policies and RPCs. Nothing here
-- widens data access.
--
-- public.app_testers: one row per tester account. A signed-in person can see only their own row (to know if they
-- are a tester). Only the platform owner adds or removes testers, through set_app_tester. No client writes.

create table public.app_testers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  label text not null default '' check (char_length(label) <= 60),
  added_by uuid,
  added_at timestamptz not null default now()
);
alter table public.app_testers enable row level security;
create policy app_testers_own on public.app_testers for select to authenticated using (user_id = auth.uid());
revoke all on public.app_testers from anon, authenticated;
grant select on public.app_testers to authenticated;
grant all on public.app_testers to service_role;

-- Is the signed-in person a tester? (false for visitors)
create or replace function public.am_i_tester() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null and exists (select 1 from public.app_testers where user_id = auth.uid())
$$;
revoke all on function public.am_i_tester() from public, anon;
grant execute on function public.am_i_tester() to authenticated;

-- Platform owner only: add (p_on true) or remove (p_on false) a tester. Returns true when the row exists afterwards.
create or replace function public.set_app_tester(p_user uuid, p_on boolean, p_label text default '') returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  if p_user is null or not exists (select 1 from auth.users where id = p_user) then raise exception 'no_such_user'; end if;
  if p_on then
    insert into public.app_testers(user_id, label, added_by) values (p_user, left(coalesce(p_label, ''), 60), auth.uid())
      on conflict (user_id) do update set label = excluded.label;
  else
    delete from public.app_testers where user_id = p_user;
  end if;
  return exists (select 1 from public.app_testers where user_id = p_user);
end $$;
revoke all on function public.set_app_tester(uuid, boolean, text) from public, anon;
grant execute on function public.set_app_tester(uuid, boolean, text) to authenticated;
