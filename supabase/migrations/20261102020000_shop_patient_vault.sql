-- Chemist patient vault (owner request 2 Nov 2026): each shop keeps files for the patients who joined it.
-- Adds new objects only. Not applied to the live project until the owner approves.
-- Rules:
--  * Shop members see their joined patients (name/phone only while the patient is still joined).
--  * Files live in private bucket shop-patient-files at <business_id>/<patient_id>/<file>.
--  * A shop member can add a file only for a patient currently joined to that shop.
--  * A file is readable by members of that shop and by the patient it belongs to (short signed URLs).
--  * Rows change only through RPCs (audited, no titles/medicine names in audit_logs).

CREATE TABLE public.shop_patient_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  kind text NOT NULL DEFAULT 'other' CHECK (kind IN ('prescription', 'bill', 'report', 'other')),
  file_path text NOT NULL UNIQUE,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shop_patient_files_shop_patient_idx ON public.shop_patient_files (business_id, patient_id, created_at DESC);
CREATE INDEX shop_patient_files_patient_idx ON public.shop_patient_files (patient_id);
CREATE INDEX shop_patient_files_created_by_idx ON public.shop_patient_files (created_by);
ALTER TABLE public.shop_patient_files ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shop_patient_files FROM anon, authenticated;
GRANT SELECT ON public.shop_patient_files TO authenticated;
GRANT ALL ON public.shop_patient_files TO service_role;
CREATE POLICY spf_read ON public.shop_patient_files FOR SELECT TO authenticated
  USING (patient_id = (select auth.uid()) OR public.is_business_member(business_id));

INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
VALUES ('shop-patient-files', 'shop-patient-files', false, 10485760,
        ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif'])
ON CONFLICT (id) DO NOTHING;

-- True only for a member of the shop asking about a patient currently joined to it
-- (patient_shop_links is patient-only under RLS, so storage policies need this checked helper).
CREATE OR REPLACE FUNCTION public.shop_patient_upload_ok(p_business text, p_patient text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_business ~ '^[0-9a-f-]{36}$' AND p_patient ~ '^[0-9a-f-]{36}$'
    AND public.is_business_member(p_business::uuid)
    AND EXISTS (SELECT 1 FROM public.patient_shop_links l
      WHERE l.business_id = p_business::uuid AND l.patient_id = p_patient::uuid AND l.status = 'active');
$$;

-- Upload: member of the shop in folder 1, patient in folder 2 currently joined to that shop.
CREATE POLICY shop_patient_files_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'shop-patient-files'
    AND public.shop_patient_upload_ok((storage.foldername(name))[1], (storage.foldername(name))[2]));
-- Read: only files that have a vault row, by that shop's members or that patient.
CREATE POLICY shop_patient_files_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'shop-patient-files' AND EXISTS (SELECT 1 FROM public.shop_patient_files f
    WHERE f.file_path = storage.objects.name
      AND (f.patient_id = (select auth.uid()) OR public.is_business_member(f.business_id))));
-- Uploader may read back an object not yet recorded (needed to finish recording it).
CREATE POLICY shop_patient_files_read_pending ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'shop-patient-files' AND owner = (select auth.uid())
    AND public.shop_patient_upload_ok((storage.foldername(name))[1], (storage.foldername(name))[2]));
-- Delete: shop owner/admin only (mistaken uploads); the row is removed by delete_shop_patient_file.
CREATE POLICY shop_patient_files_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'shop-patient-files' AND (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    AND public.is_business_admin(((storage.foldername(name))[1])::uuid));

-- Shop member: joined patients with counts.
CREATE OR REPLACE FUNCTION public.list_shop_patients(p_business uuid)
RETURNS TABLE(patient_id uuid, patient_name text, patient_phone text, status text, joined_at timestamptz,
  file_count integer, shared_count integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
  SELECT l.patient_id,
    CASE WHEN l.status = 'active' THEN coalesce(pr.full_name, '') ELSE '' END,
    CASE WHEN l.status = 'active' THEN pr.phone END,
    l.status, l.joined_at,
    (SELECT count(*)::int FROM public.shop_patient_files f WHERE f.business_id = p_business AND f.patient_id = l.patient_id),
    (SELECT count(*)::int FROM public.patient_record_shares s WHERE s.business_id = p_business
       AND s.patient_id = l.patient_id AND public.share_is_live(s))
  FROM public.patient_shop_links l
  LEFT JOIN public.profiles pr ON pr.user_id = l.patient_id
  WHERE l.business_id = p_business
  ORDER BY (l.status = 'active') DESC, l.joined_at DESC
  LIMIT 1000;
END $$;

-- Shop member: record an uploaded file for a joined patient.
CREATE OR REPLACE FUNCTION public.add_shop_patient_file(p_business uuid, p_patient uuid, p_title text, p_kind text, p_file_path text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE fid uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patient_shop_links WHERE business_id = p_business AND patient_id = p_patient AND status = 'active')
    THEN RAISE EXCEPTION 'patient_not_joined'; END IF;
  IF p_file_path IS NULL OR p_file_path NOT LIKE p_business::text || '/' || p_patient::text || '/%'
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'shop-patient-files' AND o.name = p_file_path)
    THEN RAISE EXCEPTION 'bad_file'; END IF;
  INSERT INTO public.shop_patient_files(business_id, patient_id, title, kind, file_path, created_by)
  VALUES (p_business, p_patient, btrim(p_title), coalesce(p_kind, 'other'), p_file_path, auth.uid())
  RETURNING id INTO fid;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'shop_patient_file', fid, 'added', '{}'::jsonb);
  RETURN fid;
END $$;

-- Shop owner/admin: remove a file record (app then deletes the storage object).
CREATE OR REPLACE FUNCTION public.delete_shop_patient_file(p_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f public.shop_patient_files;
BEGIN
  SELECT * INTO f FROM public.shop_patient_files WHERE id = p_id;
  IF f.id IS NULL OR auth.uid() IS NULL OR NOT public.is_business_admin(f.business_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  DELETE FROM public.shop_patient_files WHERE id = p_id;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), f.business_id, 'shop_patient_file', p_id, 'deleted', '{}'::jsonb);
  RETURN f.file_path;
END $$;

-- Patient: files their shops stored for them.
CREATE OR REPLACE FUNCTION public.list_my_shop_files()
RETURNS TABLE(id uuid, shop_name text, title text, kind text, file_path text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.id, coalesce(b.legal_name, ''), f.title, f.kind, f.file_path, f.created_at
  FROM public.shop_patient_files f JOIN public.businesses b ON b.id = f.business_id
  WHERE f.patient_id = auth.uid()
  ORDER BY f.created_at DESC LIMIT 500;
$$;

REVOKE ALL ON FUNCTION public.list_shop_patients(uuid), public.add_shop_patient_file(uuid, uuid, text, text, text),
  public.delete_shop_patient_file(uuid), public.list_my_shop_files(), public.shop_patient_upload_ok(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_shop_patients(uuid), public.add_shop_patient_file(uuid, uuid, text, text, text),
  public.delete_shop_patient_file(uuid), public.list_my_shop_files(), public.shop_patient_upload_ok(text, text) TO authenticated;
