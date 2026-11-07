-- Universal customer vault (owner: "same vault for ALL business partners", 2 Nov 2026; built 7 Nov 2026 with full
-- authorisation). Brings in the prepared chemist patient vault (branch claude/chemist-patient-vault) and opens it to
-- every business kind: chemist, distributor, hospital, clinic. Customers (patients) join a business with its code and
-- consent; that business keeps their files privately. Additive except the four join functions (only their
-- kind = 'chemist' check is widened) and submit_preorder (gains a chemist-only check so pre-orders stay with chemists).
-- Files can carry text read ON THE PHONE (ocr_text) and a document date, so they can be searched; nothing is sent to
-- any cloud reader from this vault.

CREATE TABLE public.shop_patient_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  kind text NOT NULL DEFAULT 'other' CHECK (kind IN ('prescription', 'bill', 'report', 'other')),
  doc_date date CHECK (doc_date IS NULL OR doc_date BETWEEN DATE '2000-01-01' AND DATE '2100-01-01'),
  ocr_text text CHECK (ocr_text IS NULL OR char_length(ocr_text) <= 8000),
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
CREATE OR REPLACE FUNCTION public.add_shop_patient_file(p_business uuid, p_patient uuid, p_title text, p_kind text, p_file_path text,
  p_doc_date date DEFAULT NULL, p_ocr_text text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE fid uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patient_shop_links WHERE business_id = p_business AND patient_id = p_patient AND status = 'active')
    THEN RAISE EXCEPTION 'patient_not_joined'; END IF;
  IF p_file_path IS NULL OR p_file_path NOT LIKE p_business::text || '/' || p_patient::text || '/%'
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'shop-patient-files' AND o.name = p_file_path)
    THEN RAISE EXCEPTION 'bad_file'; END IF;
  INSERT INTO public.shop_patient_files(business_id, patient_id, title, kind, file_path, created_by, doc_date, ocr_text)
  VALUES (p_business, p_patient, btrim(p_title), coalesce(p_kind, 'other'), p_file_path, auth.uid(), p_doc_date,
    nullif(left(btrim(coalesce(p_ocr_text, '')), 8000), ''))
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
RETURNS TABLE(id uuid, shop_name text, title text, kind text, file_path text, created_at timestamptz, doc_date date)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT f.id, coalesce(b.legal_name, ''), f.title, f.kind, f.file_path, f.created_at, f.doc_date
  FROM public.shop_patient_files f JOIN public.businesses b ON b.id = f.business_id
  WHERE f.patient_id = auth.uid()
  ORDER BY f.created_at DESC LIMIT 500;
$$;

REVOKE ALL ON FUNCTION public.list_shop_patients(uuid), public.add_shop_patient_file(uuid, uuid, text, text, text, date, text),
  public.delete_shop_patient_file(uuid), public.list_my_shop_files(), public.shop_patient_upload_ok(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_shop_patients(uuid), public.add_shop_patient_file(uuid, uuid, text, text, text, date, text),
  public.delete_shop_patient_file(uuid), public.list_my_shop_files(), public.shop_patient_upload_ok(text, text) TO authenticated;

-- ---- Open joining to every business kind (was chemist only). Bodies copied from the live definitions on
-- 7 Nov 2026; only the kind check changes. ----
CREATE OR REPLACE FUNCTION public.shop_join_code(p_business uuid)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_admin(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_business AND kind IN ('chemist', 'distributor', 'hospital', 'clinic')) THEN RAISE EXCEPTION 'not_chemist'; END IF;
  SELECT code INTO v FROM public.shop_join_codes WHERE business_id = p_business;
  IF v IS NOT NULL THEN RETURN v; END IF;
  LOOP
    BEGIN
      v := public.new_join_code();
      INSERT INTO public.shop_join_codes(business_id, code, created_by) VALUES (p_business, v, auth.uid());
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      SELECT code INTO v FROM public.shop_join_codes WHERE business_id = p_business;
      IF v IS NOT NULL THEN RETURN v; END IF;
    END;
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'shop_join_code', p_business, 'created', '{}'::jsonb);
  RETURN v;
END $function$;

CREATE OR REPLACE FUNCTION public.rotate_shop_join_code(p_business uuid)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_admin(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_business AND kind IN ('chemist', 'distributor', 'hospital', 'clinic')) THEN RAISE EXCEPTION 'not_chemist'; END IF;
  LOOP
    BEGIN
      v := public.new_join_code();
      INSERT INTO public.shop_join_codes(business_id, code, created_by) VALUES (p_business, v, auth.uid())
      ON CONFLICT (business_id) DO UPDATE SET code = EXCLUDED.code, created_by = EXCLUDED.created_by, created_at = now();
      EXIT;
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'shop_join_code', p_business, 'rotated', '{}'::jsonb);
  RETURN v;
END $function$;

CREATE OR REPLACE FUNCTION public.preview_join_code(p_code text)
 RETURNS TABLE(business_id uuid, shop_name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT b.id, b.legal_name FROM public.shop_join_codes c JOIN public.businesses b ON b.id = c.business_id
  WHERE c.code = upper(btrim(p_code)) AND b.kind IN ('chemist', 'distributor', 'hospital', 'clinic');
$function$;

CREATE OR REPLACE FUNCTION public.join_shop(p_code text, p_consent boolean)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE biz uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF p_consent IS NOT TRUE THEN RAISE EXCEPTION 'consent_required'; END IF;
  SELECT c.business_id INTO biz FROM public.shop_join_codes c JOIN public.businesses b ON b.id = c.business_id
  WHERE c.code = upper(btrim(p_code)) AND b.kind IN ('chemist', 'distributor', 'hospital', 'clinic');
  IF biz IS NULL THEN RAISE EXCEPTION 'bad_code'; END IF;
  INSERT INTO public.patient_shop_links(patient_id, business_id, status, consent_at)
  VALUES (auth.uid(), biz, 'active', now())
  ON CONFLICT (patient_id, business_id) DO UPDATE SET status = 'active', consent_at = now(), updated_at = now();
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), biz, 'patient_shop_link', auth.uid(), 'joined', '{}'::jsonb);
  RETURN biz;
END $function$;

-- Pre-orders stay with chemists: joining a hospital, clinic or distributor never opens medicine pre-orders to it.
CREATE OR REPLACE FUNCTION public.submit_preorder(p_business uuid, p_request uuid, p_note text, p_items jsonb)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE oid uuid; it jsonb; n int := 0; nm text; q numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF p_request IS NULL THEN RAISE EXCEPTION 'bad_request'; END IF;
  SELECT id INTO oid FROM public.patient_preorders WHERE patient_id = auth.uid() AND client_request_id = p_request;
  IF oid IS NOT NULL THEN RETURN oid; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patient_shop_links WHERE patient_id = auth.uid() AND business_id = p_business AND status = 'active') THEN
    RAISE EXCEPTION 'not_joined';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_business AND kind = 'chemist') THEN RAISE EXCEPTION 'not_chemist'; END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'bad_items'; END IF;
  IF length(coalesce(p_note, '')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF (SELECT count(*) FROM public.patient_preorders WHERE patient_id = auth.uid() AND business_id = p_business AND status = 'requested') >= 5 THEN
    RAISE EXCEPTION 'too_many_open';
  END IF;
  INSERT INTO public.patient_preorders(patient_id, business_id, client_request_id, note)
  VALUES (auth.uid(), p_business, p_request, nullif(btrim(coalesce(p_note, '')), '')) RETURNING id INTO oid;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    n := n + 1;
    nm := btrim(coalesce(it->>'name', ''));
    BEGIN q := (it->>'qty')::numeric; EXCEPTION WHEN others THEN RAISE EXCEPTION 'bad_items'; END;
    IF nm = '' OR length(nm) > 120 OR q IS NULL OR q <> trunc(q) OR q < 1 OR q > 1000 THEN RAISE EXCEPTION 'bad_items'; END IF;
    INSERT INTO public.patient_preorder_items(preorder_id, line_no, medicine_name, qty) VALUES (oid, n, nm, q::int);
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'patient_preorder', oid, 'submitted', jsonb_build_object('items', n));
  RETURN oid;
END $function$;
