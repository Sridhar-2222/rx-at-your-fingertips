-- Rx Desk AI (owner job card "RX DESK: ADVANCED CHEMIST AI DEVELOPMENT", 5 Dec 2026). Additive only: no existing
-- table, row, policy or function changes. Rules mirrored in src/lib/rxd-ai.ts (bun tests); SQL checks in
-- supabase/tests/99zzc_rxd_shop_ai.sql.
--
-- 1. rxd_products: the shop's own product library (composition, form, route, release, purchase price, MRP, rack,
--    distributor), linked to a shop_stock_entries row when there is one. A composition is never guessed: it only
--    counts as verified after an owner/admin or a qualified pharmacist (rxd_staff.pharmacist) ticks it, and any later
--    change to it clears that tick.
-- 2. rxd_composition_library: shared, verified brand -> composition facts, learnt only from verified shop products.
--    It holds NO shop id, price, stock or person, so no pharmacy's data is exposed. A suggestion from it must still
--    be checked against the pack before it is saved in a shop.
-- 3. rxd_owner_rules: the owner's standing instructions (needs approval, purchase limit, weekly check, remind staff,
--    note). Staff can read them; only owner/admin add, change or revoke. Revoked rules are kept (history).
-- 4. rxd_patient_purchases: what a registered, consented patient bought (patient_register). Readable only by
--    owner/admin, a qualified pharmacist, or the person who recorded it. A record of a purchase, never a
--    prescription or proof the medicine was taken.
-- 5. rxd_questions: staff questions the assistant could not answer, escalated to the owner/admin.
-- 6. rxd_feature_requests: "నాకు కావాలి" requests with a step history (received -> ... -> active), handled by the
--    platform owner; the chemist sees each step and gives feedback.
-- 7. Feature flags: rxd_features (+ version/previous version for rollback), rxd_feature_groups,
--    rxd_feature_grants; rxd_my_features(shop) is the only read for shops. Only the platform owner changes them.
--    Flags switch reviewed, merged code on or off per shop; they never run code.
-- Money in paise. Rollback lines at the bottom.

-- ---------- helpers ----------
-- Owner/admin, or a staff member the owner marked as qualified pharmacist.
create or replace function public.rxd_can_verify(p_business uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_business_admin(p_business)
      or exists (select 1 from public.rxd_staff s join public.business_members m on m.business_id = s.business_id and m.user_id = s.user_id
                 where s.business_id = p_business and s.user_id = auth.uid() and s.pharmacist) $$;

-- Ingredients: [{"name":"paracetamol","strength":650,"unit":"mg"}, ...] (same rules as ingredientsProblem in rxd-ai.ts)
create or replace function public.rxd_ingredients_ok(p jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
declare e jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 8 then return false; end if;
  for e in select * from jsonb_array_elements(p) loop
    if jsonb_typeof(e) <> 'object' then return false; end if;
    if (select count(*) from jsonb_object_keys(e) k where k not in ('name','strength','unit')) > 0 then return false; end if;
    if jsonb_typeof(e->'name') <> 'string' or (e->>'name') !~ '^[a-z0-9][a-z0-9 ()+,./-]{1,79}$' then return false; end if;
    if e ? 'strength' and e->'strength' <> 'null'::jsonb then
      if jsonb_typeof(e->'strength') <> 'number' or (e->>'strength')::numeric <= 0 or (e->>'strength')::numeric > 1000000 then return false; end if;
      if coalesce(e->>'unit', '') not in ('mg','mcg','g','ml','iu','%','mg/ml','mg/5ml','mcg/ml','iu/ml','mcg/dose','mg/g') then return false; end if;
    elsif e ? 'unit' and e->'unit' <> 'null'::jsonb then return false;
    end if;
  end loop;
  return true;
end $$;

-- Canonical composition key: ingredients sorted by name, "name strength unit" joined by " + ". Mirrors compositionKey().
create or replace function public.rxd_composition_key(p jsonb) returns text
language sql immutable set search_path = public as $$
  select coalesce(string_agg(btrim(e->>'name') || coalesce(' ' || trim_scale((e->>'strength')::numeric)::text || ' ' || (e->>'unit'), ''), ' + ' order by btrim(e->>'name'), (e->>'strength')::numeric), '')
  from jsonb_array_elements(coalesce(p, '[]'::jsonb)) e $$;

create or replace function public.rxd_ai_log(p_business uuid, p_type text, p_entity uuid, p_action text, p_details jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, p_type, p_entity, p_action, coalesce(p_details, '{}'::jsonb)) $$;

-- ---------- 1. shop product library ----------
create table public.rxd_products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  stock_entry_id uuid references public.shop_stock_entries(id) on delete set null,
  product_name text not null check (length(btrim(product_name)) between 2 and 120),
  manufacturer text check (manufacturer is null or length(manufacturer) <= 120),
  form text check (form is null or form in ('tablet','capsule','syrup','suspension','drops','injection','cream','ointment','gel','inhaler','powder','sachet','spray','patch','solution','suppository','other')),
  route text check (route is null or route in ('oral','topical','injection','inhalation','eye','ear','nasal','rectal','vaginal','other')),
  release text check (release is null or release in ('ir','sr','er','cr','dr','mr','od')),
  ingredients jsonb not null default '[]'::jsonb check (public.rxd_ingredients_ok(ingredients)),
  composition_key text generated always as (public.rxd_composition_key(ingredients)) stored,
  purchase_price_paise bigint check (purchase_price_paise is null or purchase_price_paise between 0 and 100000000),
  mrp_paise bigint check (mrp_paise is null or mrp_paise between 0 and 100000000),
  rack text check (rack is null or length(rack) <= 40),
  distributor text check (distributor is null or length(distributor) <= 120),
  source text not null default 'manual' check (source in ('manual','voice','photo','invoice','excel','register','list','library')),
  composition_verified boolean not null default false,
  verified_by uuid,
  verified_at timestamptz,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_by uuid,
  updated_at timestamptz not null default now()
);
create index rxd_products_business on public.rxd_products (business_id, composition_key);
create unique index rxd_products_stock_entry on public.rxd_products (stock_entry_id) where stock_entry_id is not null;
alter table public.rxd_products enable row level security;
create policy rxd_products_read on public.rxd_products for select to authenticated using (public.is_business_member(business_id));
revoke all on public.rxd_products from anon, authenticated;
grant select on public.rxd_products to authenticated;
grant all on public.rxd_products to service_role;

-- ---------- 2. shared verified composition library (no shop data) ----------
create table public.rxd_composition_library (
  id uuid primary key default gen_random_uuid(),
  brand_key text not null check (length(brand_key) between 2 and 120),
  brand text not null check (length(brand) between 2 and 120),
  manufacturer text,
  form text,
  route text,
  release text,
  ingredients jsonb not null check (public.rxd_ingredients_ok(ingredients) and jsonb_array_length(ingredients) > 0),
  composition_key text not null,
  confirmations int not null default 1 check (confirmations >= 1),
  updated_at timestamptz not null default now(),
  unique (brand_key, composition_key, form)
);
alter table public.rxd_composition_library enable row level security;
create policy rxd_library_read on public.rxd_composition_library for select to authenticated using (true);
revoke all on public.rxd_composition_library from anon, authenticated;
grant select on public.rxd_composition_library to authenticated;
grant all on public.rxd_composition_library to service_role;

create or replace function public.rxd_brand_key(p text) returns text
language sql immutable set search_path = public as $$ select btrim(regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]+', ' ', 'g')) $$;

-- Save (create or change) a product. Any member. Changing the composition, form, route or release clears the
-- verified tick; p_id null = new. p fields: product_name, manufacturer, form, route, release, ingredients,
-- purchase_price_paise, mrp_paise, rack, distributor, source, stock_entry_id.
create or replace function public.rxd_save_product(p_business uuid, p_id uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.rxd_products; v_id uuid; v_entry uuid := nullif(p->>'stock_entry_id', '')::uuid; v_changed boolean;
begin
  if not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  if jsonb_typeof(coalesce(p, 'null')) <> 'object' then raise exception 'bad_input'; end if;
  if (select count(*) from jsonb_object_keys(p) k where k not in ('product_name','manufacturer','form','route','release','ingredients','purchase_price_paise','mrp_paise','rack','distributor','source','stock_entry_id')) > 0 then raise exception 'bad_input'; end if;
  if v_entry is not null and not exists (select 1 from public.shop_stock_entries where id = v_entry and business_id = p_business) then raise exception 'bad_entry'; end if;
  if p_id is null then
    if (select count(*) from public.rxd_products where business_id = p_business) >= 20000 then raise exception 'too_many'; end if;
    insert into public.rxd_products(business_id, stock_entry_id, product_name, manufacturer, form, route, release, ingredients, purchase_price_paise, mrp_paise, rack, distributor, source, created_by)
    values (p_business, v_entry, btrim(p->>'product_name'), nullif(btrim(p->>'manufacturer'), ''), nullif(p->>'form', ''), nullif(p->>'route', ''), nullif(p->>'release', ''),
            coalesce(p->'ingredients', '[]'::jsonb), (p->>'purchase_price_paise')::bigint, (p->>'mrp_paise')::bigint, nullif(btrim(p->>'rack'), ''), nullif(btrim(p->>'distributor'), ''),
            coalesce(nullif(p->>'source', ''), 'manual'), auth.uid())
    returning id into v_id;
    perform public.rxd_ai_log(p_business, 'rxd_product', v_id, 'create', jsonb_build_object('source', coalesce(p->>'source', 'manual')));
    return v_id;
  end if;
  select * into r from public.rxd_products where id = p_id;
  if r.id is null or r.business_id <> p_business then raise exception 'not_allowed'; end if;
  v_changed := (p ? 'ingredients' and p->'ingredients' is distinct from r.ingredients)
    or (p ? 'form' and nullif(p->>'form', '') is distinct from r.form)
    or (p ? 'route' and nullif(p->>'route', '') is distinct from r.route)
    or (p ? 'release' and nullif(p->>'release', '') is distinct from r.release);
  update public.rxd_products set
    stock_entry_id = case when p ? 'stock_entry_id' then v_entry else stock_entry_id end,
    product_name = case when p ? 'product_name' then btrim(p->>'product_name') else product_name end,
    manufacturer = case when p ? 'manufacturer' then nullif(btrim(p->>'manufacturer'), '') else manufacturer end,
    form = case when p ? 'form' then nullif(p->>'form', '') else form end,
    route = case when p ? 'route' then nullif(p->>'route', '') else route end,
    release = case when p ? 'release' then nullif(p->>'release', '') else release end,
    ingredients = case when p ? 'ingredients' then coalesce(p->'ingredients', '[]'::jsonb) else ingredients end,
    purchase_price_paise = case when p ? 'purchase_price_paise' then (p->>'purchase_price_paise')::bigint else purchase_price_paise end,
    mrp_paise = case when p ? 'mrp_paise' then (p->>'mrp_paise')::bigint else mrp_paise end,
    rack = case when p ? 'rack' then nullif(btrim(p->>'rack'), '') else rack end,
    distributor = case when p ? 'distributor' then nullif(btrim(p->>'distributor'), '') else distributor end,
    composition_verified = case when v_changed then false else composition_verified end,
    verified_by = case when v_changed then null else verified_by end,
    verified_at = case when v_changed then null else verified_at end,
    updated_by = auth.uid(), updated_at = now()
  where id = p_id;
  perform public.rxd_ai_log(p_business, 'rxd_product', p_id, 'update', jsonb_build_object('composition_changed', v_changed));
  return p_id;
end $$;

-- Verify a product's composition against the pack (owner/admin or qualified pharmacist). Also teaches the shared
-- library (brand + composition only).
create or replace function public.rxd_verify_product(p_id uuid, p_checked boolean) returns text
language plpgsql security definer set search_path = public as $$
declare r public.rxd_products;
begin
  select * into r from public.rxd_products where id = p_id;
  if r.id is null or not public.rxd_can_verify(r.business_id) then raise exception 'not_allowed'; end if;
  if not coalesce(p_checked, false) then raise exception 'confirm_needed'; end if;
  if jsonb_array_length(r.ingredients) = 0 or r.form is null or r.route is null then raise exception 'composition_incomplete'; end if;
  update public.rxd_products set composition_verified = true, verified_by = auth.uid(), verified_at = now() where id = p_id;
  insert into public.rxd_composition_library(brand_key, brand, manufacturer, form, route, release, ingredients, composition_key)
  values (public.rxd_brand_key(r.product_name), r.product_name, r.manufacturer, r.form, r.route, r.release, r.ingredients, r.composition_key)
  on conflict (brand_key, composition_key, form) do update set confirmations = public.rxd_composition_library.confirmations + 1, updated_at = now();
  perform public.rxd_ai_log(r.business_id, 'rxd_product', p_id, 'verify', '{}');
  return 'ok';
end $$;

-- ---------- 3. owner's standing instructions ----------
create table public.rxd_owner_rules (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  kind text not null check (kind in ('needs_approval','purchase_limit','weekly_check','remind_staff','note')),
  text text not null check (length(btrim(text)) between 3 and 300),
  params jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  updated_by uuid,
  updated_at timestamptz not null default now(),
  revoked_by uuid,
  revoked_at timestamptz
);
create index rxd_owner_rules_business on public.rxd_owner_rules (business_id, active);
alter table public.rxd_owner_rules enable row level security;
create policy rxd_rules_read on public.rxd_owner_rules for select to authenticated using (public.is_business_member(business_id));
revoke all on public.rxd_owner_rules from anon, authenticated;
grant select on public.rxd_owner_rules to authenticated;
grant all on public.rxd_owner_rules to service_role;

-- Same rules as ruleProblem() in rxd-ai.ts.
create or replace function public.rxd_rule_params_ok(p_kind text, p jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
begin
  if p is null or jsonb_typeof(p) <> 'object' then return false; end if;
  if p_kind = 'needs_approval' then
    return (select count(*) from jsonb_object_keys(p) k where k <> 'product') = 0
      and jsonb_typeof(p->'product') = 'string' and length(btrim(p->>'product')) between 2 and 120;
  elsif p_kind = 'purchase_limit' then
    return (select count(*) from jsonb_object_keys(p) k where k <> 'rupees') = 0
      and jsonb_typeof(p->'rupees') = 'number' and (p->>'rupees')::numeric between 1 and 10000000;
  elsif p_kind = 'weekly_check' then
    return (select count(*) from jsonb_object_keys(p) k where k not in ('weekday','what')) = 0
      and jsonb_typeof(p->'weekday') = 'number' and (p->>'weekday')::numeric in (0,1,2,3,4,5,6)
      and coalesce(p->>'what', '') in ('expiry','stock','returns','dues');
  elsif p_kind = 'remind_staff' then
    return (select count(*) from jsonb_object_keys(p) k where k not in ('what','weekday')) = 0
      and coalesce(p->>'what', '') in ('returns','expiry','shortage','closing','other')
      and (not p ? 'weekday' or (jsonb_typeof(p->'weekday') = 'number' and (p->>'weekday')::numeric in (0,1,2,3,4,5,6)));
  elsif p_kind = 'note' then
    return p = '{}'::jsonb;
  end if;
  return false;
end $$;

create or replace function public.rxd_save_rule(p_business uuid, p_id uuid, p_kind text, p_text text, p_params jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare r public.rxd_owner_rules; v_id uuid;
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if not public.rxd_rule_params_ok(p_kind, coalesce(p_params, '{}'::jsonb)) then raise exception 'bad_rule'; end if;
  if length(btrim(coalesce(p_text, ''))) not between 3 and 300 then raise exception 'bad_rule'; end if;
  if p_id is null then
    if (select count(*) from public.rxd_owner_rules where business_id = p_business and active) >= 100 then raise exception 'too_many'; end if;
    insert into public.rxd_owner_rules(business_id, kind, text, params, created_by) values (p_business, p_kind, btrim(p_text), coalesce(p_params, '{}'::jsonb), auth.uid()) returning id into v_id;
    perform public.rxd_ai_log(p_business, 'rxd_rule', v_id, 'create', jsonb_build_object('kind', p_kind));
    return v_id;
  end if;
  select * into r from public.rxd_owner_rules where id = p_id;
  if r.id is null or r.business_id <> p_business or not r.active then raise exception 'not_allowed'; end if;
  update public.rxd_owner_rules set kind = p_kind, text = btrim(p_text), params = coalesce(p_params, '{}'::jsonb), updated_by = auth.uid(), updated_at = now() where id = p_id;
  perform public.rxd_ai_log(p_business, 'rxd_rule', p_id, 'update', jsonb_build_object('kind', p_kind, 'before', r.text));
  return p_id;
end $$;

create or replace function public.rxd_revoke_rule(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare r public.rxd_owner_rules;
begin
  select * into r from public.rxd_owner_rules where id = p_id;
  if r.id is null or not public.is_business_admin(r.business_id) then raise exception 'not_allowed'; end if;
  if not r.active then return 'ok'; end if;
  update public.rxd_owner_rules set active = false, revoked_by = auth.uid(), revoked_at = now() where id = p_id;
  perform public.rxd_ai_log(r.business_id, 'rxd_rule', p_id, 'revoke', '{}');
  return 'ok';
end $$;

-- ---------- 4. patient purchase memory ----------
create table public.rxd_patient_purchases (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  patient_id uuid not null references public.patient_register(id) on delete cascade,
  product_name text not null check (length(btrim(product_name)) between 2 and 120),
  rxd_product_id uuid references public.rxd_products(id) on delete set null,
  stock_entry_id uuid references public.shop_stock_entries(id) on delete set null,
  qty numeric not null check (qty > 0 and qty <= 10000),
  unit text check (unit is null or unit in ('strip','tablet','capsule','bottle','tube','pack','vial','unit')),
  sold_on date not null check (sold_on >= date '2000-01-01'),
  note text check (note is null or length(note) <= 200),
  recorded_by uuid not null,
  created_at timestamptz not null default now()
);
create index rxd_pp_patient on public.rxd_patient_purchases (business_id, patient_id, sold_on desc);
alter table public.rxd_patient_purchases enable row level security;
create policy rxd_pp_read on public.rxd_patient_purchases for select to authenticated
  using (public.is_business_member(business_id) and (public.rxd_can_verify(business_id) or recorded_by = auth.uid()));
revoke all on public.rxd_patient_purchases from anon, authenticated;
grant select on public.rxd_patient_purchases to authenticated;
grant all on public.rxd_patient_purchases to service_role;

create or replace function public.rxd_add_patient_purchase(p_business uuid, p_patient uuid, p_product text, p_qty numeric, p_unit text, p_sold_on date, p_product_id uuid, p_entry uuid, p_note text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.patient_register where id = p_patient and business_id = p_business and consent_at is not null) then raise exception 'no_consent'; end if;
  if p_sold_on is null or p_sold_on > current_date + 1 then raise exception 'bad_date'; end if;
  if p_product_id is not null and not exists (select 1 from public.rxd_products where id = p_product_id and business_id = p_business) then raise exception 'bad_product'; end if;
  if p_entry is not null and not exists (select 1 from public.shop_stock_entries where id = p_entry and business_id = p_business) then raise exception 'bad_entry'; end if;
  insert into public.rxd_patient_purchases(business_id, patient_id, product_name, rxd_product_id, stock_entry_id, qty, unit, sold_on, note, recorded_by)
  values (p_business, p_patient, btrim(p_product), p_product_id, p_entry, p_qty, nullif(p_unit, ''), p_sold_on, nullif(btrim(coalesce(p_note, '')), ''), auth.uid())
  returning id into v_id;
  perform public.rxd_ai_log(p_business, 'rxd_patient_purchase', v_id, 'create', '{}');
  return v_id;
end $$;

create or replace function public.rxd_delete_patient_purchase(p_id uuid) returns text
language plpgsql security definer set search_path = public as $$
declare r public.rxd_patient_purchases;
begin
  select * into r from public.rxd_patient_purchases where id = p_id;
  if r.id is null or not public.is_business_admin(r.business_id) then raise exception 'not_allowed'; end if;
  delete from public.rxd_patient_purchases where id = p_id;
  perform public.rxd_ai_log(r.business_id, 'rxd_patient_purchase', p_id, 'delete', '{}');
  return 'ok';
end $$;

-- ---------- 5. staff questions escalated to the owner ----------
create table public.rxd_questions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  asked_by uuid not null,
  text text not null check (length(btrim(text)) between 3 and 500),
  status text not null default 'open' check (status in ('open','answered')),
  answer text check (answer is null or length(answer) <= 500),
  answered_by uuid,
  answered_at timestamptz,
  created_at timestamptz not null default now()
);
create index rxd_questions_business on public.rxd_questions (business_id, status);
alter table public.rxd_questions enable row level security;
create policy rxd_questions_read on public.rxd_questions for select to authenticated
  using (public.is_business_member(business_id) and (public.is_business_admin(business_id) or asked_by = auth.uid()));
revoke all on public.rxd_questions from anon, authenticated;
grant select on public.rxd_questions to authenticated;
grant all on public.rxd_questions to service_role;

create or replace function public.rxd_ask_owner(p_business uuid, p_text text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  if length(btrim(coalesce(p_text, ''))) not between 3 and 500 then raise exception 'bad_input'; end if;
  if (select count(*) from public.rxd_questions where business_id = p_business and asked_by = auth.uid() and status = 'open') >= 20 then raise exception 'too_many'; end if;
  insert into public.rxd_questions(business_id, asked_by, text) values (p_business, auth.uid(), btrim(p_text)) returning id into v_id;
  return v_id;
end $$;

create or replace function public.rxd_answer_question(p_id uuid, p_answer text) returns text
language plpgsql security definer set search_path = public as $$
declare q public.rxd_questions;
begin
  select * into q from public.rxd_questions where id = p_id;
  if q.id is null or not public.is_business_admin(q.business_id) then raise exception 'not_allowed'; end if;
  if length(btrim(coalesce(p_answer, ''))) not between 1 and 500 then raise exception 'bad_input'; end if;
  update public.rxd_questions set status = 'answered', answer = btrim(p_answer), answered_by = auth.uid(), answered_at = now() where id = p_id;
  return 'ok';
end $$;

-- ---------- 6. "నాకు కావాలి" feature requests ----------
create table public.rxd_feature_requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  requested_by uuid not null,
  text text not null check (length(btrim(text)) between 5 and 2000),
  lang text not null default 'te' check (lang in ('te','en')),
  existing_matches text[] not null default '{}' check (cardinality(existing_matches) <= 10),
  status text not null default 'received' check (status in ('received','understood','existing_found','spec_ready','building','testing','security_check','awaiting_approval','active','declined','rolled_back')),
  problem text check (problem is null or length(problem) <= 1000),
  spec text check (spec is null or length(spec) <= 8000),
  team_note text check (team_note is null or length(team_note) <= 1000),
  feature_key text,
  history jsonb not null default '[]'::jsonb,
  rating smallint check (rating is null or rating between 1 and 5),
  feedback text check (feedback is null or length(feedback) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index rxd_fr_business on public.rxd_feature_requests (business_id, created_at desc);
alter table public.rxd_feature_requests enable row level security;
create policy rxd_fr_read on public.rxd_feature_requests for select to authenticated
  using (requested_by = auth.uid() or public.is_business_admin(business_id) or public.is_platform_owner());
revoke all on public.rxd_feature_requests from anon, authenticated;
grant select on public.rxd_feature_requests to authenticated;
grant all on public.rxd_feature_requests to service_role;

create or replace function public.rxd_request_feature(p_business uuid, p_text text, p_lang text, p_matches text[]) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_business_member(p_business) then raise exception 'not_allowed'; end if;
  if length(btrim(coalesce(p_text, ''))) not between 5 and 2000 then raise exception 'bad_input'; end if;
  if (select count(*) from public.rxd_feature_requests where business_id = p_business and status not in ('active','declined','rolled_back')) >= 10 then raise exception 'too_many'; end if;
  if exists (select 1 from unnest(coalesce(p_matches, '{}')) m where m !~ '^[a-z0-9_-]{2,60}$') then raise exception 'bad_input'; end if;
  insert into public.rxd_feature_requests(business_id, requested_by, text, lang, existing_matches, history)
  values (p_business, auth.uid(), btrim(p_text), coalesce(nullif(p_lang, ''), 'te'), coalesce(p_matches[1:10], '{}'),
          jsonb_build_array(jsonb_build_object('status', 'received', 'at', now())))
  returning id into v_id;
  return v_id;
end $$;

-- Platform owner moves a request along the pipeline (any step, so a step can be repeated after a send-back).
create or replace function public.rxd_feature_step(p_id uuid, p_status text, p_note text, p_problem text, p_spec text, p_feature_key text) returns text
language plpgsql security definer set search_path = public as $$
declare r public.rxd_feature_requests;
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  select * into r from public.rxd_feature_requests where id = p_id;
  if r.id is null then raise exception 'not_found'; end if;
  if p_status not in ('received','understood','existing_found','spec_ready','building','testing','security_check','awaiting_approval','active','declined','rolled_back') then raise exception 'bad_state'; end if;
  if p_status = 'active' and nullif(coalesce(p_feature_key, r.feature_key), '') is not null
     and not exists (select 1 from public.rxd_features where key = coalesce(p_feature_key, r.feature_key)) then raise exception 'unknown_feature'; end if;
  update public.rxd_feature_requests set status = p_status,
    team_note = coalesce(nullif(btrim(p_note), ''), team_note),
    problem = coalesce(nullif(btrim(p_problem), ''), problem),
    spec = coalesce(nullif(btrim(p_spec), ''), spec),
    feature_key = coalesce(nullif(p_feature_key, ''), feature_key),
    history = history || jsonb_build_array(jsonb_build_object('status', p_status, 'at', now(), 'note', nullif(btrim(coalesce(p_note, '')), ''))),
    updated_at = now()
  where id = p_id;
  return 'ok';
end $$;

create or replace function public.rxd_feature_feedback(p_id uuid, p_rating int, p_text text) returns text
language plpgsql security definer set search_path = public as $$
declare r public.rxd_feature_requests;
begin
  select * into r from public.rxd_feature_requests where id = p_id;
  if r.id is null or not (r.requested_by = auth.uid() or public.is_business_admin(r.business_id)) then raise exception 'not_allowed'; end if;
  if r.status not in ('active','declined','existing_found','rolled_back') then raise exception 'bad_state'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'bad_input'; end if;
  update public.rxd_feature_requests set rating = p_rating, feedback = nullif(btrim(coalesce(p_text, '')), ''), updated_at = now() where id = p_id;
  return 'ok';
end $$;

-- ---------- 7. per-shop feature flags ----------
create table public.rxd_features (
  key text primary key check (key ~ '^[a-z0-9_]{3,40}$'),
  title text not null check (length(title) between 2 and 120),
  scope text not null default 'selected' check (scope in ('universal','selected')),
  enabled boolean not null default false,
  version int not null default 1 check (version >= 1),
  prev_version int,
  note text check (note is null or length(note) <= 500),
  updated_by uuid,
  updated_at timestamptz not null default now()
);
create table public.rxd_feature_groups (
  group_key text not null check (group_key ~ '^[a-z0-9_]{2,40}$'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  primary key (group_key, business_id)
);
create table public.rxd_feature_grants (
  feature_key text not null references public.rxd_features(key) on delete cascade,
  target_kind text not null check (target_kind in ('business','group')),
  target text not null,
  enabled boolean not null default true,
  version int,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (feature_key, target_kind, target)
);
alter table public.rxd_features enable row level security;
alter table public.rxd_feature_groups enable row level security;
alter table public.rxd_feature_grants enable row level security;
create policy rxd_features_owner on public.rxd_features for select to authenticated using (public.is_platform_owner());
create policy rxd_groups_owner on public.rxd_feature_groups for select to authenticated using (public.is_platform_owner());
create policy rxd_grants_owner on public.rxd_feature_grants for select to authenticated using (public.is_platform_owner());
revoke all on public.rxd_features, public.rxd_feature_groups, public.rxd_feature_grants from anon, authenticated;
grant select on public.rxd_features, public.rxd_feature_groups, public.rxd_feature_grants to authenticated;
grant all on public.rxd_features, public.rxd_feature_groups, public.rxd_feature_grants to service_role;

-- What is on for this shop: a shop grant (on/off) wins over a group grant, which wins over the universal switch.
create or replace function public.rxd_my_features(p_business uuid) returns table(key text, version int)
language sql stable security definer set search_path = public as $$
  select f.key, coalesce(bg.version, gg.version, f.version)
  from public.rxd_features f
  left join public.rxd_feature_grants bg on bg.feature_key = f.key and bg.target_kind = 'business' and bg.target = p_business::text
  left join lateral (
    select bool_or(g.enabled) enabled, max(g.version) version from public.rxd_feature_grants g
    join public.rxd_feature_groups m on m.group_key = g.target and m.business_id = p_business
    where g.feature_key = f.key and g.target_kind = 'group') gg on true
  where public.is_business_member(p_business)
    and coalesce(bg.enabled, gg.enabled, case when f.scope = 'universal' then f.enabled else false end)
    and (f.enabled or bg.enabled is true) $$;

create or replace function public.rxd_set_feature(p_key text, p_title text, p_scope text, p_enabled boolean, p_note text, p_new_version boolean) returns int
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  insert into public.rxd_features(key, title, scope, enabled, note, updated_by) values (p_key, p_title, coalesce(p_scope, 'selected'), coalesce(p_enabled, false), p_note, auth.uid())
  on conflict (key) do update set title = excluded.title, scope = excluded.scope, enabled = excluded.enabled, note = coalesce(excluded.note, public.rxd_features.note),
    prev_version = case when coalesce(p_new_version, false) then public.rxd_features.version else public.rxd_features.prev_version end,
    version = public.rxd_features.version + case when coalesce(p_new_version, false) then 1 else 0 end,
    updated_by = auth.uid(), updated_at = now()
  returning version into v;
  perform public.rxd_ai_log(null, 'rxd_feature', null, 'set', jsonb_build_object('key', p_key, 'enabled', p_enabled, 'scope', p_scope, 'version', v));
  return v;
end $$;

-- Back to the previous version (flags only choose which reviewed code path runs; nothing is deployed here).
create or replace function public.rxd_rollback_feature(p_key text) returns int
language plpgsql security definer set search_path = public as $$
declare f public.rxd_features;
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  select * into f from public.rxd_features where key = p_key;
  if f.key is null then raise exception 'not_found'; end if;
  if f.prev_version is null then raise exception 'no_previous'; end if;
  update public.rxd_features set version = f.prev_version, prev_version = f.version, updated_by = auth.uid(), updated_at = now() where key = p_key;
  perform public.rxd_ai_log(null, 'rxd_feature', null, 'rollback', jsonb_build_object('key', p_key, 'from', f.version, 'to', f.prev_version));
  return f.prev_version;
end $$;

create or replace function public.rxd_grant_feature(p_key text, p_kind text, p_target text, p_enabled boolean, p_version int) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  if p_kind = 'business' and not exists (select 1 from public.businesses where id::text = p_target) then raise exception 'not_found'; end if;
  if p_kind = 'group' and p_target !~ '^[a-z0-9_]{2,40}$' then raise exception 'bad_input'; end if;
  if p_enabled is null then
    delete from public.rxd_feature_grants where feature_key = p_key and target_kind = p_kind and target = p_target;
  else
    insert into public.rxd_feature_grants(feature_key, target_kind, target, enabled, version, updated_by) values (p_key, p_kind, p_target, p_enabled, p_version, auth.uid())
    on conflict (feature_key, target_kind, target) do update set enabled = excluded.enabled, version = excluded.version, updated_by = auth.uid(), updated_at = now();
  end if;
  perform public.rxd_ai_log(case when p_kind = 'business' then p_target::uuid end, 'rxd_feature', null, 'grant', jsonb_build_object('key', p_key, 'kind', p_kind, 'target', p_target, 'enabled', p_enabled));
  return 'ok';
end $$;

create or replace function public.rxd_set_group(p_group text, p_business uuid, p_member boolean) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_platform_owner() then raise exception 'not_allowed'; end if;
  if coalesce(p_member, false) then
    insert into public.rxd_feature_groups(group_key, business_id) values (p_group, p_business) on conflict do nothing;
  else
    delete from public.rxd_feature_groups where group_key = p_group and business_id = p_business;
  end if;
  return 'ok';
end $$;

-- The new Rx Desk AI screens, on for every shop (the platform owner can switch any one off, per shop or for all).
insert into public.rxd_features(key, title, scope, enabled, note) values
  ('shop_ai', 'నా షాప్ AI — My Shop Intelligence', 'universal', true, 'Rx Desk AI, 5 Dec 2026'),
  ('drug_science', 'ఔషధ విజ్ఞానం — Scientific Intelligence', 'universal', true, 'Rx Desk AI, 5 Dec 2026'),
  ('i_want', 'నాకు కావాలి — Request new functionality', 'universal', true, 'Rx Desk AI, 5 Dec 2026'),
  ('composition_finder', 'Same composition in my shop', 'universal', true, 'Rx Desk AI, 5 Dec 2026'),
  ('purchase_check', 'Check before buying', 'universal', true, 'Rx Desk AI, 5 Dec 2026'),
  ('patient_memory', 'Patient purchase memory', 'universal', true, 'Rx Desk AI, 5 Dec 2026'),
  ('owner_rules', 'My standing instructions', 'universal', true, 'Rx Desk AI, 5 Dec 2026')
on conflict (key) do nothing;

-- ---------- grants ----------
revoke all on function public.rxd_can_verify(uuid), public.rxd_ai_log(uuid, text, uuid, text, jsonb),
  public.rxd_save_product(uuid, uuid, jsonb), public.rxd_verify_product(uuid, boolean),
  public.rxd_save_rule(uuid, uuid, text, text, jsonb), public.rxd_revoke_rule(uuid),
  public.rxd_add_patient_purchase(uuid, uuid, text, numeric, text, date, uuid, uuid, text), public.rxd_delete_patient_purchase(uuid),
  public.rxd_ask_owner(uuid, text), public.rxd_answer_question(uuid, text),
  public.rxd_request_feature(uuid, text, text, text[]), public.rxd_feature_step(uuid, text, text, text, text, text), public.rxd_feature_feedback(uuid, int, text),
  public.rxd_my_features(uuid), public.rxd_set_feature(text, text, text, boolean, text, boolean), public.rxd_rollback_feature(text),
  public.rxd_grant_feature(text, text, text, boolean, int), public.rxd_set_group(text, uuid, boolean),
  public.rxd_ingredients_ok(jsonb), public.rxd_composition_key(jsonb), public.rxd_brand_key(text), public.rxd_rule_params_ok(text, jsonb)
  from public, anon;
grant execute on function public.rxd_can_verify(uuid),
  public.rxd_save_product(uuid, uuid, jsonb), public.rxd_verify_product(uuid, boolean),
  public.rxd_save_rule(uuid, uuid, text, text, jsonb), public.rxd_revoke_rule(uuid),
  public.rxd_add_patient_purchase(uuid, uuid, text, numeric, text, date, uuid, uuid, text), public.rxd_delete_patient_purchase(uuid),
  public.rxd_ask_owner(uuid, text), public.rxd_answer_question(uuid, text),
  public.rxd_request_feature(uuid, text, text, text[]), public.rxd_feature_step(uuid, text, text, text, text, text), public.rxd_feature_feedback(uuid, int, text),
  public.rxd_my_features(uuid), public.rxd_set_feature(text, text, text, boolean, text, boolean), public.rxd_rollback_feature(text),
  public.rxd_grant_feature(text, text, text, boolean, int), public.rxd_set_group(text, uuid, boolean),
  public.rxd_ingredients_ok(jsonb), public.rxd_composition_key(jsonb), public.rxd_brand_key(text), public.rxd_rule_params_ok(text, jsonb)
  to authenticated, service_role;
grant execute on function public.rxd_ai_log(uuid, text, uuid, text, jsonb) to service_role;
revoke all on function public.rxd_ai_log(uuid, text, uuid, text, jsonb) from authenticated;

-- ---------- rollback (only with the owner's OK; removes only what this file added) ----------
-- drop function if exists public.rxd_set_group(text, uuid, boolean), public.rxd_grant_feature(text, text, text, boolean, int),
--   public.rxd_rollback_feature(text), public.rxd_set_feature(text, text, text, boolean, text, boolean), public.rxd_my_features(uuid),
--   public.rxd_feature_feedback(uuid, int, text), public.rxd_feature_step(uuid, text, text, text, text, text), public.rxd_request_feature(uuid, text, text, text[]),
--   public.rxd_answer_question(uuid, text), public.rxd_ask_owner(uuid, text), public.rxd_delete_patient_purchase(uuid),
--   public.rxd_add_patient_purchase(uuid, uuid, text, numeric, text, date, uuid, uuid, text), public.rxd_revoke_rule(uuid),
--   public.rxd_save_rule(uuid, uuid, text, text, jsonb), public.rxd_rule_params_ok(text, jsonb), public.rxd_verify_product(uuid, boolean),
--   public.rxd_save_product(uuid, uuid, jsonb), public.rxd_brand_key(text);
-- drop table if exists public.rxd_feature_grants, public.rxd_feature_groups, public.rxd_features, public.rxd_feature_requests,
--   public.rxd_questions, public.rxd_patient_purchases, public.rxd_owner_rules, public.rxd_composition_library, public.rxd_products;
-- drop function if exists public.rxd_ai_log(uuid, text, uuid, text, jsonb), public.rxd_composition_key(jsonb),
--   public.rxd_ingredients_ok(jsonb), public.rxd_can_verify(uuid);
