CREATE TABLE public.prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  business_id uuid REFERENCES public.businesses(id),
  scope_key text GENERATED ALWAYS AS (COALESCE('b:' || business_id::text, 'u:' || user_id::text)) STORED,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  consent_at timestamptz NOT NULL,
  file_sha256 text NOT NULL CHECK (file_sha256 ~ '^[0-9a-f]{64}$'),
  page_count integer NOT NULL CHECK (page_count BETWEEN 1 AND 10),
  prescriber text CHECK (prescriber IS NULL OR char_length(prescriber) <= 120),
  rx_date date,
  status text NOT NULL DEFAULT 'needs_review' CHECK (status IN ('needs_review','reviewed')),
  reader text NOT NULL DEFAULT 'manual' CHECK (reader IN ('manual','ocr')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (scope_key, file_sha256)
);
CREATE TABLE public.prescription_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  page_no integer NOT NULL CHECK (page_no BETWEEN 1 AND 10),
  file_path text NOT NULL UNIQUE,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg','image/png','image/webp','application/pdf')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (prescription_id, page_no)
);
CREATE TABLE public.prescription_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prescription_id uuid NOT NULL REFERENCES public.prescriptions(id) ON DELETE CASCADE,
  line_no integer NOT NULL CHECK (line_no BETWEEN 1 AND 60),
  raw_text text NOT NULL DEFAULT '' CHECK (char_length(raw_text) <= 300),
  medicine_name text CHECK (medicine_name IS NULL OR char_length(medicine_name) <= 120),
  strength text CHECK (strength IS NULL OR char_length(strength) <= 40),
  formulation text CHECK (formulation IS NULL OR char_length(formulation) <= 40),
  dosage text CHECK (dosage IS NULL OR char_length(dosage) <= 60),
  frequency text CHECK (frequency IS NULL OR char_length(frequency) <= 60),
  duration text CHECK (duration IS NULL OR char_length(duration) <= 60),
  field_confidence jsonb NOT NULL DEFAULT '{}'::jsonb,
  evidence jsonb NOT NULL DEFAULT '{}'::jsonb,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','ocr')),
  verify_status text NOT NULL DEFAULT 'unverified' CHECK (verify_status IN ('unverified','confirmed','unreadable')),
  matched_product_id uuid REFERENCES public.master_products(id),
  confirmed_by uuid,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (prescription_id, line_no)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.prescriptions, public.prescription_pages, public.prescription_lines TO authenticated;
GRANT ALL ON public.prescriptions, public.prescription_pages, public.prescription_lines TO service_role;

CREATE OR REPLACE FUNCTION public.can_access_prescription(p_rx uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.prescriptions r WHERE r.id = p_rx AND (
    (r.business_id IS NULL AND r.user_id = auth.uid()) OR
    (r.business_id IS NOT NULL AND public.is_business_member(r.business_id))));
$$;
REVOKE ALL ON FUNCTION public.can_access_prescription(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_access_prescription(uuid) TO authenticated;

ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescription_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY rx_select ON public.prescriptions FOR SELECT TO authenticated USING (
  (business_id IS NULL AND user_id = auth.uid()) OR (business_id IS NOT NULL AND public.is_business_member(business_id)));
CREATE POLICY rx_insert ON public.prescriptions FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() AND (business_id IS NULL OR public.is_business_member(business_id)));
CREATE POLICY rx_update ON public.prescriptions FOR UPDATE TO authenticated USING (
  (business_id IS NULL AND user_id = auth.uid()) OR (business_id IS NOT NULL AND public.is_business_member(business_id)))
  WITH CHECK ((business_id IS NULL AND user_id = auth.uid()) OR (business_id IS NOT NULL AND public.is_business_member(business_id)));
CREATE POLICY rx_delete_patient ON public.prescriptions FOR DELETE TO authenticated USING (business_id IS NULL AND user_id = auth.uid());

CREATE POLICY rxp_select ON public.prescription_pages FOR SELECT TO authenticated USING (public.can_access_prescription(prescription_id));
CREATE POLICY rxp_insert ON public.prescription_pages FOR INSERT TO authenticated WITH CHECK (public.can_access_prescription(prescription_id));

CREATE POLICY rxl_select ON public.prescription_lines FOR SELECT TO authenticated USING (public.can_access_prescription(prescription_id));
CREATE POLICY rxl_insert ON public.prescription_lines FOR INSERT TO authenticated WITH CHECK (public.can_access_prescription(prescription_id));
CREATE POLICY rxl_update ON public.prescription_lines FOR UPDATE TO authenticated USING (public.can_access_prescription(prescription_id)) WITH CHECK (public.can_access_prescription(prescription_id));
CREATE POLICY rxl_delete ON public.prescription_lines FOR DELETE TO authenticated USING (public.can_access_prescription(prescription_id) AND verify_status <> 'confirmed');

-- validation
CREATE OR REPLACE FUNCTION public.prescription_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'needs_review'; NEW.reviewed_by := NULL; NEW.reviewed_at := NULL;
    IF NEW.consent_at IS NULL THEN RAISE EXCEPTION 'consent required'; END IF;
  ELSE
    IF NEW.user_id <> OLD.user_id OR NEW.business_id IS DISTINCT FROM OLD.business_id OR NEW.file_sha256 <> OLD.file_sha256 OR NEW.consent_at <> OLD.consent_at THEN
      RAISE EXCEPTION 'owner, file and consent cannot change'; END IF;
    IF NEW.status = 'reviewed' AND OLD.status <> 'reviewed' THEN
      NEW.reviewed_by := auth.uid(); NEW.reviewed_at := now();
    ELSIF NEW.status = 'needs_review' THEN NEW.reviewed_by := NULL; NEW.reviewed_at := NULL;
    ELSE NEW.reviewed_by := OLD.reviewed_by; NEW.reviewed_at := OLD.reviewed_at; END IF;
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER prescriptions_validate BEFORE INSERT OR UPDATE ON public.prescriptions FOR EACH ROW EXECUTE FUNCTION public.prescription_validate();

CREATE OR REPLACE FUNCTION public.prescription_line_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.source = 'ocr' THEN NEW.verify_status := 'unverified'; END IF;
  IF NEW.verify_status = 'confirmed' THEN
    IF NEW.medicine_name IS NULL OR btrim(NEW.medicine_name) = '' THEN RAISE EXCEPTION 'confirmed line needs medicine name'; END IF;
    IF TG_OP = 'INSERT' OR OLD.verify_status <> 'confirmed' OR ROW(NEW.medicine_name, NEW.strength, NEW.formulation, NEW.dosage, NEW.frequency, NEW.duration, NEW.matched_product_id) IS DISTINCT FROM ROW(OLD.medicine_name, OLD.strength, OLD.formulation, OLD.dosage, OLD.frequency, OLD.duration, OLD.matched_product_id) THEN
      NEW.confirmed_by := auth.uid(); NEW.confirmed_at := now();
    END IF;
  ELSE NEW.confirmed_by := NULL; NEW.confirmed_at := NULL; END IF;
  IF NEW.matched_product_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.master_products m WHERE m.id = NEW.matched_product_id AND m.catalog_status = 'verified') THEN
    RAISE EXCEPTION 'only verified catalogue products can be matched'; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER prescription_lines_validate BEFORE INSERT OR UPDATE ON public.prescription_lines FOR EACH ROW EXECUTE FUNCTION public.prescription_line_validate();

-- audit (no medicine text stored in audit)
CREATE OR REPLACE FUNCTION public.prescription_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; v_rx uuid; v_biz uuid;
BEGIN
  r := COALESCE(NEW, OLD);
  IF TG_TABLE_NAME = 'prescriptions' THEN v_rx := r.id; v_biz := r.business_id;
  ELSE v_rx := r.prescription_id; SELECT business_id INTO v_biz FROM public.prescriptions WHERE id = v_rx; END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), v_biz, TG_TABLE_NAME, r.id, lower(TG_OP),
    jsonb_build_object('prescription_id', v_rx) ||
    CASE WHEN TG_TABLE_NAME = 'prescription_lines' AND TG_OP <> 'DELETE' THEN jsonb_build_object('verify_status', NEW.verify_status, 'source', NEW.source)
         WHEN TG_TABLE_NAME = 'prescriptions' AND TG_OP <> 'DELETE' THEN jsonb_build_object('status', NEW.status)
         ELSE '{}'::jsonb END);
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.prescription_audit() FROM public, anon, authenticated;
CREATE TRIGGER prescriptions_audit AFTER INSERT OR UPDATE OR DELETE ON public.prescriptions FOR EACH ROW EXECUTE FUNCTION public.prescription_audit();
CREATE TRIGGER prescription_lines_audit AFTER INSERT OR UPDATE OR DELETE ON public.prescription_lines FOR EACH ROW EXECUTE FUNCTION public.prescription_audit();

-- storage: u/<user_id>/... for patients, b/<business_id>/... for shops
CREATE POLICY rx_scan_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'rx-scans' AND (
  ((storage.foldername(name))[1] = 'u' AND (storage.foldername(name))[2] = auth.uid()::text) OR
  ((storage.foldername(name))[1] = 'b' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$' AND public.is_business_member(((storage.foldername(name))[2])::uuid))));
CREATE POLICY rx_scan_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'rx-scans' AND (
  ((storage.foldername(name))[1] = 'u' AND (storage.foldername(name))[2] = auth.uid()::text) OR
  ((storage.foldername(name))[1] = 'b' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$' AND public.is_business_member(((storage.foldername(name))[2])::uuid))));
CREATE POLICY rx_scan_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'rx-scans' AND (
  ((storage.foldername(name))[1] = 'u' AND (storage.foldername(name))[2] = auth.uid()::text) OR
  ((storage.foldername(name))[1] = 'b' AND (storage.foldername(name))[2] ~ '^[0-9a-f-]{36}$' AND public.is_business_member(((storage.foldername(name))[2])::uuid)
    AND NOT EXISTS (SELECT 1 FROM public.prescription_pages p WHERE p.file_path = storage.objects.name))));