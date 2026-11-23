-- Fingertip Seva, generic (owner, 23 Nov 2026: "keep a generic version so that anything can be modified, like
-- employer, employee, etc. within the same app"). Kinds (Services, Jobs, Rent, Transport…) each have two sides
-- (a = offer/employer/owner, b = need/employee/tenant) and a list of items. Adding a kind or item = inserting rows,
-- no code change. One person (same KNR code) can list themselves on any side of any kind.
-- Rule 00: no medicine items; the catalog is owner-managed by SQL only (no client writes).

create table if not exists public.seva_kinds (
  id text primary key check (id ~ '^[a-z][a-z0-9_]{1,30}$'),
  icon text not null check (length(icon) between 1 and 16),
  en text not null check (length(en) between 1 and 40),
  te text not null check (length(te) between 1 and 60),
  a_en text not null check (length(a_en) between 1 and 60),
  a_te text not null check (length(a_te) between 1 and 80),
  b_en text not null check (length(b_en) between 1 and 60),
  b_te text not null check (length(b_te) between 1 and 80),
  sort int not null default 100,
  active boolean not null default true
);
create table if not exists public.seva_items (
  kind text not null references public.seva_kinds(id) on delete cascade,
  id text not null check (id ~ '^[a-z][a-z0-9_]{1,30}$'),
  icon text not null check (length(icon) between 1 and 16),
  en text not null check (length(en) between 1 and 40),
  te text not null check (length(te) between 1 and 60),
  sort int not null default 100,
  active boolean not null default true,
  primary key (kind, id),
  check (lower(en) !~ '(medic|pharma|drug|tablet)')
);
create table if not exists public.seva_listings (
  member_id uuid not null references public.seva_members(id) on delete cascade,
  kind text not null,
  item text not null,
  side text not null check (side in ('a', 'b')),
  created_at timestamptz not null default now(),
  primary key (member_id, kind, item, side),
  foreign key (kind, item) references public.seva_items(kind, id) on delete cascade
);
create index if not exists seva_listings_find on public.seva_listings (kind, item, side);
alter table public.seva_kinds enable row level security;
alter table public.seva_items enable row level security;
alter table public.seva_listings enable row level security;
revoke all on public.seva_kinds, public.seva_items, public.seva_listings from public, anon, authenticated;

insert into public.seva_kinds (id, icon, en, te, a_en, a_te, b_en, b_te, sort) values
  ('services', '🛠', 'Services', 'సేవలు', 'I do this work', 'నేను ఈ పని చేస్తాను', 'I need this work', 'నాకు ఈ పని కావాలి', 10),
  ('jobs', '💼', 'Jobs', 'ఉద్యోగాలు', 'Employer: hiring', 'యజమాని: పనికి తీసుకుంటాను', 'Employee: want work', 'ఉద్యోగి: పని కావాలి', 20),
  ('rent', '🏠', 'Rent', 'అద్దె', 'I rent out', 'అద్దెకు ఇస్తాను', 'I want to rent', 'అద్దెకు కావాలి', 30),
  ('transport', '🚚', 'Transport', 'రవాణా', 'I have a vehicle', 'నా దగ్గర వాహనం ఉంది', 'I need a vehicle', 'వాహనం కావాలి', 40)
on conflict (id) do nothing;

insert into public.seva_items (kind, id, icon, en, te, sort) values
  ('services','tailor','🧵','Tailor','దర్జీ',1), ('services','auto','🛺','Auto','ఆటో',2), ('services','labour','👷','Labour','కూలీ',3),
  ('services','repair','🔧','Repair','రిపేర్',4), ('services','cleaning','🧹','Cleaning','శుభ్రత',5),
  ('services','electrician','💡','Electrician','ఎలక్ట్రీషియన్',6), ('services','plumber','🚰','Plumber','ప్లంబర్',7),
  ('services','cook','🍳','Cook','వంటవారు',8), ('services','driver','🚗','Driver','డ్రైవర్',9), ('services','other','➕','Other','ఇతర',99),
  ('jobs','shop_helper','🏪','Shop helper','షాప్ సహాయకుడు',1), ('jobs','delivery','🛵','Delivery','డెలివరీ',2),
  ('jobs','driver','🚗','Driver','డ్రైవర్',3), ('jobs','cook','🍳','Cook','వంటవారు',4), ('jobs','cleaning','🧹','Cleaning','శుభ్రత',5),
  ('jobs','security','💂','Security','సెక్యూరిటీ',6), ('jobs','farm','🌾','Farm work','వ్యవసాయ పని',7),
  ('jobs','construction','👷','Construction','నిర్మాణ పని',8), ('jobs','office','💻','Office','ఆఫీస్',9), ('jobs','other','➕','Other','ఇతర',99),
  ('rent','room','🛏','Room','గది',1), ('rent','house','🏠','House','ఇల్లు',2), ('rent','shop','🏪','Shop','షాప్',3),
  ('rent','land','🌾','Land','భూమి',4), ('rent','other','➕','Other','ఇతర',99),
  ('transport','auto','🛺','Auto','ఆటో',1), ('transport','goods','🚚','Goods vehicle','సరుకు వాహనం',2),
  ('transport','tractor','🚜','Tractor','ట్రాక్టర్',3), ('transport','car','🚗','Car','కారు',4),
  ('transport','bike','🏍','Bike','బైక్',5), ('transport','other','➕','Other','ఇతర',99)
on conflict do nothing;

-- Earlier "I offer" choices (live since 20261123113814) become Services side-a listings.
insert into public.seva_listings (member_id, kind, item, side)
select m.id, 'services', o, 'a' from public.seva_members m, unnest(m.offers) o
 where m.available and exists (select 1 from public.seva_items i where i.kind = 'services' and i.id = o)
on conflict do nothing;

-- Whole catalog for the page: active kinds with their active items.
create or replace function public.seva_catalog()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', k.id, 'icon', k.icon, 'en', k.en, 'te', k.te, 'a_en', k.a_en, 'a_te', k.a_te, 'b_en', k.b_en, 'b_te', k.b_te,
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'icon', i.icon, 'en', i.en, 'te', i.te) order by i.sort, i.id)
                         from public.seva_items i where i.kind = k.id and i.active), '[]'::jsonb)
  ) order by k.sort, k.id), '[]'::jsonb)
  from public.seva_kinds k where k.active;
$$;

-- Phone, area and (optional, rounded) location.
create or replace function public.seva_profile(p_key text, p_phone text, p_area text, p_lat numeric, p_lng numeric)
returns void language plpgsql security definer set search_path = public as $$
declare d text := public.ka_device(p_key);
begin
  if not exists (select 1 from public.seva_members where device_hash = d) then raise exception 'not_joined'; end if;
  update public.seva_members set
    phone = nullif(btrim(coalesce(p_phone, '')), ''),
    area = nullif(btrim(coalesce(p_area, '')), ''),
    lat = coalesce(round(p_lat, 4), lat), lng = coalesce(round(p_lng, 4), lng),
    available = available and nullif(btrim(coalesce(p_phone, '')), '') is not null,
    updated_at = now()
  where device_hash = d;
  if nullif(btrim(coalesce(p_phone, '')), '') is null then
    delete from public.seva_listings where member_id = (select id from public.seva_members where device_hash = d);
  end if;
end $$;

-- List me (p_on true) or remove me (false) on one side of one item. Listing needs a phone; max 30 listings.
create or replace function public.seva_listing_set(p_key text, p_kind text, p_item text, p_side text, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
declare m public.seva_members%rowtype;
begin
  select * into m from public.seva_members where device_hash = public.ka_device(p_key);
  if not found then raise exception 'not_joined'; end if;
  if p_side not in ('a', 'b') then raise exception 'bad_side'; end if;
  if not coalesce(p_on, false) then
    delete from public.seva_listings where member_id = m.id and kind = p_kind and item = p_item and side = p_side;
    return;
  end if;
  if m.phone is null then raise exception 'need_phone'; end if;
  if not exists (select 1 from public.seva_items i join public.seva_kinds k on k.id = i.kind
                  where i.kind = p_kind and i.id = p_item and i.active and k.active) then raise exception 'bad_item'; end if;
  if (select count(*) from public.seva_listings where member_id = m.id) >= 30 then raise exception 'too_many'; end if;
  insert into public.seva_listings (member_id, kind, item, side) values (m.id, p_kind, p_item, p_side) on conflict do nothing;
  update public.seva_members set updated_at = now() where id = m.id;
end $$;

create or replace function public.seva_my_listings(p_key text)
returns table (kind text, item text, side text)
language sql stable security definer set search_path = public as $$
  select l.kind, l.item, l.side from public.seva_listings l
    join public.seva_members m on m.id = l.member_id
   where m.device_hash = public.ka_device(p_key)
   order by l.kind, l.item, l.side;
$$;

-- People listed on one side of one item, nearest first when a location is given. Only listed people (who added a phone).
create or replace function public.seva_people(p_kind text, p_item text, p_side text, p_lat numeric, p_lng numeric)
returns table (code text, name text, area text, phone text, km numeric)
language sql stable security definer set search_path = public as $$
  select m.code, m.name, m.area, m.phone,
         case when p_lat is null or p_lng is null or m.lat is null or m.lng is null then null
              else round((111.2 * sqrt(power(m.lat - p_lat, 2) + power((m.lng - p_lng) * cos(radians(p_lat)), 2)))::numeric, 1) end
    from public.seva_listings l join public.seva_members m on m.id = l.member_id
   where l.kind = p_kind and l.item = p_item and l.side = p_side and m.phone is not null
   order by 5 nulls last, m.updated_at desc
   limit 30;
$$;

-- Code lookup now returns the person's listings as "kind:item:side"; phone only if they have any listing.
create or replace function public.seva_lookup(p_code text)
returns table (code text, name text, area text, offers text[], available boolean, phone text)
language sql stable security definer set search_path = public as $$
  select m.code, m.name, m.area,
         coalesce((select array_agg(l.kind || ':' || l.item || ':' || l.side order by l.kind, l.item) from public.seva_listings l where l.member_id = m.id), '{}'),
         exists (select 1 from public.seva_listings l where l.member_id = m.id),
         case when exists (select 1 from public.seva_listings l where l.member_id = m.id) then m.phone end
    from public.seva_members m
   where m.code = upper(btrim(coalesce(p_code, '')));
$$;

revoke all on function public.seva_catalog(), public.seva_profile(text, text, text, numeric, numeric),
  public.seva_listing_set(text, text, text, text, boolean), public.seva_my_listings(text),
  public.seva_people(text, text, text, numeric, numeric) from public;
grant execute on function public.seva_catalog(), public.seva_profile(text, text, text, numeric, numeric),
  public.seva_listing_set(text, text, text, text, boolean), public.seva_my_listings(text),
  public.seva_people(text, text, text, numeric, numeric) to anon, authenticated;
