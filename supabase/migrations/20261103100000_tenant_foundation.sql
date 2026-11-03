-- Multi-tenant foundation (Fingertip spec sections 3-7), extending the existing tenant model.
-- businesses = tenants, business_members = tenant memberships. Nothing is renamed or rebuilt.
-- Adds: business + membership status (suspension), departments, per-business settings, custom domains.
-- Every write is an audited SECURITY DEFINER RPC; the new tables have SELECT-only grants for signed-in users.

-- 1. Business (tenant) status. Clients have SELECT only on businesses, so only the server/SQL can change it.
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';
ALTER TABLE public.businesses DROP CONSTRAINT IF EXISTS businesses_status_check;
ALTER TABLE public.businesses ADD CONSTRAINT businesses_status_check CHECK (status IN ('active','suspended','closed'));

-- 2. Membership status. A suspended member keeps their row (history, audit) but loses all access.
ALTER TABLE public.business_members ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';
ALTER TABLE public.business_members DROP CONSTRAINT IF EXISTS business_members_status_check;
ALTER TABLE public.business_members ADD CONSTRAINT business_members_status_check CHECK (status IN ('active','suspended'));

-- 3. Membership helpers now require an active member of an active business. Same signatures and options,
--    so every existing RLS policy and RPC that calls them is narrowed without being rewritten.
CREATE OR REPLACE FUNCTION public.is_business_member(p_business uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$ select exists(select 1 from public.business_members m join public.businesses b on b.id = m.business_id
  where m.business_id=p_business and m.user_id=auth.uid() and m.status='active' and b.status='active'); $function$;

CREATE OR REPLACE FUNCTION public.is_business_admin(p_business uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$ select exists(select 1 from public.business_members m join public.businesses b on b.id = m.business_id
  where m.business_id=p_business and m.user_id=auth.uid() and m.role in ('owner','admin') and m.status='active' and b.status='active'); $function$;

-- member_role gates add/set_role/remove_business_member.
CREATE OR REPLACE FUNCTION public.member_role(p_business uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select m.role from public.business_members m join public.businesses b on b.id = m.business_id
  where m.business_id = p_business and m.user_id = auth.uid() and m.status = 'active' and b.status = 'active';
$$;

CREATE OR REPLACE FUNCTION public.can_publish_videos() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists(select 1 from public.business_members m join public.businesses b on b.id = m.business_id
    where m.user_id = auth.uid() and m.role in ('owner','admin') and m.status = 'active' and b.status = 'active');
$$;

-- shop-photos storage policies queried business_members directly; route them through the helper.
DROP POLICY IF EXISTS shop_photos_read ON storage.objects;
DROP POLICY IF EXISTS shop_photos_insert ON storage.objects;
DROP POLICY IF EXISTS shop_photos_update ON storage.objects;
CREATE POLICY shop_photos_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'shop-photos' AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id::text = (storage.foldername(name))[1] AND public.is_business_member(b.id)));
CREATE POLICY shop_photos_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'shop-photos' AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id::text = (storage.foldername(name))[1] AND public.is_business_member(b.id)));
CREATE POLICY shop_photos_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'shop-photos' AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id::text = (storage.foldername(name))[1] AND public.is_business_member(b.id)));

-- 4. Suspend / restore a member. Owners cannot be suspended; only the owner can suspend an admin; no self-suspension.
CREATE OR REPLACE FUNCTION public.set_business_member_status(p_business uuid, p_user uuid, p_status text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare my_role text := public.member_role(p_business); cur_role text; cur_status text;
begin
  if my_role is null or my_role not in ('owner','admin') then raise exception 'not_allowed'; end if;
  if p_status not in ('active','suspended') then raise exception 'bad_status'; end if;
  if p_user = auth.uid() then raise exception 'not_allowed'; end if;
  select role, status into cur_role, cur_status from public.business_members where business_id = p_business and user_id = p_user for update;
  if cur_role is null then raise exception 'not_member'; end if;
  if cur_role = 'owner' or (cur_role = 'admin' and my_role <> 'owner') then raise exception 'not_allowed'; end if;
  if cur_status = p_status then return 'ok'; end if;
  update public.business_members set status = p_status where business_id = p_business and user_id = p_user;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_member', p_user, 'set_status', jsonb_build_object('from', cur_status, 'to', p_status));
  return 'ok';
end; $$;

-- 5. Departments and department assignments (composite keys keep both inside one business).
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 60),
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, id)
);
CREATE UNIQUE INDEX departments_business_name_key ON public.departments (business_id, lower(btrim(name)));

CREATE TABLE public.member_departments (
  business_id uuid NOT NULL,
  department_id uuid NOT NULL,
  user_id uuid NOT NULL,
  assigned_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (department_id, user_id),
  FOREIGN KEY (business_id, department_id) REFERENCES public.departments(business_id, id) ON DELETE CASCADE,
  FOREIGN KEY (business_id, user_id) REFERENCES public.business_members(business_id, user_id) ON DELETE CASCADE
);
CREATE INDEX member_departments_business_user_idx ON public.member_departments (business_id, user_id);

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_departments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.departments, public.member_departments FROM anon, authenticated;
GRANT SELECT ON public.departments, public.member_departments TO authenticated;
GRANT ALL ON public.departments, public.member_departments TO service_role;
CREATE POLICY departments_read_member ON public.departments FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY member_departments_read_member ON public.member_departments FOR SELECT TO authenticated USING (public.is_business_member(business_id));

-- Create (p_id null) or rename / switch on-off a department. Max 50 per business.
CREATE OR REPLACE FUNCTION public.save_department(p_business uuid, p_id uuid, p_name text, p_active boolean DEFAULT true)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare nm text := btrim(coalesce(p_name, '')); did uuid;
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if char_length(nm) not between 1 and 60 then raise exception 'bad_name'; end if;
  if exists(select 1 from public.departments where business_id = p_business and lower(btrim(name)) = lower(nm) and id is distinct from p_id) then
    raise exception 'duplicate_name';
  end if;
  if p_id is null then
    if (select count(*) from public.departments where business_id = p_business) >= 50 then raise exception 'too_many'; end if;
    insert into public.departments(business_id, name, is_active, created_by) values (p_business, nm, coalesce(p_active, true), auth.uid())
    returning id into did;
  else
    update public.departments set name = nm, is_active = coalesce(p_active, true) where id = p_id and business_id = p_business
    returning id into did;
    if did is null then raise exception 'not_found'; end if;
  end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'department', did, case when p_id is null then 'create' else 'update' end,
          jsonb_build_object('active', coalesce(p_active, true)));
  return did;
end; $$;

CREATE OR REPLACE FUNCTION public.set_member_department(p_business uuid, p_user uuid, p_department uuid, p_assigned boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if not exists(select 1 from public.departments where id = p_department and business_id = p_business) then raise exception 'not_found'; end if;
  if not exists(select 1 from public.business_members where business_id = p_business and user_id = p_user) then raise exception 'not_member'; end if;
  if p_assigned then
    if not exists(select 1 from public.departments where id = p_department and is_active) then raise exception 'inactive_department'; end if;
    insert into public.member_departments(business_id, department_id, user_id, assigned_by)
    values (p_business, p_department, p_user, auth.uid()) on conflict do nothing;
  else
    delete from public.member_departments where business_id = p_business and department_id = p_department and user_id = p_user;
  end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'member_department', p_user, case when p_assigned then 'assign' else 'unassign' end,
          jsonb_build_object('department_id', p_department));
  return 'ok';
end; $$;

-- For future policies: is the caller an active member assigned to this active department?
CREATE OR REPLACE FUNCTION public.in_department(p_business uuid, p_department uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select public.is_business_member(p_business) and exists(
    select 1 from public.member_departments md join public.departments d on d.id = md.department_id and d.business_id = md.business_id
    where md.business_id = p_business and md.department_id = p_department and md.user_id = auth.uid() and d.is_active);
$$;

-- 6. Per-business settings (one JSON object per business, 16 KB max).
CREATE TABLE public.business_settings (
  business_id uuid PRIMARY KEY REFERENCES public.businesses(id) ON DELETE CASCADE,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(settings) = 'object'),
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.business_settings FROM anon, authenticated;
GRANT SELECT ON public.business_settings TO authenticated;
GRANT ALL ON public.business_settings TO service_role;
CREATE POLICY business_settings_read_member ON public.business_settings FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE OR REPLACE FUNCTION public.set_business_settings(p_business uuid, p_settings jsonb)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' or octet_length(p_settings::text) > 16384 then raise exception 'bad_settings'; end if;
  insert into public.business_settings(business_id, settings, updated_by, updated_at) values (p_business, p_settings, auth.uid(), now())
  on conflict (business_id) do update set settings = excluded.settings, updated_by = excluded.updated_by, updated_at = now();
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_settings', p_business, 'set',
          jsonb_build_object('keys', (select coalesce(jsonb_agg(k order by k), '[]'::jsonb) from jsonb_object_keys(p_settings) k)));
  return 'ok';
end; $$;

-- 7. Custom domains. Owners/admins request; only the server (service_role) marks a domain verified after a DNS check.
CREATE TABLE public.business_domains (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  domain_name text NOT NULL UNIQUE CHECK (domain_name = lower(domain_name)
    AND domain_name ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$' AND char_length(domain_name) <= 253),
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','verified','failed')),
  verified_at timestamptz,
  requested_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX business_domains_business_idx ON public.business_domains (business_id);
ALTER TABLE public.business_domains ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.business_domains FROM anon, authenticated;
GRANT SELECT ON public.business_domains TO authenticated;
GRANT ALL ON public.business_domains TO service_role;
CREATE POLICY business_domains_read_admin ON public.business_domains FOR SELECT TO authenticated USING (public.is_business_admin(business_id));

CREATE OR REPLACE FUNCTION public.request_business_domain(p_business uuid, p_domain text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare d text := rtrim(lower(btrim(coalesce(p_domain, ''))), '.'); did uuid;
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  if char_length(d) > 253 or d !~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$' then raise exception 'bad_domain'; end if;
  if exists(select 1 from public.business_domains where domain_name = d) then raise exception 'domain_taken'; end if;
  if (select count(*) from public.business_domains where business_id = p_business) >= 5 then raise exception 'too_many'; end if;
  insert into public.business_domains(business_id, domain_name, requested_by) values (p_business, d, auth.uid()) returning id into did;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_domain', did, 'request', jsonb_build_object('domain', d));
  return did;
end; $$;

CREATE OR REPLACE FUNCTION public.remove_business_domain(p_business uuid, p_domain_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare d text;
begin
  if not public.is_business_admin(p_business) then raise exception 'not_allowed'; end if;
  delete from public.business_domains where id = p_domain_id and business_id = p_business returning domain_name into d;
  if d is null then raise exception 'not_found'; end if;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_domain', p_domain_id, 'remove', jsonb_build_object('domain', d));
  return 'ok';
end; $$;

-- Hostname -> business identity for verified domains of active businesses. A domain is public DNS data and only
-- picks which business's sign-in/branding to show; it never grants access (RLS still checks membership).
CREATE OR REPLACE FUNCTION public.resolve_business_domain(p_host text)
RETURNS TABLE(business_id uuid, kind text, legal_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select b.id, b.kind, b.legal_name from public.business_domains d join public.businesses b on b.id = d.business_id
  where d.domain_name = rtrim(lower(btrim(coalesce(p_host, ''))), '.') and d.verification_status = 'verified' and b.status = 'active'
  limit 1;
$$;

-- 8. Function grants: nothing for PUBLIC/anon except the domain resolver.
REVOKE ALL ON FUNCTION public.set_business_member_status(uuid, uuid, text), public.save_department(uuid, uuid, text, boolean),
  public.set_member_department(uuid, uuid, uuid, boolean), public.in_department(uuid, uuid),
  public.set_business_settings(uuid, jsonb), public.request_business_domain(uuid, text),
  public.remove_business_domain(uuid, uuid), public.resolve_business_domain(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_business_member_status(uuid, uuid, text), public.save_department(uuid, uuid, text, boolean),
  public.set_member_department(uuid, uuid, uuid, boolean), public.in_department(uuid, uuid),
  public.set_business_settings(uuid, jsonb), public.request_business_domain(uuid, text),
  public.remove_business_domain(uuid, uuid), public.resolve_business_domain(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.resolve_business_domain(text) TO anon;
