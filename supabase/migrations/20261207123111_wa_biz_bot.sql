-- 7 Dec 2026 (owner "keep all" on the 7 WhatsApp Business screens, Dept 02): the bot's Business menu.
-- ADDITIVE ONLY: five service-role functions + one more allowed bot step name ('biz') in wa_pending. No table, policy,
-- grant or data change.
-- Each one becomes the person linked to the WhatsApp number (wa_act_as) and then uses the SAME checks the Business page
-- uses (customer_vault.is_member, save_catalog_item, set_order_status), so the bot can never do more than the page.
-- Rollback:
--   drop function public.wa_biz_mine(text); drop function public.wa_biz_summary(text, uuid);
--   drop function public.wa_biz_catalog_add(text, uuid, text, bigint, text); drop function public.wa_biz_orders(text, uuid);
--   drop function public.wa_biz_order_ready(text, uuid, uuid);
--   delete from public.wa_pending where action = 'biz'; then re-add wa_pending_action_check without 'biz'.
BEGIN;

-- The Business menu keeps its one waiting step (e.g. "send the item photo") in wa_pending like every other bot step.
ALTER TABLE public.wa_pending DROP CONSTRAINT IF EXISTS wa_pending_action_check;
ALTER TABLE public.wa_pending ADD CONSTRAINT wa_pending_action_check
  CHECK (action = ANY (ARRAY['order','pick_shop','save_media','item_category','seva','shop','vault_hold','vault_pick','find','hj_resume','hj_jobs','chem','mock','biz']::text[]));

-- Businesses this number's account belongs to (owner, admin, staff). health = linked to a Fingertip health shop or tagged
-- medical/pharmacy/hospital/clinic: orders for these never go through WhatsApp (rule 00), only the page.
CREATE OR REPLACE FUNCTION public.wa_biz_mine(p_number text)
RETURNS TABLE(business_id uuid, name text, role text, health boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RETURN; END IF;
  RETURN QUERY
    SELECT b.id, b.name, m.role,
      (b.fingertip_business_id IS NOT NULL
        OR EXISTS (SELECT 1 FROM unnest(coalesce(b.tags, '{}'::text[])) t
                   WHERE t ~* '(medic|pharma|chemist|drug|hospital|clinic|మెడికల్|ఫార్మసీ|హాస్పిటల్|క్లినిక్|మందు)'))
    FROM customer_vault.business_members m JOIN customer_vault.businesses b ON b.id = m.business_id
    WHERE m.user_id = uid
    ORDER BY b.created_at DESC
    LIMIT 9;
END $$;

-- Today's numbers for one business (India date) + catalogue size + join code. Members only.
CREATE OR REPLACE FUNCTION public.wa_biz_summary(p_number text, p_business uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE today date := (now() AT TIME ZONE 'Asia/Kolkata')::date; v_code text;
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  -- The join code is for owner/admin only (the page's own rule); staff get no share link.
  IF coalesce(customer_vault.member_role(p_business), '') IN ('owner', 'admin') THEN v_code := customer_vault.business_join_code(p_business); END IF;
  RETURN jsonb_build_object(
    'name', (SELECT name FROM customer_vault.businesses WHERE id = p_business),
    'orders_today', (SELECT count(*) FROM customer_vault.biz_orders o WHERE o.business_id = p_business
                      AND (o.created_at AT TIME ZONE 'Asia/Kolkata')::date = today),
    'waiting', (SELECT count(*) FROM customer_vault.biz_orders o WHERE o.business_id = p_business AND o.status IN ('requested', 'accepted')),
    'new_customers', (SELECT count(*) FROM customer_vault.customer_links l WHERE l.business_id = p_business
                      AND l.status = 'active' AND (l.consent_at AT TIME ZONE 'Asia/Kolkata')::date = today),
    'received_today_paise', (SELECT coalesce(sum(e.amount_paise), 0) FROM customer_vault.khata_events e WHERE e.business_id = p_business
                      AND e.kind = 'receipt' AND e.status = 'posted' AND e.entry_date = today),
    'received_today_count', (SELECT count(*) FROM customer_vault.khata_events e WHERE e.business_id = p_business
                      AND e.kind = 'receipt' AND e.status = 'posted' AND e.entry_date = today),
    'items', (SELECT count(*) FROM customer_vault.catalog_items c WHERE c.business_id = p_business),
    'join_code', v_code);
END $$;

-- Catalogue: one item by name + price (+ a photo the bot already stored at catalog-media/<business>/<uuid>.<ext>).
CREATE OR REPLACE FUNCTION public.wa_biz_catalog_add(p_number text, p_business uuid, p_name text, p_price_paise bigint, p_photo_path text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF p_photo_path IS NOT NULL AND (p_photo_path NOT LIKE p_business::text || '/%' OR p_photo_path LIKE '%..%'
      OR p_photo_path !~ '\.(jpg|jpeg|png|webp)$') THEN RAISE EXCEPTION 'bad_path'; END IF;
  RETURN customer_vault.save_catalog_item(p_business, NULL, p_name, p_price_paise, NULL, 'WhatsApp', p_photo_path, NULL, NULL, true);
END $$;

-- Open orders, newest first (max 9). Only counts and codes: no customer name or phone goes into the chat.
CREATE OR REPLACE FUNCTION public.wa_biz_orders(p_number text, p_business uuid)
RETURNS TABLE(id uuid, number int, status text, lines int, total_paise bigint, customer_code text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
    SELECT o.id, o.number, o.status, jsonb_array_length(o.lines), o.total_paise,
      'CU-' || upper(substr(replace(o.customer_id::text, '-', ''), 1, 4))
    FROM customer_vault.biz_orders o
    WHERE o.business_id = p_business AND o.status IN ('requested', 'quoted', 'accepted', 'ready')
    ORDER BY o.updated_at DESC
    LIMIT 9;
END $$;

-- Mark an accepted order ready (the page's own rule decides; the bot only asks).
CREATE OR REPLACE FUNCTION public.wa_biz_order_ready(p_number text, p_business uuid, p_order uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF NOT EXISTS (SELECT 1 FROM customer_vault.biz_orders WHERE id = p_order AND business_id = p_business) THEN RAISE EXCEPTION 'not_found'; END IF;
  RETURN customer_vault.set_order_status(p_order, 'ready');
END $$;

REVOKE ALL ON FUNCTION public.wa_biz_mine(text), public.wa_biz_summary(text, uuid), public.wa_biz_catalog_add(text, uuid, text, bigint, text),
  public.wa_biz_orders(text, uuid), public.wa_biz_order_ready(text, uuid, uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wa_biz_mine(text), public.wa_biz_summary(text, uuid), public.wa_biz_catalog_add(text, uuid, text, bigint, text),
  public.wa_biz_orders(text, uuid), public.wa_biz_order_ready(text, uuid, uuid) TO service_role;
COMMIT;
