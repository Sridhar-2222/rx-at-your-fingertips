-- Karimnagar Auto members (owner, 21 Nov 2026: everyone who comes into the app gets a role, a name and a code made
-- of both: Traveler Sridhar = "TR SRI", Patient Sridhar = "PA SRI", Driver Sridhar = "DR SRI", a second Driver
-- Sridhar = "DR SRI 2"; everyone sees the list). No sign-in: one member per phone (phone key hash, as in
-- 20261121130000). The table is closed; the app uses ka_join, ka_me and ka_members.
create table if not exists public.transport_members (
  id uuid primary key default gen_random_uuid(),
  device_hash text not null unique,
  role text not null check (role in ('traveler', 'patient', 'driver')),
  name text not null check (length(btrim(name)) between 2 and 40),
  code text not null unique check (code ~ '^(TR|PA|DR) [A-Z]{2,3}( [0-9]{1,4})?$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.transport_members enable row level security;
revoke all on public.transport_members from public, anon, authenticated;

-- Join, or change role or name: the code follows (first free of "DR SRI", "DR SRI 2", "DR SRI 3", ...).
-- p_letters: the first letters of the name in English letters (the app spells Telugu names in English letters).
create or replace function public.ka_join(p_key text, p_role text, p_name text, p_letters text)
returns text language plpgsql security definer set search_path = public as $$
declare
  d text := public.ka_device(p_key);
  pre text;
  base text;
  cand text;
  n int := 1;
  cur public.transport_members%rowtype;
begin
  pre := case p_role when 'traveler' then 'TR' when 'patient' then 'PA' when 'driver' then 'DR' end;
  if pre is null then raise exception 'bad_role'; end if;
  if p_letters is null or upper(p_letters) !~ '^[A-Z]{2,3}$' then raise exception 'bad_name'; end if;
  if p_name is null or length(btrim(p_name)) not between 2 and 40 then raise exception 'bad_name'; end if;
  base := pre || ' ' || upper(p_letters);
  select * into cur from public.transport_members where device_hash = d;
  if found and (cur.code = base or cur.code like base || ' %') then
    update public.transport_members set name = btrim(p_name), updated_at = now() where id = cur.id;
    return cur.code;
  end if;
  if not found and (select count(*) from public.transport_members where created_at > now() - interval '1 minute') >= 60 then
    raise exception 'busy';
  end if;
  cand := base;
  while exists (select 1 from public.transport_members where code = cand and device_hash <> d) loop
    n := n + 1;
    cand := base || ' ' || n;
  end loop;
  insert into public.transport_members (device_hash, role, name, code)
  values (d, p_role, btrim(p_name), cand)
  on conflict (device_hash) do update set role = excluded.role, name = excluded.name, code = excluded.code, updated_at = now();
  return cand;
end $$;

create or replace function public.ka_me(p_key text)
returns table (role text, name text, code text)
language sql stable security definer set search_path = public as $$
  select m.role, m.name, m.code from public.transport_members m where m.device_hash = public.ka_device(p_key);
$$;

create or replace function public.ka_members()
returns table (role text, name text, code text, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.role, m.name, m.code, m.created_at from public.transport_members m order by m.created_at desc limit 2000;
$$;

revoke all on function public.ka_join(text, text, text, text), public.ka_me(text), public.ka_members() from public;
grant execute on function public.ka_join(text, text, text, text), public.ka_me(text), public.ka_members() to anon, authenticated;
