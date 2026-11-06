create table if not exists public.pilot_access_requests (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  role text not null check (role in ('chemist','distributor','patient','hospital','doctor','other')),
  phone text check (phone is null or char_length(phone) between 6 and 20),
  city text check (city is null or char_length(city) <= 60),
  referred_by text check (referred_by is null or char_length(referred_by) <= 40),
  status text not null default 'new' check (status in ('new','code_sent','declined')),
  created_at timestamptz not null default now()
);
alter table public.pilot_access_requests enable row level security;
revoke all on public.pilot_access_requests from public, anon, authenticated;

create or replace function public.request_pilot_access(p_name text, p_role text, p_phone text default null, p_city text default null, p_referred_by text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from pilot_access_requests where created_at > now() - interval '1 hour') > 200 then
    return false;
  end if;
  insert into pilot_access_requests(name, role, phone, city, referred_by)
  values (trim(p_name), p_role, nullif(trim(p_phone),''), nullif(trim(p_city),''), nullif(trim(p_referred_by),''));
  return true;
end $$;
revoke all on function public.request_pilot_access(text,text,text,text,text) from public;
grant execute on function public.request_pilot_access(text,text,text,text,text) to anon, authenticated;
