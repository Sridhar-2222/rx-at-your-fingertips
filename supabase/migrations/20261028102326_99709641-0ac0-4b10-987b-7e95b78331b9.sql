create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  preferred_lang text not null default 'te' check (preferred_lang in ('te','en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy profiles_read_own on public.profiles for select to authenticated using (user_id = auth.uid());
create policy profiles_update_own on public.profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

create or replace function public.protect_profile_email() returns trigger language plpgsql set search_path = public as $$
begin new.email = old.email; new.user_id = old.user_id; return new; end; $$;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_email();

create or replace function public.handle_new_user_profile() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(user_id, email, full_name)
  values (new.id, lower(new.email), nullif(new.raw_user_meta_data->>'full_name',''))
  on conflict (user_id) do nothing;
  return new;
end; $$;
create trigger on_auth_user_created_profile after insert on auth.users for each row execute function public.handle_new_user_profile();

insert into public.profiles(user_id, email) select id, lower(email) from auth.users on conflict do nothing;

insert into public.businesses(kind, legal_name)
select 'chemist', 'Mega Pharmacy'
where not exists (select 1 from public.businesses where legal_name = 'Mega Pharmacy');

create or replace function public.member_role(p_business uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from public.business_members where business_id = p_business and user_id = auth.uid();
$$;

create or replace function public.list_business_staff(p_business uuid)
returns table(user_id uuid, email text, full_name text, role text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, p.email, p.full_name, m.role, m.created_at
  from public.business_members m left join public.profiles p on p.user_id = m.user_id
  where m.business_id = p_business and public.is_business_member(p_business)
  order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, p.email;
$$;

create or replace function public.add_business_member(p_business uuid, p_email text, p_role text)
returns text language plpgsql security definer set search_path = public as $$
declare my_role text := public.member_role(p_business); target uuid;
begin
  if my_role is null or my_role not in ('owner','admin') then raise exception 'not_allowed'; end if;
  if p_role not in ('admin','staff') then raise exception 'bad_role'; end if;
  if p_role = 'admin' and my_role <> 'owner' then raise exception 'not_allowed'; end if;
  select user_id into target from public.profiles where email = lower(trim(p_email));
  if target is null then raise exception 'user_not_found'; end if;
  if exists(select 1 from public.business_members where business_id = p_business and user_id = target) then raise exception 'already_member'; end if;
  insert into public.business_members(business_id, user_id, role) values (p_business, target, p_role);
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_member', target, 'add', jsonb_build_object('role', p_role));
  return 'ok';
end; $$;

create or replace function public.set_business_member_role(p_business uuid, p_user uuid, p_role text)
returns text language plpgsql security definer set search_path = public as $$
declare my_role text := public.member_role(p_business); cur text;
begin
  if my_role is distinct from 'owner' then raise exception 'not_allowed'; end if;
  if p_role not in ('admin','staff') then raise exception 'bad_role'; end if;
  select role into cur from public.business_members where business_id = p_business and user_id = p_user;
  if cur is null then raise exception 'not_member'; end if;
  if cur = 'owner' then raise exception 'not_allowed'; end if;
  update public.business_members set role = p_role where business_id = p_business and user_id = p_user;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_member', p_user, 'set_role', jsonb_build_object('from', cur, 'to', p_role));
  return 'ok';
end; $$;

create or replace function public.remove_business_member(p_business uuid, p_user uuid)
returns text language plpgsql security definer set search_path = public as $$
declare my_role text := public.member_role(p_business); cur text;
begin
  if my_role is null or my_role not in ('owner','admin') then raise exception 'not_allowed'; end if;
  select role into cur from public.business_members where business_id = p_business and user_id = p_user;
  if cur is null then raise exception 'not_member'; end if;
  if cur = 'owner' or (cur = 'admin' and my_role <> 'owner') then raise exception 'not_allowed'; end if;
  delete from public.business_members where business_id = p_business and user_id = p_user;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_member', p_user, 'remove', jsonb_build_object('role', cur));
  return 'ok';
end; $$;

revoke all on function public.member_role(uuid), public.list_business_staff(uuid), public.add_business_member(uuid,text,text), public.set_business_member_role(uuid,uuid,text), public.remove_business_member(uuid,uuid), public.handle_new_user_profile() from public, anon;
grant execute on function public.member_role(uuid), public.list_business_staff(uuid), public.add_business_member(uuid,text,text), public.set_business_member_role(uuid,uuid,text), public.remove_business_member(uuid,uuid) to authenticated;