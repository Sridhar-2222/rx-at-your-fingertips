-- LOCAL TEST ONLY. Never run against a real Supabase project.
-- Minimal stand-ins for Supabase's auth/storage schemas and for the tables that
-- existed in the project before the first repo migration, so every migration in
-- supabase/migrations can be applied to a throwaway local Postgres.
do $$ begin
  create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role authenticated nologin; exception when duplicate_object then null; end $$;
do $$ begin
  create role service_role nologin bypassrls; exception when duplicate_object then null; end $$;

create schema if not exists auth;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create or replace function auth.role() returns text language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;

create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean default false,
  file_size_limit bigint, allowed_mime_types text[]);
create table if not exists storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id),
  name text, owner uuid, metadata jsonb, created_at timestamptz default now());
alter table storage.objects enable row level security;
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant usage on schema storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;

-- Pre-existing public tables (shape copied from src/integrations/supabase/types.ts)
create table public.businesses (
  id uuid primary key default gen_random_uuid(), kind text not null constraint businesses_kind_check check (kind in ('distributor','chemist')), legal_name text not null,
  phone_e164 text, created_by uuid, created_at timestamptz not null default now());
create table public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade, user_id uuid not null,
  role text not null check (role in ('owner','admin','staff')), created_at timestamptz not null default now(),
  primary key (business_id, user_id));
create table public.audit_logs (
  id bigint generated always as identity primary key, actor_id uuid, business_id uuid references public.businesses(id),
  entity_type text not null, entity_id text, action text not null, details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now());
create table public.master_products (
  id uuid primary key default gen_random_uuid(), catalog_key text not null, catalog_status text not null default 'unverified',
  company text, composition text, mrp numeric, normalized_name text not null, pack text, product_name text not null,
  source_file text, verification_source text, verified_at timestamptz, verified_by uuid,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.distributor_chemist_links (
  id uuid primary key default gen_random_uuid(), distributor_id uuid not null references public.businesses(id),
  chemist_id uuid not null references public.businesses(id), status text not null default 'pending',
  created_at timestamptz not null default now());
create table public.stock_uploads (
  id uuid primary key default gen_random_uuid(), distributor_id uuid not null references public.businesses(id),
  file_name text not null, file_sha256 text not null, status text not null default 'done', uploaded_by uuid not null,
  uploaded_at timestamptz not null default now());
create table public.distributor_stock (
  id uuid primary key default gen_random_uuid(), distributor_id uuid not null references public.businesses(id),
  upload_id uuid not null references public.stock_uploads(id), source_product_name text not null, batch text,
  expiry_date date, quantity numeric not null default 0, mrp numeric, distributor_rate numeric, gst_percent numeric,
  product_id uuid, match_status text not null default 'unmatched', updated_at timestamptz not null default now());
create table public.orders (
  id uuid primary key default gen_random_uuid(), chemist_id uuid not null references public.businesses(id),
  distributor_id uuid not null references public.businesses(id), client_request_id uuid not null, note text,
  status text not null default 'submitted', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
  product_name text not null, requested_qty numeric not null, confirmed_qty numeric, confirmed_rate numeric,
  batch text, expiry_date date, gst_percent numeric, product_id uuid, stock_id uuid);
create table public.bills (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
  distributor_id uuid not null, chemist_id uuid not null, bill_number text not null, subtotal numeric not null,
  tax_total numeric not null, grand_total numeric not null, file_path text, issued_by uuid not null,
  issued_at timestamptz not null default now());
create table public.telangana_healthcare_directory (
  id bigint generated always as identity primary key, hospital_name text not null, city_or_mandal text not null,
  district text not null, facility_type text, speciality text, approved_insurance text, contact_number text,
  verification_status text, created_at timestamptz not null default now());

create or replace function public.is_business_member(p_business uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.business_members where business_id = p_business and user_id = auth.uid()) $$;
create or replace function public.is_business_admin(p_business uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.business_members where business_id = p_business and user_id = auth.uid() and role in ('owner','admin')) $$;
create or replace function public.is_active_trade_link(p_chemist uuid, p_distributor uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.distributor_chemist_links where chemist_id = p_chemist and distributor_id = p_distributor and status = 'active') $$;

alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.audit_logs enable row level security;
create policy businesses_member_read on public.businesses for select to authenticated using (public.is_business_member(id));
create policy members_own_read on public.business_members for select to authenticated using (user_id = auth.uid() or public.is_business_member(business_id));
grant select on public.businesses, public.business_members to authenticated;
grant all on all tables in schema public to service_role;
-- Other pre-existing tables: readable in principle but RLS-protected (no policies here = no rows), like production.
do $$ declare t text; begin
  foreach t in array array['master_products','distributor_chemist_links','stock_uploads','distributor_stock','orders','order_items','bills','telangana_healthcare_directory'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

-- Test helpers. t.ok prints PASS/FAIL; t.fails runs SQL as the current role and reports whether it raised.
create schema t;
grant usage on schema t to anon, authenticated;
create function t.ok(name text, cond boolean) returns text language sql as $$
  select case when cond then 'PASS ' else 'FAIL ' end || name $$;
create function t.fails(q text, expect text default null) returns boolean language plpgsql as $$
begin
  execute q;
  return false;
exception when others then
  return expect is null or sqlerrm like '%' || expect || '%';
end $$;
create function t.rows(q text) returns bigint language plpgsql as $$
declare n bigint;
begin
  execute 'select count(*) from (' || q || ') s' into n;
  return n;
end $$;
-- Become a signed-in user (or anon when uid is null) for the following statements.
create function t.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), false);
  if uid is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;
grant execute on all functions in schema t to anon, authenticated;
