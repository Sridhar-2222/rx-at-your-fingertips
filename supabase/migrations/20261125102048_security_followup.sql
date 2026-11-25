-- Security follow-up (owner, 25 Nov 2026: "Fix security first"). Builds on Lovable's fix 20261125095054.
-- 1. Staff Check & confirm works again. 20261125095054 lets only owner/admin mark stock "verified", but
--    confirm_chemist_capture (photo Check & confirm, any member, after they tick "I checked every detail") inserts the
--    product row as verified in the staff member's name, so staff could no longer add stock from photos. The trigger
--    now also accepts a verify made inside confirm_chemist_capture (transaction-local flag that only this
--    SECURITY DEFINER function sets; PostgREST does not expose set_config). Direct table writes by staff still
--    cannot mark verified; owner Photo Desk review is unchanged.
-- 2. Training videos: a publisher could point a video row at another uploader's private file and publish it.
--    The row's file must stay in the uploader's own folder, and the bucket read rule checks the folder too.

CREATE OR REPLACE FUNCTION public.shop_stock_validate()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
BEGIN
  NEW.product_name := btrim(NEW.product_name);
  IF NEW.product_name = '' OR length(NEW.product_name) > 200 THEN RAISE EXCEPTION 'invalid_product_name'; END IF;
  IF NEW.quantity IS NULL OR NEW.quantity < 0 OR NEW.quantity > 1000000 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  IF NEW.mrp IS NOT NULL AND (NEW.mrp < 0 OR NEW.mrp > 1000000) THEN RAISE EXCEPTION 'invalid_mrp'; END IF;
  IF length(coalesce(NEW.pack,'')) > 60 OR length(coalesce(NEW.batch,'')) > 60 OR length(coalesce(NEW.bin,'')) > 60 OR length(coalesce(NEW.note,'')) > 500 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF NEW.review_status NOT IN ('needs_review','verified') THEN RAISE EXCEPTION 'bad_review_status'; END IF;
  IF NEW.front_photo_path IS NOT NULL AND split_part(NEW.front_photo_path,'/',1) <> NEW.business_id::text THEN RAISE EXCEPTION 'bad_photo_path'; END IF;
  IF NEW.back_photo_path IS NOT NULL AND split_part(NEW.back_photo_path,'/',1) <> NEW.business_id::text THEN RAISE EXCEPTION 'bad_photo_path'; END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.business_id := OLD.business_id;
    NEW.entered_by := OLD.entered_by;
    NEW.created_at := OLD.created_at;
    NEW.updated_by := auth.uid();
  END IF;
  IF NEW.review_status = 'verified' AND (TG_OP = 'INSERT' OR OLD.review_status <> 'verified') THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_business_admin(NEW.business_id)
       AND NOT (TG_OP = 'INSERT' AND coalesce(current_setting('rxf.capture_confirm', true), '') = 'on'
                AND public.is_business_member(NEW.business_id)) THEN
      RAISE EXCEPTION 'verify_needs_owner';
    END IF;
    NEW.verified_by := auth.uid(); NEW.verified_at := now();
  ELSIF NEW.review_status = 'needs_review' THEN
    NEW.verified_by := NULL; NEW.verified_at := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.verified_by := OLD.verified_by; NEW.verified_at := OLD.verified_at;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

-- Same as live (20261031030048) except the two set_config lines around the verified product insert.
CREATE OR REPLACE FUNCTION public.confirm_chemist_capture(p_id uuid, p_details jsonb, p_verified boolean)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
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
  PERFORM set_config('rxf.capture_confirm','on',true);
  INSERT INTO shop_stock_entries(business_id,product_name,pack,batch,expiry_date,mrp,quantity,bin,front_photo_path,back_photo_path,review_status)
  VALUES(d.business_id,n,nullif(p_details->>'pack',''),nullif(p_details->>'batch',''),nullif(p_details->>'expiry_date','')::date,nullif(p_details->>'mrp','')::numeric,q,nullif(p_details->>'bin',''),front_path,back_path,'verified');
  PERFORM set_config('rxf.capture_confirm','off',true);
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
END $function$;
REVOKE ALL ON FUNCTION public.confirm_chemist_capture(uuid,jsonb,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_chemist_capture(uuid,jsonb,boolean) TO authenticated;

-- Training videos: the file must stay in the uploader's own folder when the row is changed.
DROP POLICY IF EXISTS edu_update_own ON public.edu_videos;
CREATE POLICY edu_update_own ON public.edu_videos FOR UPDATE TO authenticated
  USING (uploaded_by = auth.uid())
  WITH CHECK (uploaded_by = auth.uid() AND split_part(file_path, '/', 1) = auth.uid()::text
              AND (NOT published OR public.can_publish_videos()));

-- Bucket read: a published row opens only a file in its own uploader's folder.
DROP POLICY IF EXISTS edu_vid_read ON storage.objects;
CREATE POLICY edu_vid_read ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'edu-videos' AND (
    (storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM public.edu_videos v
               WHERE v.file_path = objects.name AND v.published
                 AND (storage.foldername(objects.name))[1] = v.uploaded_by::text)));

-- 3. Shop requests (BharoSearch, 20261125064403): the update rule let a customer change any field of their own
--    request (e.g. mark it "done"), and an owner move a request to another customer. Now a request's shop,
--    customer, product, contact and date never change; the shop owner (or platform owner) changes only the status;
--    a customer may only cancel their own new request.
create or replace function public.bs_request_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if new.shop_id is distinct from old.shop_id or new.customer_id is distinct from old.customer_id
     or new.product_id is distinct from old.product_id or new.created_at is distinct from old.created_at
     or new.customer_name is distinct from old.customer_name or new.phone is distinct from old.phone
     or new.note is distinct from old.note then
    raise exception 'request_frozen';
  end if;
  if new.status is distinct from old.status and not (public.bs_is_owner(old.shop_id) or public.is_platform_owner()) then
    if not (old.customer_id = auth.uid() and old.status = 'new' and new.status = 'cancelled') then
      raise exception 'not_allowed';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists bs_requests_guard on public.bs_requests;
create trigger bs_requests_guard before update on public.bs_requests for each row execute function public.bs_request_guard();
