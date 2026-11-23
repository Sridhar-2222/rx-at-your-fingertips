-- Fingertip Seva (owner, 23 Nov 2026: "Everyone who wants to provide a service can be registered… everyone who wants
-- to get served also gets registered… the service provider also becomes a customer… everyone can have a code instead
-- of name… easy sign-in so that even a tailor can onboard an auto rickshaw as well as a labourer").
-- No sign-in: one member per phone key (same pattern as Karimnagar Auto, 20261121130000 ka_device). Each member gets a
-- random code KNR-1234. A member may offer services (icons) and show a phone number for calls; anyone can find
-- available providers by service and call them. The table is closed; the app uses the seva_* functions only.
-- Nothing about medicines (rule 00): services are a fixed list of non-medical trades.

create table if not exists public.seva_members (
  id uuid primary key default gen_random_uuid(),
  device_hash text not null unique,
  code text not null unique check (code ~ '^KNR-[0-9]{4}$'),
  name text not null check (length(btrim(name)) between 2 and 40),
  phone text check (phone is null or phone ~ '^[0-9+ -]{10,16}$'),
  area text check (area is null or length(btrim(area)) between 2 and 60),
  offers text[] not null default '{}' check (
    cardinality(offers) <= 6 and offers <@ array['tailor','auto','labour','repair','cleaning','electrician','plumber','cook','driver','other']::text[]
  ),
  available boolean not null default false,
  lat numeric(7,4) check (lat is null or lat between 6 and 37),
  lng numeric(7,4) check (lng is null or lng between 68 and 98),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not available or (phone is not null and cardinality(offers) > 0))
);
alter table public.seva_members enable row level security;
revoke all on public.seva_members from public, anon, authenticated;

-- Join (or return this phone's existing code). Name is what others see; code is how they find you.
create or replace function public.seva_join(p_key text, p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare
  d text := public.ka_device(p_key);
  cur public.seva_members%rowtype;
  cand text;
  tries int := 0;
begin
  if p_name is null or length(btrim(p_name)) not between 2 and 40 then raise exception 'bad_name'; end if;
  select * into cur from public.seva_members where device_hash = d;
  if found then
    update public.seva_members set name = btrim(p_name), updated_at = now() where id = cur.id;
    return cur.code;
  end if;
  if (select count(*) from public.seva_members where created_at > now() - interval '1 minute') >= 60 then
    raise exception 'busy';
  end if;
  loop
    tries := tries + 1;
    cand := 'KNR-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
    exit when not exists (select 1 from public.seva_members where code = cand);
    if tries >= 40 then raise exception 'busy'; end if;
  end loop;
  insert into public.seva_members (device_hash, code, name) values (d, cand, btrim(p_name));
  return cand;
end $$;

create or replace function public.seva_me(p_key text)
returns table (code text, name text, phone text, area text, offers text[], available boolean)
language sql stable security definer set search_path = public as $$
  select m.code, m.name, m.phone, m.area, m.offers, m.available
    from public.seva_members m where m.device_hash = public.ka_device(p_key);
$$;

-- Save "I offer": services, phone, area, available. Location is optional and rounded (~10 m).
create or replace function public.seva_update(
  p_key text, p_offers text[], p_phone text, p_area text, p_available boolean, p_lat numeric, p_lng numeric
) returns void language plpgsql security definer set search_path = public as $$
declare d text := public.ka_device(p_key);
begin
  if not exists (select 1 from public.seva_members where device_hash = d) then raise exception 'not_joined'; end if;
  update public.seva_members set
    offers = coalesce((select array_agg(distinct o order by o) from unnest(coalesce(p_offers, '{}'::text[])) o), '{}'),
    phone = nullif(btrim(coalesce(p_phone, '')), ''),
    area = nullif(btrim(coalesce(p_area, '')), ''),
    available = coalesce(p_available, false),
    lat = round(p_lat, 4),
    lng = round(p_lng, 4),
    updated_at = now()
  where device_hash = d;
end $$;

-- Find available providers of one service, nearest first when a location is given. Phone is shown only because the
-- provider switched "available" on (the app says so when they do).
create or replace function public.seva_find(p_service text, p_lat numeric, p_lng numeric)
returns table (code text, name text, area text, phone text, km numeric)
language sql stable security definer set search_path = public as $$
  select m.code, m.name, m.area, m.phone,
         case when p_lat is null or p_lng is null or m.lat is null or m.lng is null then null
              else round((111.2 * sqrt(power(m.lat - p_lat, 2) + power((m.lng - p_lng) * cos(radians(p_lat)), 2)))::numeric, 1) end
    from public.seva_members m
   where m.available and p_service = any(m.offers)
   order by 5 nulls last, m.updated_at desc
   limit 30;
$$;

-- Look up one person by code (e.g. said over the phone). Phone only while they are available.
create or replace function public.seva_lookup(p_code text)
returns table (code text, name text, area text, offers text[], available boolean, phone text)
language sql stable security definer set search_path = public as $$
  select m.code, m.name, m.area, m.offers, m.available, case when m.available then m.phone end
    from public.seva_members m
   where m.code = upper(btrim(coalesce(p_code, '')));
$$;

revoke all on function public.seva_join(text, text), public.seva_me(text),
  public.seva_update(text, text[], text, text, boolean, numeric, numeric),
  public.seva_find(text, numeric, numeric), public.seva_lookup(text) from public;
grant execute on function public.seva_join(text, text), public.seva_me(text),
  public.seva_update(text, text[], text, text, boolean, numeric, numeric),
  public.seva_find(text, numeric, numeric), public.seva_lookup(text) to anon, authenticated;
