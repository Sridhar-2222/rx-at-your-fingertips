-- BharoSearch shops on WhatsApp (owner, 25 Nov 2026, PLAN-NEXT "Next build 1"): a shop owner makes their own shop
-- from WhatsApp (SHOP → name → area → type → shop word), adds products by sending a photo with "name price", and
-- customers send the shop word to see the photos and say "I want this". Photos stay in Meta's media storage (30 days);
-- the database keeps only name, price, the Meta media id and its expiry. Expired WhatsApp photos are hidden.
-- Rule 00: medicines are refused per PRODUCT (existing trigger bs_no_medicine), never the person or the number.
-- Additive: new nullable columns, one CHECK, service-role-only bs_wa_* functions. NOT LIVE until the owner says "apply".
-- The bot proves the WhatsApp number (Meta-signed webhook), so bs_wa_* take p_number and are service_role only.

-- 1. Shops can belong to a WhatsApp number (one shop per number), made from the app or from WhatsApp.
alter table public.bs_shops add column if not exists owner_wa text;
alter table public.bs_shops add column if not exists via text not null default 'app';
alter table public.bs_shops drop constraint if exists bs_shops_owner_wa_check;
alter table public.bs_shops add constraint bs_shops_owner_wa_check check (owner_wa is null or owner_wa ~ '^[0-9]{6,15}$');
alter table public.bs_shops drop constraint if exists bs_shops_via_check;
alter table public.bs_shops add constraint bs_shops_via_check check (via in ('app', 'whatsapp'));
create unique index if not exists bs_shops_owner_wa_key on public.bs_shops(owner_wa) where owner_wa is not null;

-- 2. Products added on WhatsApp keep only Meta's media id and when it expires (Meta keeps uploaded media 30 days).
alter table public.bs_products add column if not exists wa_media_id text;
alter table public.bs_products add column if not exists wa_media_expires timestamptz;
alter table public.bs_products drop constraint if exists bs_products_wa_media_check;
alter table public.bs_products add constraint bs_products_wa_media_check check (
  (wa_media_id is null and wa_media_expires is null)
  or (wa_media_id ~ '^[0-9A-Za-z_-]{1,100}$' and wa_media_expires is not null));

-- Visitors and customers never see a WhatsApp product whose photo has expired (the owner still sees it to re-send).
drop policy if exists bs_products_read_public on public.bs_products;
create policy bs_products_read_public on public.bs_products for select to anon using (
  active and (wa_media_expires is null or wa_media_expires > now())
  and exists(select 1 from public.bs_shops s where s.id = shop_id and s.active));
drop policy if exists bs_products_read on public.bs_products;
create policy bs_products_read on public.bs_products for select to authenticated using (
  (active and (wa_media_expires is null or wa_media_expires > now())
   and exists(select 1 from public.bs_shops s where s.id = shop_id and s.active))
  or public.bs_is_owner(shop_id) or (select public.is_platform_owner()));

-- 3. "I want this" from WhatsApp: the customer is a WhatsApp number, not a signed-in account.
alter table public.bs_requests alter column customer_id drop not null;
alter table public.bs_requests add column if not exists customer_wa text;
alter table public.bs_requests drop constraint if exists bs_requests_customer_wa_check;
alter table public.bs_requests add constraint bs_requests_customer_wa_check check (customer_wa is null or customer_wa ~ '^[0-9]{6,15}$');
alter table public.bs_requests drop constraint if exists bs_requests_who_check;
alter table public.bs_requests add constraint bs_requests_who_check check (customer_id is not null or customer_wa is not null);

-- The request limit (20 new per customer per shop) now also counts WhatsApp customers.
create or replace function public.bs_limits() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'bs_products' then
    if (select count(*) from public.bs_products where shop_id = new.shop_id) >= 300 then raise exception 'too_many_products'; end if;
  else
    if (select count(*) from public.bs_requests where shop_id = new.shop_id and status = 'new'
          and ((new.customer_id is not null and customer_id = new.customer_id)
            or (new.customer_wa is not null and customer_wa = new.customer_wa))) >= 20 then
      raise exception 'too_many_requests';
    end if;
  end if;
  return new;
end $$;

-- Trigger functions never need EXECUTE for visitors (the security audit flagged these from 20261125064403/102048).
revoke execute on function public.bs_limits() from public, anon, authenticated;
revoke execute on function public.bs_no_medicine() from public, anon, authenticated;
revoke execute on function public.bs_shop_guard() from public, anon, authenticated;
revoke execute on function public.bs_customer_limit() from public, anon, authenticated;
revoke execute on function public.bs_request_guard() from public, anon, authenticated;
-- Visitors: SELECT only, on the two public-read tables (grants must match RLS; the audit flagged default grants).
revoke all on public.bs_shops, public.bs_products, public.bs_requests from anon;
grant select on public.bs_shops, public.bs_products to anon;
-- Requests are never deleted (no delete policy); the default grant is removed to match.
revoke delete, truncate, references, trigger on public.bs_requests from authenticated;
revoke truncate, references, trigger on public.bs_shops, public.bs_products, public.bs_customers from authenticated;

-- 4. The bot's waiting step for shops.
alter table public.wa_pending drop constraint if exists wa_pending_action_check;
alter table public.wa_pending add constraint wa_pending_action_check
  check (action in ('order', 'pick_shop', 'save_media', 'item_category', 'seva', 'shop'));

-- 5. Bot functions (service role only).
-- Words people already send to the bot can never be a shop word.
create or replace function public.bs_reserved_word(p_word text) returns boolean
language sql immutable set search_path = public as $$
  select upper(p_word) = any (array['MENU','HELLO','HEY','STOP','START','SEVA','JOIN','DEMO','HDEMO','HOTEL','SHOP','MYSHOP',
    'SAVE','LINK','ORDER','UNLINK','YES','ENGLISH','TELUGU','HELP','MORE','SUBSCRIBE','UNSUBSCRIBE','NAMASTE','SEARCH',
    'FIND','AMBULANCE','PATIENT','FAMILY','CHEMIST','PHARMACY','DOCTOR','CLINIC','HOSPITAL','BUSINESS','KIRANA','STORE',
    'DISTRIBUTOR','WHOLESALE','FREE','BUSY','CANCEL','BACK','DONE']);
$$;

-- The shop this number owns (or nothing).
create or replace function public.bs_wa_me(p_number text)
returns table(id uuid, word text, name text, kind text, area text, active boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.word, s.name, s.kind, s.area, s.active from public.bs_shops s where s.owner_wa = p_number;
$$;

-- Owner self-join: one shop per number, shop word unique and not a bot word. Returns the word.
create or replace function public.bs_wa_create_shop(p_number text, p_name text, p_area text, p_kind text, p_word text)
returns text language plpgsql security definer set search_path = public as $$
declare w text := upper(btrim(coalesce(p_word, ''))); n text := btrim(coalesce(p_name, '')); a text := nullif(btrim(coalesce(p_area, '')), '');
begin
  if p_number is null or p_number !~ '^[0-9]{6,15}$' then raise exception 'bad_number'; end if;
  if exists(select 1 from public.bs_shops where owner_wa = p_number) then raise exception 'already_owner'; end if;
  if char_length(n) < 2 or char_length(n) > 60 then raise exception 'bad_name'; end if;
  if a is not null and char_length(a) > 60 then raise exception 'bad_area'; end if;
  if p_kind not in ('matching','sarees','kirana','furniture','hotel','tailor','other') then raise exception 'bad_kind'; end if;
  if w !~ '^[A-Z0-9]{3,12}$' or w ~ '^[0-9]+$' then raise exception 'bad_word'; end if;
  if public.bs_reserved_word(w) then raise exception 'word_reserved'; end if;
  if exists(select 1 from public.bs_shops where word = w) then raise exception 'word_taken'; end if;
  insert into public.bs_shops(word, name, kind, area, owner_wa, owner_phone, via)
  values (w, n, p_kind, a, p_number, '+' || p_number, 'whatsapp');
  return w;
exception when unique_violation then raise exception 'word_taken';
end $$;

-- Add a product from a WhatsApp photo. Medicine words are refused by the bs_no_medicine trigger.
create or replace function public.bs_wa_add_product(p_number text, p_section text, p_name text, p_price_paise bigint,
  p_media_id text, p_expires timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare s uuid; pid uuid;
begin
  select id into s from public.bs_shops where owner_wa = p_number and active;
  if s is null then raise exception 'no_shop'; end if;
  if p_expires is null or p_expires <= now() or p_expires > now() + interval '31 days' then raise exception 'bad_expiry'; end if;
  insert into public.bs_products(shop_id, section, name, price_paise, wa_media_id, wa_media_expires)
  values (s, btrim(p_section), btrim(p_name), p_price_paise, p_media_id, p_expires)
  returning id into pid;
  return pid;
end $$;

-- The owner's products, newest first, with when each photo expires (expired ones included so they can re-send).
create or replace function public.bs_wa_my_products(p_number text)
returns table(id uuid, section text, name text, price_paise bigint, wa_media_expires timestamptz, active boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.section, p.name, p.price_paise, p.wa_media_expires, p.active
  from public.bs_products p join public.bs_shops s on s.id = p.shop_id
  where s.owner_wa = p_number
  order by p.created_at desc limit 50;
$$;

-- The owner switches one of their own products off (kept, never deleted).
create or replace function public.bs_wa_hide_product(p_number text, p_product uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.bs_products p set active = false
  from public.bs_shops s where s.id = p.shop_id and s.owner_wa = p_number and p.id = p_product and p.active;
  return found;
end $$;

-- Requests for the owner's shop, newest first.
create or replace function public.bs_wa_my_requests(p_number text)
returns table(id uuid, product text, customer_wa text, phone text, status text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, p.name, r.customer_wa, r.phone, r.status, r.created_at
  from public.bs_requests r join public.bs_shops s on s.id = r.shop_id
  left join public.bs_products p on p.id = r.product_id
  where s.owner_wa = p_number
  order by r.created_at desc limit 10;
$$;

-- Public shop card for a shop word (active shops only).
create or replace function public.bs_wa_shop(p_word text)
returns table(id uuid, word text, name text, kind text, area text, owner_wa text)
language sql stable security definer set search_path = public as $$
  select s.id, s.word, s.name, s.kind, s.area, s.owner_wa from public.bs_shops s
  where s.word = upper(btrim(p_word)) and s.active;
$$;

-- Sections that have something to show, with counts.
create or replace function public.bs_wa_sections(p_shop uuid)
returns table(section text, items bigint)
language sql stable security definer set search_path = public as $$
  select p.section, count(*) from public.bs_products p join public.bs_shops s on s.id = p.shop_id and s.active
  where p.shop_id = p_shop and p.active and (p.wa_media_expires is null or p.wa_media_expires > now())
  group by p.section order by min(p.created_at);
$$;

-- Products a customer may see (active, photo not expired), 5 at a time.
create or replace function public.bs_wa_products(p_shop uuid, p_section text, p_offset int)
returns table(id uuid, name text, price_paise bigint, wa_media_id text, photo_path text)
language sql stable security definer set search_path = public as $$
  select p.id, p.name, p.price_paise, p.wa_media_id, p.photo_path
  from public.bs_products p join public.bs_shops s on s.id = p.shop_id and s.active
  where p.shop_id = p_shop and p.section = p_section and p.active
    and (p.wa_media_expires is null or p.wa_media_expires > now())
  order by p.created_at desc, p.id
  offset greatest(coalesce(p_offset, 0), 0) limit 5;
$$;

-- "I want this" from a WhatsApp customer. Returns the shop owner's number (for the alert) and the product name.
create or replace function public.bs_wa_request(p_customer text, p_product uuid)
returns table(owner_wa text, shop_name text, product text)
language plpgsql security definer set search_path = public as $$
declare pr record;
begin
  if p_customer is null or p_customer !~ '^[0-9]{6,15}$' then raise exception 'bad_number'; end if;
  select p.id, p.name, p.shop_id, s.name as shop_name, s.owner_wa into pr
  from public.bs_products p join public.bs_shops s on s.id = p.shop_id and s.active
  where p.id = p_product and p.active and (p.wa_media_expires is null or p.wa_media_expires > now());
  if pr.id is null then raise exception 'not_found'; end if;
  insert into public.bs_requests(shop_id, product_id, customer_id, customer_wa, phone, status)
  values (pr.shop_id, pr.id, null, p_customer, '+' || p_customer, 'new');
  return query select pr.owner_wa, pr.shop_name, pr.name;
end $$;

do $$ declare f text; begin
  foreach f in array array[
    'public.bs_reserved_word(text)', 'public.bs_wa_me(text)', 'public.bs_wa_create_shop(text,text,text,text,text)',
    'public.bs_wa_add_product(text,text,text,bigint,text,timestamptz)', 'public.bs_wa_my_products(text)',
    'public.bs_wa_hide_product(text,uuid)', 'public.bs_wa_my_requests(text)', 'public.bs_wa_shop(text)',
    'public.bs_wa_sections(uuid)', 'public.bs_wa_products(uuid,text,integer)', 'public.bs_wa_request(text,uuid)']
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
