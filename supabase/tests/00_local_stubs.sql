-- LOCAL / STAGING TEST ONLY. Never run against a real Supabase project.
-- Minimal stand-ins for Supabase's auth/storage schemas, plus exact copies of the live public objects that
-- existed before the first repo migration, so every migration in supabase/migrations can be applied to a
-- throwaway database (local Postgres or the Postgres 17.6 staging container).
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
-- Live auth.users also has phone (digits, no "+") and created_at (used by the WhatsApp account functions).
alter table auth.users add column if not exists phone text;
alter table auth.users add column if not exists created_at timestamptz not null default now();
-- Live auth.users also has phone_confirmed_at (used by 20261217114251_one_pin_signin); without it that migration stops the run.
alter table auth.users add column if not exists phone_confirmed_at timestamptz;
-- Same body as the live auth.uid().
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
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
-- The 5 live buckets as they are before 20261030140000 (read 2026-10-30): private, size limits, no type limits.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values
  ('bill-files', 'bill-files', false, 10485760, null), ('edu-videos', 'edu-videos', false, 52428800, null),
  ('patient-vault', 'patient-vault', false, 10485760, null), ('rx-scans', 'rx-scans', false, 10485760, null),
  ('shop-photos', 'shop-photos', false, 8388608, null),
  -- chemist-captures was created in the live project outside the migrations (needed by 20261102044652).
  ('chemist-captures', 'chemist-captures', false, 10485760, null);

-- Pre-existing public objects: EXACT copies of the live project (fsftbvchnifshndssowe), read on 2026-10-29
-- with read-only catalog queries (pg_attribute, pg_constraint, pg_policies, pg_get_functiondef, grants).
-- These tables were created before the first repo migration, so a Supabase branch cannot rebuild them.
create table public.businesses (id uuid NOT NULL DEFAULT gen_random_uuid(), kind text NOT NULL, legal_name text NOT NULL, phone_e164 text, created_at timestamp with time zone NOT NULL DEFAULT now(), created_by uuid,
  CONSTRAINT businesses_pkey PRIMARY KEY (id), CONSTRAINT businesses_kind_check CHECK ((kind = ANY (ARRAY['distributor'::text, 'chemist'::text]))));
create table public.business_members (business_id uuid NOT NULL, user_id uuid NOT NULL, role text NOT NULL, created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT business_members_pkey PRIMARY KEY (business_id, user_id), CONSTRAINT business_members_business_id_fkey FOREIGN KEY (business_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT business_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE, CONSTRAINT business_members_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'admin'::text, 'staff'::text]))));
create table public.audit_logs (id bigint NOT NULL GENERATED ALWAYS AS IDENTITY, actor_id uuid, business_id uuid, entity_type text NOT NULL, entity_id uuid, action text NOT NULL, details jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT audit_logs_pkey PRIMARY KEY (id), CONSTRAINT audit_logs_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES auth.users(id), CONSTRAINT audit_logs_business_id_fkey FOREIGN KEY (business_id) REFERENCES businesses(id));
create table public.master_products (id uuid NOT NULL DEFAULT gen_random_uuid(), catalog_key text NOT NULL, product_name text NOT NULL, normalized_name text NOT NULL, composition text, company text, pack text, mrp numeric(12,2), catalog_status text NOT NULL DEFAULT 'unverified'::text, verification_source text, verified_by uuid, verified_at timestamp with time zone, source_file text, created_at timestamp with time zone NOT NULL DEFAULT now(), updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT master_products_catalog_key_key UNIQUE (catalog_key), CONSTRAINT master_products_pkey PRIMARY KEY (id), CONSTRAINT master_products_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES auth.users(id),
  CONSTRAINT master_products_catalog_status_check CHECK ((catalog_status = ANY (ARRAY['unverified'::text, 'verified'::text, 'rejected'::text]))), CONSTRAINT master_products_check CHECK (((catalog_status = 'verified'::text) = ((verified_at IS NOT NULL) AND (verification_source IS NOT NULL)))), CONSTRAINT master_products_mrp_check CHECK (((mrp IS NULL) OR (mrp >= (0)::numeric))));
create table public.distributor_chemist_links (id uuid NOT NULL DEFAULT gen_random_uuid(), distributor_id uuid NOT NULL, chemist_id uuid NOT NULL, status text NOT NULL DEFAULT 'pending'::text, created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT distributor_chemist_links_distributor_id_chemist_id_key UNIQUE (distributor_id, chemist_id), CONSTRAINT distributor_chemist_links_pkey PRIMARY KEY (id), CONSTRAINT distributor_chemist_links_chemist_id_fkey FOREIGN KEY (chemist_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT distributor_chemist_links_distributor_id_fkey FOREIGN KEY (distributor_id) REFERENCES businesses(id) ON DELETE CASCADE, CONSTRAINT distributor_chemist_links_check CHECK ((distributor_id IS DISTINCT FROM chemist_id)), CONSTRAINT distributor_chemist_links_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'active'::text, 'revoked'::text]))));
create table public.stock_uploads (id uuid NOT NULL DEFAULT gen_random_uuid(), distributor_id uuid NOT NULL, file_name text NOT NULL, file_sha256 text NOT NULL, status text NOT NULL DEFAULT 'staged'::text, uploaded_by uuid NOT NULL, uploaded_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT stock_uploads_distributor_id_file_sha256_key UNIQUE (distributor_id, file_sha256), CONSTRAINT stock_uploads_id_distributor_id_key UNIQUE (id, distributor_id), CONSTRAINT stock_uploads_pkey PRIMARY KEY (id), CONSTRAINT stock_uploads_distributor_id_fkey FOREIGN KEY (distributor_id) REFERENCES businesses(id) ON DELETE CASCADE,
  CONSTRAINT stock_uploads_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES auth.users(id), CONSTRAINT stock_uploads_status_check CHECK ((status = ANY (ARRAY['staged'::text, 'review'::text, 'published'::text, 'failed'::text]))));
create table public.distributor_stock (id uuid NOT NULL DEFAULT gen_random_uuid(), distributor_id uuid NOT NULL, product_id uuid, upload_id uuid NOT NULL, source_product_name text NOT NULL, batch text, expiry_date date, quantity numeric(12,3) NOT NULL DEFAULT 0, mrp numeric(12,2), distributor_rate numeric(12,2), gst_percent numeric(5,2), match_status text NOT NULL DEFAULT 'needs_review'::text, updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT distributor_stock_pkey PRIMARY KEY (id), CONSTRAINT distributor_stock_distributor_id_fkey FOREIGN KEY (distributor_id) REFERENCES businesses(id) ON DELETE CASCADE, CONSTRAINT distributor_stock_product_id_fkey FOREIGN KEY (product_id) REFERENCES master_products(id),
  CONSTRAINT distributor_stock_upload_id_distributor_id_fkey FOREIGN KEY (upload_id, distributor_id) REFERENCES stock_uploads(id, distributor_id) ON DELETE CASCADE, CONSTRAINT distributor_stock_match_status_check CHECK ((match_status = ANY (ARRAY['matched'::text, 'needs_review'::text, 'unmatched'::text]))), CONSTRAINT distributor_stock_quantity_check CHECK ((quantity >= (0)::numeric)));
create table public.orders (id uuid NOT NULL DEFAULT gen_random_uuid(), chemist_id uuid NOT NULL, distributor_id uuid NOT NULL, status text NOT NULL DEFAULT 'submitted'::text, client_request_id uuid NOT NULL, note text, created_at timestamp with time zone NOT NULL DEFAULT now(), updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT orders_chemist_id_client_request_id_key UNIQUE (chemist_id, client_request_id), CONSTRAINT orders_pkey PRIMARY KEY (id), CONSTRAINT orders_chemist_id_fkey FOREIGN KEY (chemist_id) REFERENCES businesses(id), CONSTRAINT orders_distributor_id_fkey FOREIGN KEY (distributor_id) REFERENCES businesses(id),
  CONSTRAINT orders_status_check CHECK ((status = ANY (ARRAY['submitted'::text, 'accepted'::text, 'part_fulfilled'::text, 'rejected'::text, 'billed'::text, 'cancelled'::text]))));
create table public.order_items (id uuid NOT NULL DEFAULT gen_random_uuid(), order_id uuid NOT NULL, product_id uuid, stock_id uuid, product_name text NOT NULL, requested_qty numeric(12,3) NOT NULL, confirmed_qty numeric(12,3), confirmed_rate numeric(12,2), gst_percent numeric(5,2), batch text, expiry_date date,
  CONSTRAINT order_items_pkey PRIMARY KEY (id), CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE, CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES master_products(id), CONSTRAINT order_items_stock_id_fkey FOREIGN KEY (stock_id) REFERENCES distributor_stock(id),
  CONSTRAINT order_items_confirmed_qty_check CHECK ((confirmed_qty >= (0)::numeric)), CONSTRAINT order_items_confirmed_rate_check CHECK ((confirmed_rate >= (0)::numeric)), CONSTRAINT order_items_gst_percent_check CHECK ((gst_percent >= (0)::numeric)), CONSTRAINT order_items_requested_qty_check CHECK ((requested_qty > (0)::numeric)));
create table public.bills (id uuid NOT NULL DEFAULT gen_random_uuid(), order_id uuid NOT NULL, distributor_id uuid NOT NULL, chemist_id uuid NOT NULL, bill_number text NOT NULL, subtotal numeric(12,2) NOT NULL, tax_total numeric(12,2) NOT NULL, grand_total numeric(12,2) NOT NULL, issued_by uuid NOT NULL, issued_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT bills_distributor_id_bill_number_key UNIQUE (distributor_id, bill_number), CONSTRAINT bills_order_id_key UNIQUE (order_id), CONSTRAINT bills_pkey PRIMARY KEY (id), CONSTRAINT bills_chemist_id_fkey FOREIGN KEY (chemist_id) REFERENCES businesses(id), CONSTRAINT bills_distributor_id_fkey FOREIGN KEY (distributor_id) REFERENCES businesses(id),
  CONSTRAINT bills_issued_by_fkey FOREIGN KEY (issued_by) REFERENCES auth.users(id), CONSTRAINT bills_order_id_fkey FOREIGN KEY (order_id) REFERENCES orders(id), CONSTRAINT bills_grand_total_check CHECK ((grand_total >= (0)::numeric)), CONSTRAINT bills_subtotal_check CHECK ((subtotal >= (0)::numeric)), CONSTRAINT bills_tax_total_check CHECK ((tax_total >= (0)::numeric)));
-- (bills.file_path is added later by migration 20261028155535, exactly as on the live project)
create table public.telangana_healthcare_directory (id bigint NOT NULL GENERATED BY DEFAULT AS IDENTITY, hospital_name text NOT NULL, city_or_mandal text NOT NULL, contact_number text, facility_type text, approved_insurance text, district text NOT NULL, verification_status text DEFAULT 'Pending Verification'::text, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()), speciality text,
  CONSTRAINT telangana_healthcare_directory_pkey PRIMARY KEY (id));
create table public.whatsapp_inbox (id bigint NOT NULL GENERATED ALWAYS AS IDENTITY, wa_message_id text NOT NULL, phone_number_id text, from_number text NOT NULL, contact_name text, msg_type text, text_body text, media_id text, sent_at timestamp with time zone, received_at timestamp with time zone NOT NULL DEFAULT now(), raw jsonb,
  CONSTRAINT whatsapp_inbox_wa_message_id_key UNIQUE (wa_message_id), CONSTRAINT whatsapp_inbox_pkey PRIMARY KEY (id));
create table public.whatsapp_status (id bigint NOT NULL GENERATED ALWAYS AS IDENTITY, wa_message_id text, phone_number_id text, recipient text, status text, error_code integer, error_title text, error_message text, error_details text, status_at timestamp with time zone, received_at timestamp with time zone NOT NULL DEFAULT now(), raw jsonb,
  CONSTRAINT whatsapp_status_pkey PRIMARY KEY (id));
-- Note: businesses_kind_check above is the ORIGINAL ('distributor','chemist'); migration 20261028144840 widens it
-- to the live value ('distributor','chemist','hospital','clinic').

CREATE OR REPLACE FUNCTION public.is_active_trade_link(p_distributor uuid, p_chemist uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$ select exists(select 1 from public.distributor_chemist_links l
  where l.distributor_id=p_distributor and l.chemist_id=p_chemist and l.status='active'); $function$;
CREATE OR REPLACE FUNCTION public.is_business_admin(p_business uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$ select exists(select 1 from public.business_members m where m.business_id=p_business and m.user_id=auth.uid() and m.role in ('owner','admin')); $function$;
CREATE OR REPLACE FUNCTION public.is_business_member(p_business uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$ select exists(select 1 from public.business_members m where m.business_id=p_business and m.user_id=auth.uid()); $function$;
grant execute on function public.is_active_trade_link(uuid, uuid), public.is_business_admin(uuid), public.is_business_member(uuid) to anon, authenticated, service_role;

-- Live RLS + policies on the pre-existing tables
do $$ declare t text; begin
  foreach t in array array['businesses','business_members','audit_logs','master_products','distributor_chemist_links','stock_uploads','distributor_stock','orders','order_items','bills','telangana_healthcare_directory','whatsapp_inbox','whatsapp_status'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
CREATE POLICY audit_read_business_admin ON public.audit_logs AS PERMISSIVE FOR SELECT TO authenticated USING (((business_id IS NOT NULL) AND is_business_admin(business_id)));
CREATE POLICY bills_read_parties ON public.bills AS PERMISSIVE FOR SELECT TO authenticated USING ((is_business_member(distributor_id) OR is_business_member(chemist_id)));
CREATE POLICY businesses_read_member ON public.businesses AS PERMISSIVE FOR SELECT TO authenticated USING (is_business_member(id));
CREATE POLICY links_create_by_distributor ON public.distributor_chemist_links AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (is_business_admin(distributor_id));
CREATE POLICY links_read_parties ON public.distributor_chemist_links AS PERMISSIVE FOR SELECT TO authenticated USING ((is_business_member(distributor_id) OR is_business_member(chemist_id)));
CREATE POLICY members_read_same_business ON public.business_members AS PERMISSIVE FOR SELECT TO authenticated USING (is_business_member(business_id));
CREATE POLICY order_items_insert_chemist ON public.order_items AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((confirmed_qty IS NULL) AND (confirmed_rate IS NULL) AND (gst_percent IS NULL) AND (batch IS NULL) AND (expiry_date IS NULL) AND (EXISTS ( SELECT 1 FROM orders o WHERE ((o.id = order_items.order_id) AND (o.status = 'submitted'::text) AND is_business_member(o.chemist_id) AND is_active_trade_link(o.distributor_id, o.chemist_id) AND ((order_items.stock_id IS NULL) OR (EXISTS ( SELECT 1 FROM distributor_stock s WHERE ((s.id = order_items.stock_id) AND (s.distributor_id = o.distributor_id))))))))));
CREATE POLICY order_items_read_parties ON public.order_items AS PERMISSIVE FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1 FROM orders o WHERE ((o.id = order_items.order_id) AND (is_business_member(o.chemist_id) OR is_business_member(o.distributor_id))))));
CREATE POLICY orders_insert_linked_chemist ON public.orders AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((status = 'submitted'::text) AND is_business_member(chemist_id) AND is_active_trade_link(distributor_id, chemist_id)));
CREATE POLICY orders_read_parties ON public.orders AS PERMISSIVE FOR SELECT TO authenticated USING ((is_business_member(chemist_id) OR is_business_member(distributor_id)));
CREATE POLICY products_read_auth ON public.master_products AS PERMISSIVE FOR SELECT TO authenticated USING (true);
CREATE POLICY stock_read_distributor_or_linked_chemist ON public.distributor_stock AS PERMISSIVE FOR SELECT TO authenticated USING ((is_business_member(distributor_id) OR (EXISTS ( SELECT 1 FROM distributor_chemist_links l WHERE ((l.distributor_id = distributor_stock.distributor_id) AND (l.status = 'active'::text) AND is_business_member(l.chemist_id))))));
CREATE POLICY stock_uploads_insert_owner ON public.stock_uploads AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((is_business_member(distributor_id) AND (uploaded_by = auth.uid()) AND (status = 'staged'::text)));
CREATE POLICY stock_uploads_read_owner ON public.stock_uploads AS PERMISSIVE FOR SELECT TO authenticated USING (is_business_member(distributor_id));
CREATE POLICY stock_write_distributor ON public.distributor_stock AS PERMISSIVE FOR ALL TO authenticated USING (is_business_admin(distributor_id)) WITH CHECK (is_business_admin(distributor_id));
-- (directory_public_read on telangana_healthcare_directory is created by migration 20261028163925, as on live)

-- Live grants: Supabase default "all privileges" for anon/authenticated on these tables (RLS does the gating),
-- except audit_logs, where authenticated has SELECT/REFERENCES/TRIGGER only and anon nothing.
grant all on public.businesses, public.business_members, public.master_products, public.distributor_chemist_links, public.stock_uploads,
  public.distributor_stock, public.orders, public.order_items, public.bills, public.telangana_healthcare_directory,
  public.whatsapp_inbox, public.whatsapp_status to anon, authenticated;
grant select, references, trigger on public.audit_logs to authenticated;
grant all on all tables in schema public to service_role;

-- Supabase default privileges (same as live pg_default_acl for role postgres in schema public): every NEW table,
-- function and sequence created by a migration is granted to anon and authenticated automatically.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO anon, authenticated, service_role;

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
