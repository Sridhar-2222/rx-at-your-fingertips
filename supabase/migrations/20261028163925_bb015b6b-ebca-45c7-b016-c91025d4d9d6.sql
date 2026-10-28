GRANT SELECT ON public.telangana_healthcare_directory TO anon, authenticated;
ALTER TABLE public.telangana_healthcare_directory ENABLE ROW LEVEL SECURITY;
CREATE POLICY directory_public_read ON public.telangana_healthcare_directory FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.shortage_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  product_name text NOT NULL,
  qty numeric NOT NULL DEFAULT 1,
  note text,
  status text NOT NULL DEFAULT 'open',
  created_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.shortage_items TO authenticated;
GRANT ALL ON public.shortage_items TO service_role;
ALTER TABLE public.shortage_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY shortage_read ON public.shortage_items FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY shortage_insert ON public.shortage_items FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id) AND created_by = auth.uid());
CREATE POLICY shortage_update ON public.shortage_items FOR UPDATE TO authenticated USING (public.is_business_member(business_id)) WITH CHECK (public.is_business_member(business_id));
CREATE OR REPLACE FUNCTION public.shortage_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.product_name := btrim(coalesce(NEW.product_name,''));
  IF NEW.product_name = '' OR length(NEW.product_name) > 200 THEN RAISE EXCEPTION 'invalid_product_name'; END IF;
  IF NEW.qty IS NULL OR NEW.qty <= 0 OR NEW.qty > 100000 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  IF length(coalesce(NEW.note,'')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF NEW.status NOT IN ('open','ordered','done') THEN RAISE EXCEPTION 'bad_status'; END IF;
  IF TG_OP = 'UPDATE' THEN NEW.business_id := OLD.business_id; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER shortage_validate_trg BEFORE INSERT OR UPDATE ON public.shortage_items FOR EACH ROW EXECUTE FUNCTION public.shortage_validate();

CREATE OR REPLACE FUNCTION public.import_distributor_stock(p_distributor uuid, p_file_name text, p_sha text, p_rows jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare uid uuid; r jsonb; n int; nm text; q numeric; m numeric; rt numeric; g numeric; ex date; k int := 0;
begin
  if not public.is_business_admin(p_distributor) then raise exception 'not_allowed'; end if;
  if (select kind from public.businesses where id = p_distributor) <> 'distributor' then raise exception 'not_distributor'; end if;
  if length(coalesce(p_file_name,'')) < 1 or length(p_file_name) > 200 or p_sha !~ '^[0-9a-f]{64}$' then raise exception 'bad_file'; end if;
  if exists(select 1 from public.stock_uploads where distributor_id = p_distributor and file_sha256 = p_sha) then raise exception 'duplicate_file'; end if;
  n := coalesce(jsonb_array_length(p_rows),0);
  if n < 1 or n > 20000 then raise exception 'bad_rows'; end if;
  insert into public.stock_uploads(distributor_id, file_name, file_sha256, status, uploaded_by) values (p_distributor, p_file_name, p_sha, 'staged', auth.uid()) returning id into uid;
  for r in select * from jsonb_array_elements(p_rows) loop
    k := k + 1;
    nm := btrim(coalesce(r->>'name',''));
    if nm = '' or length(nm) > 200 then raise exception 'bad_row_%', k; end if;
    q := nullif(r->>'qty','')::numeric; m := nullif(r->>'mrp','')::numeric; rt := nullif(r->>'rate','')::numeric; g := nullif(r->>'gst','')::numeric;
    ex := nullif(r->>'expiry','')::date;
    if q is null or q < 0 or q > 10000000 or (m is not null and (m < 0 or m > 1000000)) or (rt is not null and (rt < 0 or rt > 1000000)) or (g is not null and (g < 0 or g > 28)) then raise exception 'bad_row_%', k; end if;
    if length(coalesce(r->>'batch','')) > 60 then raise exception 'bad_row_%', k; end if;
    insert into public.distributor_stock(distributor_id, upload_id, source_product_name, batch, expiry_date, quantity, mrp, distributor_rate, gst_percent, match_status)
    values (p_distributor, uid, nm, nullif(btrim(coalesce(r->>'batch','')),''), ex, q, m, rt, g, 'unmatched');
  end loop;
  update public.stock_uploads set status = 'published' where id = uid;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_distributor, 'stock_upload', uid, 'import', jsonb_build_object('rows', n, 'file', p_file_name));
  return uid;
end $$;
REVOKE EXECUTE ON FUNCTION public.import_distributor_stock(uuid,text,text,jsonb) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.import_distributor_stock(uuid,text,text,jsonb) TO authenticated;

CREATE TABLE public.patient_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  kind text NOT NULL DEFAULT 'prescription',
  record_date date,
  file_path text NOT NULL,
  consent_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, DELETE ON public.patient_records TO authenticated;
GRANT ALL ON public.patient_records TO service_role;
ALTER TABLE public.patient_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY pr_own_read ON public.patient_records FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY pr_own_insert ON public.patient_records FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND split_part(file_path,'/',1) = auth.uid()::text);
CREATE POLICY pr_own_delete ON public.patient_records FOR DELETE TO authenticated USING (user_id = auth.uid());
CREATE OR REPLACE FUNCTION public.patient_record_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.title := btrim(coalesce(NEW.title,''));
  IF NEW.title = '' OR length(NEW.title) > 120 THEN RAISE EXCEPTION 'bad_title'; END IF;
  IF NEW.kind NOT IN ('prescription','report','other') THEN RAISE EXCEPTION 'bad_kind'; END IF;
  IF NEW.consent_at IS NULL THEN RAISE EXCEPTION 'consent_required'; END IF;
  IF NEW.record_date IS NOT NULL AND NEW.record_date > current_date + 1 THEN RAISE EXCEPTION 'bad_date'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER patient_record_validate_trg BEFORE INSERT ON public.patient_records FOR EACH ROW EXECUTE FUNCTION public.patient_record_validate();

CREATE TABLE public.patient_medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  dose text,
  every_days int NOT NULL DEFAULT 30,
  last_refill date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.patient_medicines TO authenticated;
GRANT ALL ON public.patient_medicines TO service_role;
ALTER TABLE public.patient_medicines ENABLE ROW LEVEL SECURITY;
CREATE POLICY pm_own ON public.patient_medicines FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE OR REPLACE FUNCTION public.patient_med_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.name := btrim(coalesce(NEW.name,''));
  IF NEW.name = '' OR length(NEW.name) > 120 OR length(coalesce(NEW.dose,'')) > 60 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF NEW.every_days < 1 OR NEW.every_days > 365 THEN RAISE EXCEPTION 'bad_days'; END IF;
  IF TG_OP = 'UPDATE' THEN NEW.user_id := OLD.user_id; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER patient_med_validate_trg BEFORE INSERT OR UPDATE ON public.patient_medicines FOR EACH ROW EXECUTE FUNCTION public.patient_med_validate();

CREATE POLICY vault_own_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'patient-vault' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY vault_own_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'patient-vault' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY vault_own_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'patient-vault' AND (storage.foldername(name))[1] = auth.uid()::text);