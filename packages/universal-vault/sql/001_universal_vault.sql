-- Universal Customer Vault — generic, business-neutral schema for Supabase (Postgres + Auth + Storage).
-- Any business (clinic, shop, accountant, school, salon…) keeps its customers' files privately:
--   * a business has members (owner / admin / staff);
--   * a customer joins a business with its join code AND explicit consent, and can leave at any time;
--   * files live in the private bucket "customer-files" at <org_id>/<customer_id>/<file>;
--   * only that business's members and that customer can read a file (short signed URLs from the app);
--   * every change goes through SECURITY DEFINER functions that check the caller and write an audit row;
--   * files may carry text read on the phone (ocr_text) and an optional AI summary, which is stored only when the
--     customer agreed to AI reading (ai_consent_at on their link).
-- Prefix uv_ keeps it apart from any existing tables. Requires: auth.users, storage.buckets/objects (Supabase).

CREATE TABLE public.uv_orgs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  join_code text UNIQUE CHECK (join_code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.uv_members (
  org_id uuid NOT NULL REFERENCES public.uv_orgs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'staff')),
  PRIMARY KEY (org_id, user_id)
);
CREATE TABLE public.uv_customer_links (
  org_id uuid NOT NULL REFERENCES public.uv_orgs(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text CHECK (display_name IS NULL OR char_length(display_name) <= 120),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'left')),
  consent_at timestamptz NOT NULL,
  ai_consent_at timestamptz,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, customer_id)
);
CREATE TABLE public.uv_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.uv_orgs(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  kind text NOT NULL DEFAULT 'other' CHECK (char_length(kind) BETWEEN 1 AND 30),
  doc_date date,
  ocr_text text CHECK (ocr_text IS NULL OR char_length(ocr_text) <= 8000),
  ai_summary text CHECK (ai_summary IS NULL OR char_length(ai_summary) <= 1000),
  file_path text NOT NULL UNIQUE,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX uv_files_org_customer_idx ON public.uv_files (org_id, customer_id, created_at DESC);
CREATE INDEX uv_files_customer_idx ON public.uv_files (customer_id);
CREATE INDEX uv_members_user_idx ON public.uv_members (user_id);
CREATE INDEX uv_links_customer_idx ON public.uv_customer_links (customer_id);
CREATE TABLE public.uv_audit (
  id bigserial PRIMARY KEY,
  actor_id uuid,
  org_id uuid,
  action text NOT NULL,
  target uuid,
  at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.uv_orgs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uv_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uv_customer_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uv_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uv_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.uv_orgs, public.uv_members, public.uv_customer_links, public.uv_files, public.uv_audit FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.uv_role(p_org uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.uv_members WHERE org_id = p_org AND user_id = auth.uid();
$$;
CREATE OR REPLACE FUNCTION public.uv_is_member(p_org uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.uv_members WHERE org_id = p_org AND user_id = auth.uid());
$$;

-- Read rules: members see their org, its members and its files; a customer sees their own links and files.
GRANT SELECT ON public.uv_orgs, public.uv_members, public.uv_customer_links, public.uv_files TO authenticated;
CREATE POLICY uv_orgs_read ON public.uv_orgs FOR SELECT TO authenticated USING (public.uv_is_member(id));
CREATE POLICY uv_members_read ON public.uv_members FOR SELECT TO authenticated USING (public.uv_is_member(org_id));
CREATE POLICY uv_links_read ON public.uv_customer_links FOR SELECT TO authenticated
  USING (customer_id = (SELECT auth.uid()) OR public.uv_is_member(org_id));
CREATE POLICY uv_files_read ON public.uv_files FOR SELECT TO authenticated
  USING (customer_id = (SELECT auth.uid()) OR public.uv_is_member(org_id));

INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
VALUES ('customer-files', 'customer-files', false, 10485760,
        ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif'])
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.uv_upload_ok(p_org text, p_customer text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_org ~ '^[0-9a-f-]{36}$' AND p_customer ~ '^[0-9a-f-]{36}$'
    AND public.uv_is_member(p_org::uuid)
    AND EXISTS (SELECT 1 FROM public.uv_customer_links l
      WHERE l.org_id = p_org::uuid AND l.customer_id = p_customer::uuid AND l.status = 'active');
$$;
CREATE POLICY uv_storage_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'customer-files' AND public.uv_upload_ok((storage.foldername(name))[1], (storage.foldername(name))[2]));
CREATE POLICY uv_storage_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'customer-files' AND EXISTS (SELECT 1 FROM public.uv_files f
    WHERE f.file_path = storage.objects.name AND (f.customer_id = (SELECT auth.uid()) OR public.uv_is_member(f.org_id))));
CREATE POLICY uv_storage_read_pending ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'customer-files' AND owner = (SELECT auth.uid())
    AND public.uv_upload_ok((storage.foldername(name))[1], (storage.foldername(name))[2]));
CREATE POLICY uv_storage_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'customer-files' AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.uv_role(((storage.foldername(name))[1])::uuid) IN ('owner', 'admin'));

CREATE OR REPLACE FUNCTION public.uv_new_code() RETURNS text
LANGUAGE sql VOLATILE SET search_path = public AS $$
  SELECT string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') FROM generate_series(1, 8);
$$;

-- Anyone signed in may create a business and becomes its owner.
CREATE OR REPLACE FUNCTION public.uv_create_org(p_name text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  INSERT INTO public.uv_orgs(name, created_by) VALUES (btrim(p_name), auth.uid()) RETURNING id INTO o;
  INSERT INTO public.uv_members(org_id, user_id, role) VALUES (o, auth.uid(), 'owner');
  INSERT INTO public.uv_audit(actor_id, org_id, action, target) VALUES (auth.uid(), o, 'org_created', o);
  RETURN o;
END $$;

-- Owner/admin add staff by the person's account id (the app looks it up from an email it trusts).
CREATE OR REPLACE FUNCTION public.uv_add_member(p_org uuid, p_user uuid, p_role text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE me text := public.uv_role(p_org);
BEGIN
  IF me IS NULL OR me NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_role NOT IN ('admin', 'staff') OR (p_role = 'admin' AND me <> 'owner') THEN RAISE EXCEPTION 'bad_role'; END IF;
  INSERT INTO public.uv_members(org_id, user_id, role) VALUES (p_org, p_user, p_role)
  ON CONFLICT (org_id, user_id) DO NOTHING;
  INSERT INTO public.uv_audit(actor_id, org_id, action, target) VALUES (auth.uid(), p_org, 'member_added', p_user);
  RETURN 'ok';
END $$;

-- Owner/admin: the business's join code (created on first use).
CREATE OR REPLACE FUNCTION public.uv_join_code(p_org uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v text;
BEGIN
  IF coalesce(public.uv_role(p_org), '') NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  SELECT join_code INTO v FROM public.uv_orgs WHERE id = p_org;
  WHILE v IS NULL LOOP
    BEGIN
      UPDATE public.uv_orgs SET join_code = public.uv_new_code() WHERE id = p_org RETURNING join_code INTO v;
    EXCEPTION WHEN unique_violation THEN v := NULL;
    END;
  END LOOP;
  RETURN v;
END $$;

-- Anyone (even signed out) may see which business a code belongs to, before deciding to join.
CREATE OR REPLACE FUNCTION public.uv_preview_code(p_code text) RETURNS TABLE(org_id uuid, org_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id, name FROM public.uv_orgs WHERE join_code = upper(btrim(p_code));
$$;

-- Customer: join with explicit consent; AI reading of their files needs its own separate yes.
CREATE OR REPLACE FUNCTION public.uv_join(p_code text, p_consent boolean, p_ai_consent boolean DEFAULT false, p_name text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF p_consent IS NOT TRUE THEN RAISE EXCEPTION 'consent_required'; END IF;
  SELECT id INTO o FROM public.uv_orgs WHERE join_code = upper(btrim(p_code));
  IF o IS NULL THEN RAISE EXCEPTION 'bad_code'; END IF;
  INSERT INTO public.uv_customer_links(org_id, customer_id, display_name, status, consent_at, ai_consent_at)
  VALUES (o, auth.uid(), nullif(btrim(coalesce(p_name, '')), ''), 'active', now(), CASE WHEN p_ai_consent THEN now() END)
  ON CONFLICT (org_id, customer_id) DO UPDATE SET status = 'active', consent_at = now(),
    ai_consent_at = CASE WHEN p_ai_consent THEN now() END, display_name = coalesce(EXCLUDED.display_name, public.uv_customer_links.display_name);
  INSERT INTO public.uv_audit(actor_id, org_id, action, target) VALUES (auth.uid(), o, 'joined', auth.uid());
  RETURN o;
END $$;

-- Customer: leave (name hidden from the business, no new files) or change the AI choice.
CREATE OR REPLACE FUNCTION public.uv_leave(p_org uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.uv_customer_links SET status = 'left', ai_consent_at = NULL WHERE org_id = p_org AND customer_id = auth.uid();
  INSERT INTO public.uv_audit(actor_id, org_id, action, target) VALUES (auth.uid(), p_org, 'left', auth.uid());
END $$;
CREATE OR REPLACE FUNCTION public.uv_set_ai_consent(p_org uuid, p_yes boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.uv_customer_links SET ai_consent_at = CASE WHEN p_yes THEN now() END
  WHERE org_id = p_org AND customer_id = auth.uid() AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'not_joined'; END IF;
END $$;

-- Member: the business's customers (name only while joined) with file counts.
CREATE OR REPLACE FUNCTION public.uv_list_customers(p_org uuid)
RETURNS TABLE(customer_id uuid, display_name text, status text, ai_ok boolean, joined_at timestamptz, file_count integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.uv_is_member(p_org) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY SELECT l.customer_id, CASE WHEN l.status = 'active' THEN coalesce(l.display_name, '') ELSE '' END,
    l.status, l.ai_consent_at IS NOT NULL, l.joined_at,
    (SELECT count(*)::int FROM public.uv_files f WHERE f.org_id = p_org AND f.customer_id = l.customer_id)
  FROM public.uv_customer_links l WHERE l.org_id = p_org
  ORDER BY (l.status = 'active') DESC, l.joined_at DESC LIMIT 2000;
END $$;

-- Member: record an uploaded file for a joined customer. An AI summary is refused unless that customer said yes.
CREATE OR REPLACE FUNCTION public.uv_add_file(p_org uuid, p_customer uuid, p_title text, p_kind text, p_file_path text,
  p_doc_date date DEFAULT NULL, p_ocr_text text DEFAULT NULL, p_ai_summary text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE fid uuid; ai_ok boolean;
BEGIN
  IF NOT public.uv_is_member(p_org) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  SELECT ai_consent_at IS NOT NULL INTO ai_ok FROM public.uv_customer_links
  WHERE org_id = p_org AND customer_id = p_customer AND status = 'active';
  IF ai_ok IS NULL THEN RAISE EXCEPTION 'customer_not_joined'; END IF;
  IF nullif(btrim(coalesce(p_ai_summary, '')), '') IS NOT NULL AND NOT ai_ok THEN RAISE EXCEPTION 'ai_not_allowed'; END IF;
  IF p_file_path IS NULL OR p_file_path NOT LIKE p_org::text || '/' || p_customer::text || '/%'
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'customer-files' AND o.name = p_file_path)
    THEN RAISE EXCEPTION 'bad_file'; END IF;
  INSERT INTO public.uv_files(org_id, customer_id, title, kind, file_path, created_by, doc_date, ocr_text, ai_summary)
  VALUES (p_org, p_customer, btrim(p_title), coalesce(nullif(btrim(p_kind), ''), 'other'), p_file_path, auth.uid(), p_doc_date,
    nullif(left(btrim(coalesce(p_ocr_text, '')), 8000), ''), nullif(left(btrim(coalesce(p_ai_summary, '')), 1000), ''))
  RETURNING id INTO fid;
  INSERT INTO public.uv_audit(actor_id, org_id, action, target) VALUES (auth.uid(), p_org, 'file_added', fid);
  RETURN fid;
END $$;

-- Owner/admin: remove a mistaken file record (the app then deletes the stored object).
CREATE OR REPLACE FUNCTION public.uv_delete_file(p_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f public.uv_files;
BEGIN
  SELECT * INTO f FROM public.uv_files WHERE id = p_id;
  IF f.id IS NULL OR coalesce(public.uv_role(f.org_id), '') NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  DELETE FROM public.uv_files WHERE id = p_id;
  INSERT INTO public.uv_audit(actor_id, org_id, action, target) VALUES (auth.uid(), f.org_id, 'file_deleted', p_id);
  RETURN f.file_path;
END $$;

-- Customer: every file any business keeps for them.
CREATE OR REPLACE FUNCTION public.uv_my_files()
RETURNS TABLE(id uuid, org_name text, title text, kind text, doc_date date, ai_summary text, file_path text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.id, o.name, f.title, f.kind, f.doc_date, f.ai_summary, f.file_path, f.created_at
  FROM public.uv_files f JOIN public.uv_orgs o ON o.id = f.org_id
  WHERE f.customer_id = auth.uid() ORDER BY f.created_at DESC LIMIT 1000;
$$;

REVOKE ALL ON FUNCTION public.uv_role(uuid), public.uv_is_member(uuid), public.uv_upload_ok(text, text), public.uv_new_code(),
  public.uv_create_org(text), public.uv_add_member(uuid, uuid, text), public.uv_join_code(uuid), public.uv_preview_code(text),
  public.uv_join(text, boolean, boolean, text), public.uv_leave(uuid), public.uv_set_ai_consent(uuid, boolean),
  public.uv_list_customers(uuid), public.uv_add_file(uuid, uuid, text, text, text, date, text, text), public.uv_delete_file(uuid),
  public.uv_my_files() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.uv_role(uuid), public.uv_is_member(uuid), public.uv_upload_ok(text, text),
  public.uv_create_org(text), public.uv_add_member(uuid, uuid, text), public.uv_join_code(uuid), public.uv_preview_code(text),
  public.uv_join(text, boolean, boolean, text), public.uv_leave(uuid), public.uv_set_ai_consent(uuid, boolean),
  public.uv_list_customers(uuid), public.uv_add_file(uuid, uuid, text, text, text, date, text, text), public.uv_delete_file(uuid),
  public.uv_my_files() TO authenticated;
GRANT EXECUTE ON FUNCTION public.uv_preview_code(text) TO anon;
