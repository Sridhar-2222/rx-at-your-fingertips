CREATE TABLE public.chemist_capture_drafts (
 id uuid PRIMARY KEY, business_id uuid NOT NULL REFERENCES public.businesses(id), created_by uuid NOT NULL DEFAULT auth.uid(),
 operation text NOT NULL, photos jsonb NOT NULL DEFAULT '[]', details jsonb NOT NULL DEFAULT '{}', consent_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'draft', recorded_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.chemist_capture_drafts TO authenticated;
GRANT ALL ON public.chemist_capture_drafts TO service_role;
ALTER TABLE public.chemist_capture_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY capture_read_own ON public.chemist_capture_drafts FOR SELECT TO authenticated USING (created_by=auth.uid() AND public.is_business_member(business_id));
CREATE OR REPLACE FUNCTION public.can_access_chemist_capture(p_path text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS (SELECT 1 FROM public.chemist_capture_drafts d WHERE d.business_id::text=split_part(p_path,'/',1) AND d.id::text=split_part(p_path,'/',2) AND d.created_by=auth.uid() AND public.is_business_member(d.business_id))
$$;
REVOKE ALL ON FUNCTION public.can_access_chemist_capture(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.can_access_chemist_capture(text) TO authenticated;
CREATE POLICY capture_photo_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='chemist-captures' AND public.can_access_chemist_capture(name));
CREATE POLICY capture_photo_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='chemist-captures' AND public.can_access_chemist_capture(name) AND lower(name) ~ '\.(jpg|jpeg|png|webp|heic|heif|pdf)$' AND EXISTS(SELECT 1 FROM public.chemist_capture_drafts d WHERE d.id::text=split_part(name,'/',2) AND d.status='draft'));
CREATE OR REPLACE FUNCTION public.save_chemist_capture(p_id uuid,p_business uuid,p_operation text,p_photos jsonb,p_details jsonb) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d public.chemist_capture_drafts; p jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_business_member(p_business) OR NOT EXISTS(SELECT 1 FROM businesses WHERE id=p_business AND kind='chemist') THEN RAISE EXCEPTION 'not_allowed'; END IF;
 IF p_operation NOT IN ('product','purchase','sale') OR jsonb_typeof(p_photos)<>'array' OR jsonb_array_length(p_photos)>10 OR jsonb_typeof(p_details)<>'object' OR octet_length(p_details::text)>60000 THEN RAISE EXCEPTION 'bad_draft'; END IF;
 SELECT * INTO d FROM chemist_capture_drafts WHERE id=p_id FOR UPDATE;
 IF FOUND AND (d.created_by<>auth.uid() OR d.business_id<>p_business OR d.operation<>p_operation OR d.status<>'draft') THEN RAISE EXCEPTION 'not_allowed'; END IF;
 FOR p IN SELECT value FROM jsonb_array_elements(p_photos) LOOP
  IF split_part(p->>'path','/',1)<>p_business::text OR split_part(p->>'path','/',2)<>p_id::text OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='chemist-captures' AND name=p->>'path') THEN RAISE EXCEPTION 'bad_photo'; END IF;
 END LOOP;
 INSERT INTO chemist_capture_drafts(id,business_id,operation,photos,details) VALUES(p_id,p_business,p_operation,p_photos,p_details)
 ON CONFLICT(id) DO UPDATE SET photos=excluded.photos,details=excluded.details,updated_at=now();
 RETURN p_id;
END $$;
REVOKE ALL ON FUNCTION public.save_chemist_capture(uuid,uuid,text,jsonb,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_chemist_capture(uuid,uuid,text,jsonb,jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.confirm_chemist_capture(p_id uuid,p_details jsonb,p_verified boolean) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE d public.chemist_capture_drafts; l jsonb; eid uuid; q numeric; rate numeric; n text; front_path text; back_path text; movekind text;
BEGIN
 SELECT * INTO d FROM chemist_capture_drafts WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR d.created_by<>auth.uid() OR NOT public.is_business_member(d.business_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
 IF d.status='recorded' THEN RETURN 'already_recorded'; END IF;
 IF p_verified IS DISTINCT FROM true OR jsonb_array_length(d.photos)=0 OR jsonb_typeof(p_details)<>'object' THEN RAISE EXCEPTION 'review_required'; END IF;
 IF d.operation='product' THEN
  SELECT value->>'path' INTO front_path FROM jsonb_array_elements(d.photos) WHERE value->>'side'='front' LIMIT 1;
  SELECT value->>'path' INTO back_path FROM jsonb_array_elements(d.photos) WHERE value->>'side'='back' LIMIT 1;
  IF front_path IS NULL OR (back_path IS NULL AND coalesce(p_details->>'back_not_applicable','false')<>'true') THEN RAISE EXCEPTION 'photos_required'; END IF;
  n:=nullif(btrim(p_details->>'product_name'),''); q:=nullif(p_details->>'quantity','')::numeric;
  IF n IS NULL OR q IS NULL THEN RAISE EXCEPTION 'details_required'; END IF;
  INSERT INTO shop_stock_entries(business_id,product_name,pack,batch,expiry_date,mrp,quantity,bin,front_photo_path,back_photo_path,review_status)
  VALUES(d.business_id,n,nullif(p_details->>'pack',''),nullif(p_details->>'batch',''),nullif(p_details->>'expiry_date','')::date,nullif(p_details->>'mrp','')::numeric,q,nullif(p_details->>'bin',''),front_path,back_path,'verified');
 ELSE
  IF jsonb_typeof(p_details->'lines') IS DISTINCT FROM 'array' OR jsonb_array_length(p_details->'lines') NOT BETWEEN 1 AND 60 THEN RAISE EXCEPTION 'lines_required'; END IF;
  IF d.operation='purchase' AND (nullif(btrim(p_details->>'supplier'),'') IS NULL OR nullif(btrim(p_details->>'invoice'),'') IS NULL) THEN RAISE EXCEPTION 'invoice_required'; END IF;
  movekind:=CASE d.operation WHEN 'purchase' THEN 'purchase' ELSE 'sale' END;
  FOR l IN SELECT value FROM jsonb_array_elements(p_details->'lines') LOOP
   q:=nullif(l->>'quantity','')::numeric; rate:=nullif(l->>'rate','')::numeric;
   IF q IS NULL OR q<=0 THEN RAISE EXCEPTION 'bad_qty'; END IF;
   eid:=nullif(l->>'entry_id','')::uuid;
   IF eid IS NULL AND d.operation='purchase' THEN
    n:=nullif(btrim(l->>'product_name'),''); IF n IS NULL THEN RAISE EXCEPTION 'name_required'; END IF;
    INSERT INTO shop_stock_entries(business_id,product_name,pack,batch,expiry_date,mrp,quantity,review_status)
    VALUES(d.business_id,n,nullif(l->>'pack',''),nullif(l->>'batch',''),nullif(l->>'expiry_date','')::date,nullif(l->>'mrp','')::numeric,0,'needs_review') RETURNING id INTO eid;
   END IF;
   IF eid IS NULL OR NOT EXISTS(SELECT 1 FROM shop_stock_entries WHERE id=eid AND business_id=d.business_id) THEN RAISE EXCEPTION 'wrong_shop'; END IF;
   PERFORM public.record_stock_movement(eid,movekind,q,rate,nullif(p_details->>'invoice',''),CASE WHEN d.operation='purchase' THEN p_details->>'supplier' ELSE NULL END,coalesce(nullif(p_details->>'date','')::date,current_date));
  END LOOP;
 END IF;
 UPDATE chemist_capture_drafts SET status='recorded',details=p_details,recorded_at=now(),updated_at=now() WHERE id=d.id;
 INSERT INTO audit_logs(actor_id,business_id,entity_type,entity_id,action,details) VALUES(auth.uid(),d.business_id,'chemist_capture',d.id,'confirmed',jsonb_build_object('operation',d.operation));
 RETURN 'recorded';
END $$;
REVOKE ALL ON FUNCTION public.confirm_chemist_capture(uuid,jsonb,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.confirm_chemist_capture(uuid,jsonb,boolean) TO authenticated;