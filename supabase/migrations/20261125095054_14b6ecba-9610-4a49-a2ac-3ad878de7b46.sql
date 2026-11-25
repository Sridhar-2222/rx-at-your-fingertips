CREATE OR REPLACE FUNCTION public.add_business_member(p_business uuid, p_email text, p_role text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare my_role text := public.member_role(p_business); target uuid;
begin
  if my_role is null or my_role not in ('owner','admin') then raise exception 'not_allowed'; end if;
  if p_role not in ('admin','staff') then raise exception 'bad_role'; end if;
  if p_role = 'admin' and my_role <> 'owner' then raise exception 'not_allowed'; end if;
  select u.id into target from auth.users u where lower(u.email) = lower(trim(p_email)) and u.email_confirmed_at is not null;
  if target is null then raise exception 'user_not_found'; end if;
  if exists(select 1 from public.business_members where business_id = p_business and user_id = target) then raise exception 'already_member'; end if;
  insert into public.business_members(business_id, user_id, role) values (p_business, target, p_role);
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), p_business, 'business_member', target, 'add', jsonb_build_object('role', p_role));
  return 'ok';
end; $function$;

CREATE OR REPLACE FUNCTION customer_vault.add_business_member(p_business uuid, p_email text, p_role text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'customer_vault'
AS $function$
DECLARE me text := customer_vault.member_role(p_business); u uuid;
BEGIN
  IF me IS NULL OR me NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF EXISTS (SELECT 1 FROM customer_vault.businesses WHERE id = p_business AND fingertip_business_id IS NOT NULL)
    THEN RAISE EXCEPTION 'staff_managed_in_fingertip'; END IF;
  IF p_role NOT IN ('admin', 'staff') OR (p_role = 'admin' AND me <> 'owner') THEN RAISE EXCEPTION 'bad_role'; END IF;
  SELECT id INTO u FROM auth.users WHERE lower(email) = lower(btrim(p_email)) AND email_confirmed_at IS NOT NULL;
  IF u IS NULL THEN RAISE EXCEPTION 'user_not_found'; END IF;
  INSERT INTO customer_vault.business_members(business_id, user_id, role) VALUES (p_business, u, p_role) ON CONFLICT DO NOTHING;
  RETURN 'ok';
END $function$;

CREATE OR REPLACE FUNCTION customer_vault.share_document(p_doc uuid, p_business uuid DEFAULT NULL::uuid, p_email text DEFAULT NULL::text, p_days integer DEFAULT NULL::integer, p_can_download boolean DEFAULT true)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'customer_vault'
AS $function$
DECLARE s uuid; u uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM customer_vault.vault_documents WHERE id = p_doc AND owner_id = auth.uid()) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF (p_business IS NULL) = (p_email IS NULL) THEN RAISE EXCEPTION 'one_recipient'; END IF;
  IF p_days IS NOT NULL AND (p_days < 1 OR p_days > 3650) THEN RAISE EXCEPTION 'bad_days'; END IF;
  IF p_business IS NOT NULL AND NOT EXISTS (SELECT 1 FROM customer_vault.customer_links WHERE business_id = p_business AND customer_id = auth.uid() AND status = 'active')
    THEN RAISE EXCEPTION 'business_not_linked'; END IF;
  IF p_email IS NOT NULL THEN
    SELECT id INTO u FROM auth.users WHERE lower(email) = lower(btrim(p_email)) AND email_confirmed_at IS NOT NULL;
    IF u IS NULL THEN RAISE EXCEPTION 'user_not_found'; END IF;
    IF u = auth.uid() THEN RAISE EXCEPTION 'one_recipient'; END IF;
  END IF;
  INSERT INTO customer_vault.document_shares(document_id, owner_id, grantee_business, grantee_user, can_download, expires_at)
  VALUES (p_doc, auth.uid(), p_business, u, coalesce(p_can_download, true), CASE WHEN p_days IS NOT NULL THEN now() + make_interval(days => p_days) END)
  RETURNING id INTO s;
  PERFORM customer_vault.log_activity(auth.uid(), 'shared', p_doc, p_business);
  RETURN s;
END $function$;

CREATE OR REPLACE FUNCTION customer_vault.uv_new_code()
 RETURNS text LANGUAGE sql SET search_path TO 'customer_vault'
AS $function$
  SELECT string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 32), 1), '')
  FROM (SELECT extensions.gen_random_bytes(8) AS b) r, generate_series(0, 7) i;
$function$;

CREATE OR REPLACE FUNCTION public.record_bill(p_order uuid, p_bill_number text, p_subtotal numeric, p_tax numeric, p_file_path text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
declare o record; bn text := btrim(coalesce(p_bill_number,'')); bid uuid; calc_sub numeric; calc_tax numeric;
begin
  select * into o from public.orders where id = p_order;
  if o.id is null or not public.is_business_member(o.distributor_id) then raise exception 'not_allowed'; end if;
  if o.status not in ('accepted','part_fulfilled') then raise exception 'order_not_ready'; end if;
  if exists(select 1 from public.bills where order_id = p_order) then raise exception 'already_billed'; end if;
  if length(bn) < 1 or length(bn) > 60 then raise exception 'bad_bill_number'; end if;
  if p_subtotal is null or p_subtotal < 0 or p_subtotal > 100000000 or p_tax is null or p_tax < 0 or p_tax > 100000000 then raise exception 'bad_amount'; end if;
  select sum(coalesce(confirmed_qty,0) * confirmed_rate), sum(coalesce(confirmed_qty,0) * confirmed_rate * coalesce(gst_percent,0) / 100)
    into calc_sub, calc_tax from public.order_items where order_id = p_order and confirmed_rate is not null;
  if coalesce(calc_sub,0) > 0 and (abs(round(p_subtotal,2) - round(calc_sub,2)) > 1 or abs(round(p_tax,2) - round(calc_tax,2)) > 1) then
    raise exception 'amount_mismatch';
  end if;
  if p_file_path is null or split_part(p_file_path,'/',1) <> o.distributor_id::text or split_part(p_file_path,'/',2) <> o.id::text
     or not exists(select 1 from storage.objects s where s.bucket_id = 'bill-files' and s.name = p_file_path) then raise exception 'bad_file'; end if;
  if exists(select 1 from public.bills where distributor_id = o.distributor_id and lower(bill_number) = lower(bn)) then raise exception 'duplicate_bill_number'; end if;
  insert into public.bills(order_id, distributor_id, chemist_id, bill_number, subtotal, tax_total, grand_total, issued_by, file_path)
  values (o.id, o.distributor_id, o.chemist_id, bn, round(p_subtotal,2), round(p_tax,2), round(p_subtotal,2) + round(p_tax,2), auth.uid(), p_file_path)
  returning id into bid;
  update public.orders set status = 'billed', updated_at = now() where id = o.id;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), o.distributor_id, 'bill', bid, 'record', jsonb_build_object('order', o.id, 'total', round(p_subtotal,2) + round(p_tax,2)));
  return bid;
end $function$;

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
    IF auth.uid() IS NOT NULL AND NOT public.is_business_admin(NEW.business_id) THEN RAISE EXCEPTION 'verify_needs_owner'; END IF;
    NEW.verified_by := auth.uid(); NEW.verified_at := now();
  ELSIF NEW.review_status = 'needs_review' THEN
    NEW.verified_by := NULL; NEW.verified_at := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.verified_by := OLD.verified_by; NEW.verified_at := OLD.verified_at;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

DROP POLICY IF EXISTS edu_update_own ON public.edu_videos;
CREATE POLICY edu_update_own ON public.edu_videos FOR UPDATE TO authenticated
  USING (uploaded_by = auth.uid())
  WITH CHECK (uploaded_by = auth.uid() AND (NOT published OR public.can_publish_videos()));