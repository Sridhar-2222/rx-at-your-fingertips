create table if not exists public.platform_owners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.platform_owners enable row level security;
revoke all on public.platform_owners from public, anon, authenticated;

insert into public.platform_owners(user_id)
select id from auth.users where lower(email)='sridharrenukunta91@gmail.com'
on conflict do nothing;

-- owner test workspaces, one per kind
do $$
declare
  v_uid uuid; k text; v_bid uuid;
begin
  select user_id into v_uid from public.platform_owners limit 1;
  if v_uid is null then return; end if;
  foreach k in array array['chemist','distributor','hospital','clinic'] loop
    select b.id into v_bid from public.businesses b
      join public.business_members m on m.business_id=b.id and m.user_id=v_uid
      where b.kind=k limit 1;
    if v_bid is null then
      insert into public.businesses(kind, legal_name, created_by)
      values (k, 'Owner Test ' || initcap(k), v_uid) returning id into v_bid;
      insert into public.business_members(business_id, user_id, role) values (v_bid, v_uid, 'owner');
    end if;
  end loop;
end $$;

create or replace function public.is_platform_owner()
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.platform_owners where user_id = auth.uid());
$$;

create or replace function public.owner_switch_module(p_role text)
returns text language plpgsql security definer set search_path=public as $$
begin
  if not public.is_platform_owner() then raise exception 'not allowed'; end if;
  if p_role not in ('chemist','distributor','hospital','doctor','patient') then raise exception 'bad role'; end if;
  update public.profiles set account_type = p_role, updated_at = now() where user_id = auth.uid();
  return p_role;
end $$;

revoke all on function public.is_platform_owner() from public, anon;
revoke all on function public.owner_switch_module(text) from public, anon;
grant execute on function public.is_platform_owner() to authenticated;
grant execute on function public.owner_switch_module(text) to authenticated;
