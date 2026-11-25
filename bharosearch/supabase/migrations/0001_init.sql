-- BharoSearch (owner, 25 Nov 2026: "set up Supabase new project separate", "BharoSearch shops only").
-- A separate Supabase project for WhatsApp shops only: the bot's own tables + the shop tables. No sign-in, no app,
-- no patient or pharmacy data. Only the Edge Function (service role) reads or writes; visitors get nothing.
-- The bs_wa_* functions are the same as Rx Fingertip's migration 20261125140000_bs_whatsapp_shops (section 5 below).
-- Rule 00: medicines are refused per PRODUCT (trigger bs_no_medicine), never the person or the number.

-- ---- Bot tables (same columns the smooth-responder handler uses) ----
create table public.whatsapp_webhook_queue (id bigint generated always as identity primary key, event_key text not null unique,
  payload jsonb not null, status text not null default 'pending' check (status in ('pending','processing','completed','failed')),
  attempts integer not null default 0, created_at timestamptz not null default now(), available_at timestamptz not null default now(),
  processed_at timestamptz, last_error text);
create index whatsapp_webhook_queue_pending_idx on public.whatsapp_webhook_queue (available_at, created_at) where status = 'pending';
create table public.wa_contacts (wa_number text primary key, opted_in boolean not null default true, lang text not null default 'te',
  opted_out_at timestamptz, last_inbound_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  segment text check (segment in ('patient','chemist','distributor','doctor','hospital','business','visitor')), segment_at timestamptz);
create table public.wa_events (id bigserial primary key, wa_message_id text not null unique, from_number text not null, kind text not null,
  intent text, received_at timestamptz not null default now(), processed_at timestamptz, processing_error text);
create table public.wa_outbound (id bigserial primary key, to_number text not null, kind text not null, template_name text, reply_to text unique,
  wa_message_id text unique, status text not null default 'dry_run', status_at timestamptz, error text, created_at timestamptz not null default now());
create table public.wa_pending (wa_number text primary key check (wa_number ~ '^[0-9]{6,15}$'), action text not null check (action in ('shop')),
  payload jsonb not null default '{}'::jsonb, expires_at timestamptz not null);
create table public.whatsapp_inbox (id bigint generated always as identity primary key, wa_message_id text not null unique, phone_number_id text,
  from_number text not null, contact_name text, msg_type text, text_body text, media_id text, sent_at timestamptz,
  received_at timestamptz not null default now(), raw jsonb);
create table public.whatsapp_status (id bigint generated always as identity primary key, wa_message_id text, phone_number_id text, recipient text,
  status text, error_code integer, error_title text, error_message text, error_details text, status_at timestamptz,
  received_at timestamptz not null default now(), raw jsonb);

-- ---- Shop tables ----
create table public.bs_shops (
  id uuid primary key default gen_random_uuid(),
  word text not null unique check (word ~ '^[A-Z0-9]{3,12}$'),
  name text not null check (char_length(name) between 2 and 60),
  kind text not null default 'other' check (kind in ('matching','sarees','kirana','furniture','hotel','tailor','other')),
  area text check (area is null or char_length(area) <= 60),
  owner_wa text check (owner_wa is null or owner_wa ~ '^[0-9]{6,15}$'),
  owner_phone text check (owner_phone is null or owner_phone ~ '^[0-9+ -]{6,20}$'),
  via text not null default 'whatsapp' check (via in ('app','whatsapp')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index bs_shops_owner_wa_key on public.bs_shops(owner_wa) where owner_wa is not null;
create table public.bs_products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.bs_shops(id) on delete cascade,
  section text not null check (char_length(section) between 1 and 40),
  name text not null check (char_length(name) between 2 and 80),
  price_paise bigint check (price_paise is null or price_paise between 0 and 100000000000),
  note text check (note is null or char_length(note) <= 200),
  photo_path text check (photo_path is null or char_length(photo_path) <= 200),
  wa_media_id text, wa_media_expires timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bs_products_wa_media_check check ((wa_media_id is null and wa_media_expires is null)
    or (wa_media_id ~ '^[0-9A-Za-z_-]{1,100}$' and wa_media_expires is not null))
);
create index bs_products_shop_idx on public.bs_products(shop_id, section);
create table public.bs_requests (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.bs_shops(id) on delete cascade,
  product_id uuid references public.bs_products(id) on delete set null,
  customer_id uuid,
  customer_wa text check (customer_wa is null or customer_wa ~ '^[0-9]{6,15}$'),
  customer_name text check (customer_name is null or char_length(customer_name) <= 60),
  phone text check (phone is null or phone ~ '^[0-9+ -]{6,20}$'),
  note text check (note is null or char_length(note) <= 300),
  status text not null default 'new' check (status in ('new','called','done','cancelled')),
  created_at timestamptz not null default now(),
  constraint bs_requests_who_check check (customer_id is not null or customer_wa is not null)
);
create index bs_requests_shop_idx on public.bs_requests(shop_id, created_at desc);
create index bs_requests_product_idx on public.bs_requests(product_id);

-- Medicine words refused per product (same rule as Rx Fingertip).
create or replace function public.bs_no_medicine() returns trigger language plpgsql set search_path = public as $$
declare t text := lower(coalesce(new.name,'') || ' ' || coalesce(new.section,'') || ' ' || coalesce(new.note,''));
begin
  if t ~ '(tablet|capsule|syrup|injection|ointment|medicine|antibiotic|paracetamol|dolo|\m[0-9]+ ?mg\M|\mmg\M|prescription|\mrx\M|drug)'
     or t ~ '(మాత్ర|మందు|సిరప్|ఇంజెక్షన్|టాబ్లెట్)' then
    raise exception 'medicine_not_allowed';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger bs_products_no_medicine before insert or update on public.bs_products for each row execute function public.bs_no_medicine();

-- 300 products per shop; 20 open requests per customer number per shop.
create or replace function public.bs_limits() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'bs_products' then
    if (select count(*) from public.bs_products where shop_id = new.shop_id) >= 300 then raise exception 'too_many_products'; end if;
  else
    if (select count(*) from public.bs_requests where shop_id = new.shop_id and status = 'new' and customer_wa = new.customer_wa) >= 20 then
      raise exception 'too_many_requests';
    end if;
  end if;
  return new;
end $$;
create trigger bs_products_limit before insert on public.bs_products for each row execute function public.bs_limits();
create trigger bs_requests_limit before insert on public.bs_requests for each row execute function public.bs_limits();

-- Locked down: RLS on, no policies, no grants for visitors or signed-in users. The Edge Function uses the service role.
do $$ declare t text; begin
  foreach t in array array['whatsapp_webhook_queue','wa_contacts','wa_events','wa_outbound','wa_pending','whatsapp_inbox','whatsapp_status',
    'bs_shops','bs_products','bs_requests'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;
grant usage, select on all sequences in schema public to service_role;
revoke execute on function public.bs_no_medicine() from public, anon, authenticated;
revoke execute on function public.bs_limits() from public, anon, authenticated;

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
