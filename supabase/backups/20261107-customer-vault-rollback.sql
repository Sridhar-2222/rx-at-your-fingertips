-- Rollback for 20261107140000_customer_vault (universal customer vault). Restores the five functions exactly as they
-- were live on 7 Nov 2026 (chemist-only joining; pre-orders without the kind check) and drops the vault objects.
-- WARNING: dropping the table and bucket removes any customer files stored meanwhile; export them first.
CREATE OR REPLACE FUNCTION public.shop_join_code(p_business uuid)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_admin(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_business AND kind = 'chemist') THEN RAISE EXCEPTION 'not_chemist'; END IF;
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
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_business AND kind = 'chemist') THEN RAISE EXCEPTION 'not_chemist'; END IF;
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
  WHERE c.code = upper(btrim(p_code)) AND b.kind = 'chemist';
$function$;
CREATE OR REPLACE FUNCTION public.join_shop(p_code text, p_consent boolean)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE biz uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF p_consent IS NOT TRUE THEN RAISE EXCEPTION 'consent_required'; END IF;
  SELECT c.business_id INTO biz FROM public.shop_join_codes c JOIN public.businesses b ON b.id = c.business_id
  WHERE c.code = upper(btrim(p_code)) AND b.kind = 'chemist';
  IF biz IS NULL THEN RAISE EXCEPTION 'bad_code'; END IF;
  INSERT INTO public.patient_shop_links(patient_id, business_id, status, consent_at)
  VALUES (auth.uid(), biz, 'active', now())
  ON CONFLICT (patient_id, business_id) DO UPDATE SET status = 'active', consent_at = now(), updated_at = now();
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), biz, 'patient_shop_link', auth.uid(), 'joined', '{}'::jsonb);
  RETURN biz;
END $function$;
-- submit_preorder: re-run its definition from 20261029152020_patient_qr_preorders.sql (identical to live before 7 Nov).
DROP FUNCTION IF EXISTS public.list_my_shop_files();
DROP FUNCTION IF EXISTS public.delete_shop_patient_file(uuid);
DROP FUNCTION IF EXISTS public.add_shop_patient_file(uuid, uuid, text, text, text, date, text);
DROP FUNCTION IF EXISTS public.list_shop_patients(uuid);
DROP POLICY IF EXISTS shop_patient_files_upload ON storage.objects;
DROP POLICY IF EXISTS shop_patient_files_read ON storage.objects;
DROP POLICY IF EXISTS shop_patient_files_read_pending ON storage.objects;
DROP POLICY IF EXISTS shop_patient_files_delete ON storage.objects;
DROP FUNCTION IF EXISTS public.shop_patient_upload_ok(text, text);
DROP TABLE IF EXISTS public.shop_patient_files;
-- Bucket removal (only if empty): DELETE FROM storage.buckets WHERE id = 'shop-patient-files';
