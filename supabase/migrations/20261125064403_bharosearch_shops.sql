-- BharoSearch Shop (owner, 25 Nov 2026: "complete app for a shop, matching centre, catalog, interface for
-- customer and owner, make me an admin, a tab for edit for the owner and for the customer").
-- Generic shops of any kind (template = kind). Admin = platform owner. Owner edits only their own shop.
-- Customers read active shops/products publicly and send "I want this" requests when signed in.
-- Medicines are refused per product (never the person): trigger on product text.

create table public.bs_shops (
  id uuid primary key default gen_random_uuid(),
  word text not null unique check (word ~ '^[A-Z0-9]{3,12}$'),
  name text not null check (char_length(name) between 2 and 60),
  kind text not null default 'matching' check (kind in ('matching','sarees','kirana','furniture','hotel','tailor','other')),
  area text check (area is null or char_length(area) <= 60),
  owner_id uuid references auth.users(id) on delete set null,
  owner_phone text check (owner_phone is null or owner_phone ~ '^[0-9+ -]{6,20}$'),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index bs_shops_owner_idx on public.bs_shops(owner_id);

create table public.bs_products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.bs_shops(id) on delete cascade,
  section text not null check (char_length(section) between 1 and 40),
  name text not null check (char_length(name) between 2 and 80),
  price_paise bigint check (price_paise is null or price_paise between 0 and 100000000000),
  colour text check (colour is null or char_length(colour) <= 30),
  fabric text check (fabric is null or char_length(fabric) <= 40),
  note text check (note is null or char_length(note) <= 200),
  photo_path text check (photo_path is null or char_length(photo_path) <= 200),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index bs_products_shop_idx on public.bs_products(shop_id, section);

create table public.bs_requests (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.bs_shops(id) on delete cascade,
  product_id uuid references public.bs_products(id) on delete set null,
  customer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_name text check (customer_name is null or char_length(customer_name) <= 60),
  phone text check (phone is null or phone ~ '^[0-9+ -]{6,20}$'),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'new' check (status in ('new','called','done','cancelled')),
  created_at timestamptz not null default now()
);
create index bs_requests_shop_idx on public.bs_requests(shop_id, created_at desc);
create index bs_requests_customer_idx on public.bs_requests(customer_id);
create index bs_requests_product_idx on public.bs_requests(product_id);

create or replace function public.bs_is_owner(p_shop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.bs_shops where id = p_shop and owner_id = auth.uid());
$$;

-- Medicine check: product text only. Refuses the product, never the shop or person.
create or replace function public.bs_no_medicine() returns trigger language plpgsql set search_path = public as $$
declare t text := lower(coalesce(new.name,'') || ' ' || coalesce(new.section,'') || ' ' || coalesce(new.note,'') || ' ' || coalesce(new.fabric,''));
begin
  if t ~ '(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\m[0-9]+ ?mg\M|\mmg\M|prescription|\mrx\M|drug)'
     or t ~ '(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)' then
    raise exception 'medicine_not_allowed';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger bs_products_no_medicine before insert or update on public.bs_products
  for each row execute function public.bs_no_medicine();

-- Limits: 300 products per shop; 20 open requests per customer per shop.
create or replace function public.bs_limits() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'bs_products' then
    if (select count(*) from public.bs_products where shop_id = new.shop_id) >= 300 then raise exception 'too_many_products'; end if;
  else
    if (select count(*) from public.bs_requests where shop_id = new.shop_id and customer_id = new.customer_id and status = 'new') >= 20 then
      raise exception 'too_many_requests';
    end if;
  end if;
  return new;
end $$;
create trigger bs_products_limit before insert on public.bs_products for each row execute function public.bs_limits();
create trigger bs_requests_limit before insert on public.bs_requests for each row execute function public.bs_limits();

-- Owners cannot change who owns the shop, its word or its on/off switch; only the admin can.
create or replace function public.bs_shop_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if not public.is_platform_owner() and (new.owner_id is distinct from old.owner_id or new.word <> old.word or new.active <> old.active) then
    raise exception 'admin_only';
  end if;
  return new;
end $$;
create trigger bs_shops_guard before update on public.bs_shops for each row execute function public.bs_shop_guard();

alter table public.bs_shops enable row level security;
alter table public.bs_products enable row level security;
alter table public.bs_requests enable row level security;

create policy bs_shops_read_public on public.bs_shops for select to anon using (active);
create policy bs_shops_read on public.bs_shops for select to authenticated using (active or owner_id = (select auth.uid()) or (select public.is_platform_owner()));
create policy bs_shops_admin_insert on public.bs_shops for insert to authenticated with check ((select public.is_platform_owner()));
create policy bs_shops_update on public.bs_shops for update to authenticated
  using (owner_id = (select auth.uid()) or (select public.is_platform_owner()))
  with check (owner_id = (select auth.uid()) or (select public.is_platform_owner()));
create policy bs_shops_admin_delete on public.bs_shops for delete to authenticated using ((select public.is_platform_owner()));

create policy bs_products_read_public on public.bs_products for select to anon using (
  active and exists(select 1 from public.bs_shops s where s.id = shop_id and s.active));
create policy bs_products_read on public.bs_products for select to authenticated using (
  (active and exists(select 1 from public.bs_shops s where s.id = shop_id and s.active))
  or public.bs_is_owner(shop_id) or (select public.is_platform_owner()));
create policy bs_products_write on public.bs_products for all to authenticated
  using (public.bs_is_owner(shop_id) or (select public.is_platform_owner()))
  with check (public.bs_is_owner(shop_id) or (select public.is_platform_owner()));

create policy bs_requests_insert on public.bs_requests for insert to authenticated with check (
  customer_id = (select auth.uid()) and status = 'new'
  and exists(select 1 from public.bs_shops s where s.id = shop_id and s.active));
create policy bs_requests_read on public.bs_requests for select to authenticated using (
  customer_id = (select auth.uid()) or public.bs_is_owner(shop_id) or (select public.is_platform_owner()));
create policy bs_requests_update on public.bs_requests for update to authenticated
  using (customer_id = (select auth.uid()) or public.bs_is_owner(shop_id) or (select public.is_platform_owner()))
  with check (customer_id = (select auth.uid()) or public.bs_is_owner(shop_id) or (select public.is_platform_owner()));

revoke execute on function public.bs_is_owner(uuid) from public, anon;
grant execute on function public.bs_is_owner(uuid) to authenticated;
grant select on public.bs_shops, public.bs_products to anon, authenticated;
grant insert, update, delete on public.bs_shops, public.bs_products to authenticated;
grant select, insert, update on public.bs_requests to authenticated;

-- Photos: public to view (catalogue), only the shop's owner or the admin can upload into <shop id>/...
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('bs-photos', 'bs-photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create or replace function public.bs_photo_ok(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select (storage.foldername(p_name))[1] ~ '^[0-9a-f-]{36}$'
     and (public.is_platform_owner() or public.bs_is_owner(((storage.foldername(p_name))[1])::uuid));
$$;
revoke execute on function public.bs_photo_ok(text) from public, anon;
grant execute on function public.bs_photo_ok(text) to authenticated;
create policy bs_photos_insert on storage.objects for insert to authenticated with check (bucket_id = 'bs-photos' and public.bs_photo_ok(name));
create policy bs_photos_update on storage.objects for update to authenticated using (bucket_id = 'bs-photos' and public.bs_photo_ok(name));
create policy bs_photos_delete on storage.objects for delete to authenticated using (bucket_id = 'bs-photos' and public.bs_photo_ok(name));

-- Admin sets a shop's owner by the owner's sign-in email (the owner must have signed in once).
create or replace function public.bs_set_owner(p_shop uuid, p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if not public.is_platform_owner() then raise exception 'admin_only'; end if;
  select id into u from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if u is null then return 'not_found'; end if;
  update public.bs_shops set owner_id = u where id = p_shop;
  return 'ok';
end $$;
revoke execute on function public.bs_set_owner(uuid, text) from public, anon;
grant execute on function public.bs_set_owner(uuid, text) to authenticated;

-- Owner's own customer list (owner, 25 Nov 2026: "customer data ... filled through voice: Sridhar 55, Karimnagar,
-- phone number, and then the search option"). Only that shop's owner and the admin can see or change it.
create table public.bs_customers (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.bs_shops(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  age int check (age is null or age between 1 and 120),
  place text check (place is null or char_length(place) <= 60),
  phone text check (phone is null or phone ~ '^[0-9+ -]{6,20}$'),
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index bs_customers_shop_idx on public.bs_customers(shop_id, name);
alter table public.bs_customers enable row level security;
create policy bs_customers_own on public.bs_customers for all to authenticated
  using (public.bs_is_owner(shop_id) or (select public.is_platform_owner()))
  with check (public.bs_is_owner(shop_id) or (select public.is_platform_owner()));
revoke all on public.bs_customers from anon;
grant select, insert, update, delete on public.bs_customers to authenticated;
create or replace function public.bs_customer_limit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.bs_customers where shop_id = new.shop_id) >= 5000 then raise exception 'too_many_customers'; end if;
  return new;
end $$;
create trigger bs_customers_limit before insert on public.bs_customers for each row execute function public.bs_customer_limit();
