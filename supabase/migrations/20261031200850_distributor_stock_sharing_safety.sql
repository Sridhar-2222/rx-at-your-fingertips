-- Distributor stock sharing and allocation safety.
-- Exact quantities are opt-in per active chemist link. The public client never selects raw import rows.
-- Inventory shown here is the latest uploaded snapshot plus reservations/receipts tracked by this app;
-- it is not an ERP/POS feed and must not be described as guaranteed real-time stock.

CREATE TABLE public.distributor_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  distributor_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  source_product_name text NOT NULL CHECK (length(btrim(source_product_name)) BETWEEN 1 AND 200),
  normalized_name text GENERATED ALWAYS AS (lower(regexp_replace(btrim(source_product_name), '[[:space:]]+', ' ', 'g'))) STORED,
  on_hand numeric(16,3) NOT NULL DEFAULT 0 CHECK (on_hand >= 0),
  is_active boolean NOT NULL DEFAULT true,
  source_upload_id uuid NOT NULL,
  reported_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT distributor_inventory_dist_name_key UNIQUE (distributor_id, normalized_name),
  CONSTRAINT distributor_inventory_upload_distributor_fkey FOREIGN KEY (source_upload_id, distributor_id)
    REFERENCES public.stock_uploads(id, distributor_id)
);

ALTER TABLE public.order_items
  ADD COLUMN inventory_id uuid REFERENCES public.distributor_inventory(id) ON DELETE RESTRICT;

CREATE TABLE public.distributor_stock_sharing (
  link_id uuid PRIMARY KEY REFERENCES public.distributor_chemist_links(id) ON DELETE CASCADE,
  visibility_mode text NOT NULL DEFAULT 'hidden'
    CHECK (visibility_mode IN ('hidden', 'availability', 'exact')),
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.distributor_stock_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  order_item_id uuid NOT NULL UNIQUE REFERENCES public.order_items(id) ON DELETE CASCADE,
  inventory_id uuid NOT NULL REFERENCES public.distributor_inventory(id) ON DELETE RESTRICT,
  reserved_qty numeric(16,3) NOT NULL CHECK (reserved_qty > 0),
  consumed_qty numeric(16,3) NOT NULL DEFAULT 0 CHECK (consumed_qty >= 0),
  released_qty numeric(16,3) NOT NULL DEFAULT 0 CHECK (released_qty >= 0),
  status text NOT NULL CHECK (status IN ('reserved', 'consumed', 'released')),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT distributor_stock_reservation_closeout_check CHECK (consumed_qty + released_qty <= reserved_qty)
);
CREATE INDEX distributor_stock_reservations_available_idx
  ON public.distributor_stock_reservations(inventory_id) WHERE status = 'reserved';
CREATE INDEX distributor_inventory_search_idx
  ON public.distributor_inventory(distributor_id, normalized_name) WHERE is_active;

ALTER TABLE public.distributor_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distributor_stock_sharing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.distributor_stock_reservations ENABLE ROW LEVEL SECURITY;

-- Backfill one current inventory projection from each distributor's most recent published upload.
WITH latest AS (
  SELECT DISTINCT ON (u.distributor_id) u.distributor_id, u.id, u.uploaded_at
  FROM public.stock_uploads u
  WHERE u.status = 'published'
  ORDER BY u.distributor_id, u.uploaded_at DESC, u.id DESC
), grouped AS (
  SELECT s.distributor_id, min(s.source_product_name) AS source_product_name,
         sum(s.quantity)::numeric(16,3) AS on_hand, l.id AS source_upload_id, l.uploaded_at AS reported_at
  FROM public.distributor_stock s
  JOIN latest l ON l.id = s.upload_id AND l.distributor_id = s.distributor_id
  GROUP BY s.distributor_id, lower(regexp_replace(btrim(s.source_product_name), '[[:space:]]+', ' ', 'g')),
           l.id, l.uploaded_at
)
INSERT INTO public.distributor_inventory(distributor_id, source_product_name, on_hand, source_upload_id, reported_at, updated_at)
SELECT distributor_id, source_product_name, on_hand, source_upload_id, reported_at, reported_at
FROM grouped
ON CONFLICT (distributor_id, normalized_name) DO UPDATE
SET source_product_name = EXCLUDED.source_product_name,
    on_hand = EXCLUDED.on_hand,
    source_upload_id = EXCLUDED.source_upload_id,
    reported_at = EXCLUDED.reported_at,
    updated_at = EXCLUDED.updated_at,
    is_active = true;

-- No public API role may read or mutate raw uploaded stock rows. Reads use the allowlisted RPC below;
-- import_distributor_stock remains SECURITY DEFINER and is the only client-facing import write path.
DROP POLICY IF EXISTS stock_read_distributor_or_linked_chemist ON public.distributor_stock;
DROP POLICY IF EXISTS stock_write_distributor ON public.distributor_stock;
REVOKE ALL ON TABLE public.distributor_stock FROM PUBLIC, anon, authenticated;
-- Capture draft writes already go through save_chemist_capture / confirm_chemist_capture RPCs.
REVOKE ALL ON TABLE public.chemist_capture_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.chemist_capture_drafts TO authenticated;
DROP POLICY IF EXISTS stock_uploads_insert_owner ON public.stock_uploads;
REVOKE INSERT, UPDATE, DELETE ON TABLE public.stock_uploads FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.stock_uploads TO authenticated;

-- Also close the direct INSERT path for trade links/orders/order items (migration 20261031200732).
DROP POLICY IF EXISTS links_create_by_distributor ON public.distributor_chemist_links;
DROP POLICY IF EXISTS orders_insert_linked_chemist ON public.orders;
DROP POLICY IF EXISTS order_items_insert_chemist ON public.order_items;
REVOKE INSERT ON TABLE public.distributor_chemist_links, public.orders, public.order_items FROM PUBLIC, anon, authenticated;

REVOKE ALL ON TABLE public.distributor_inventory, public.distributor_stock_sharing,
  public.distributor_stock_reservations FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.reset_distributor_stock_sharing_on_unlink()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status <> 'active' THEN
    UPDATE public.distributor_stock_sharing SET visibility_mode = 'hidden', updated_at = now()
    WHERE link_id = NEW.id AND visibility_mode <> 'hidden';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS distributor_stock_sharing_unlink_reset ON public.distributor_chemist_links;
CREATE TRIGGER distributor_stock_sharing_unlink_reset
AFTER UPDATE OF status ON public.distributor_chemist_links
FOR EACH ROW EXECUTE FUNCTION public.reset_distributor_stock_sharing_on_unlink();
REVOKE ALL ON FUNCTION public.reset_distributor_stock_sharing_on_unlink() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.set_distributor_stock_visibility(p_link uuid, p_mode text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE d uuid; st text; k text;
BEGIN
  SELECT l.distributor_id, l.status INTO d, st
  FROM public.distributor_chemist_links l WHERE l.id = p_link FOR UPDATE;
  IF d IS NULL OR NOT public.is_business_admin(d) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  SELECT b.kind INTO k FROM public.businesses b WHERE b.id = d;
  IF k IS DISTINCT FROM 'distributor' THEN RAISE EXCEPTION 'not_distributor'; END IF;
  IF st <> 'active' THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF p_mode NOT IN ('hidden', 'availability', 'exact') THEN RAISE EXCEPTION 'bad_visibility_mode'; END IF;
  INSERT INTO public.distributor_stock_sharing(link_id, visibility_mode, updated_by, updated_at)
  VALUES (p_link, p_mode, auth.uid(), now())
  ON CONFLICT (link_id) DO UPDATE
    SET visibility_mode = EXCLUDED.visibility_mode, updated_by = EXCLUDED.updated_by, updated_at = now();
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), d, 'distributor_stock_sharing', p_link, 'set_visibility', jsonb_build_object('mode', p_mode));
  RETURN 'ok';
END $$;

CREATE OR REPLACE FUNCTION public.list_distributor_stock_sharing(p_distributor uuid)
RETURNS TABLE(link_id uuid, chemist_id uuid, chemist_name text, visibility_mode text, updated_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NOT public.is_business_admin(p_distributor)
     OR (SELECT b.kind FROM public.businesses b WHERE b.id = p_distributor) IS DISTINCT FROM 'distributor' THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;
  RETURN QUERY
  SELECT l.id, l.chemist_id, b.legal_name,
         coalesce(s.visibility_mode, 'hidden')::text, s.updated_at
  FROM public.distributor_chemist_links l
  JOIN public.businesses b ON b.id = l.chemist_id
  LEFT JOIN public.distributor_stock_sharing s ON s.link_id = l.id
  WHERE l.distributor_id = p_distributor AND l.status = 'active'
  ORDER BY b.legal_name;
END $$;

CREATE OR REPLACE FUNCTION public.list_distributor_stock_for_chemist(
  p_chemist uuid, p_distributor uuid, p_search text
)
RETURNS TABLE(
  inventory_id uuid, distributor_id uuid, distributor_name text, product_name text,
  has_stock boolean, available_qty numeric, visibility_mode text, reported_at timestamptz, updated_at timestamptz
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE k text; q text;
BEGIN
  IF NOT public.is_business_member(p_chemist) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  SELECT b.kind INTO k FROM public.businesses b WHERE b.id = p_chemist;
  IF k IS DISTINCT FROM 'chemist' THEN RAISE EXCEPTION 'not_chemist'; END IF;
  IF p_distributor IS NOT NULL AND NOT public.is_active_trade_link(p_distributor, p_chemist) THEN
    RAISE EXCEPTION 'not_linked';
  END IF;
  q := btrim(coalesce(p_search, ''));
  IF length(q) < 2 OR length(q) > 100 THEN RETURN; END IF;
  q := replace(replace(q, '%', E'\\%'), '_', E'\\_');
  RETURN QUERY
  SELECT i.id, i.distributor_id, d.legal_name, i.source_product_name,
         greatest(i.on_hand - coalesce(r.reserved_qty, 0), 0) > 0,
         CASE WHEN s.visibility_mode = 'exact'
              THEN greatest(i.on_hand - coalesce(r.reserved_qty, 0), 0)::numeric
              ELSE NULL::numeric END,
         s.visibility_mode, i.reported_at, greatest(i.updated_at, coalesce(r.last_reservation_update, i.updated_at))
  FROM public.distributor_inventory i
  JOIN public.businesses d ON d.id = i.distributor_id AND d.kind = 'distributor'
  JOIN public.distributor_chemist_links l ON l.distributor_id = i.distributor_id
       AND l.chemist_id = p_chemist AND l.status = 'active'
  JOIN public.distributor_stock_sharing s ON s.link_id = l.id
       AND s.visibility_mode IN ('availability', 'exact')
  JOIN public.stock_uploads u ON u.id = i.source_upload_id AND u.distributor_id = i.distributor_id
       AND u.status = 'published'
  LEFT JOIN LATERAL (
    SELECT sum(x.reserved_qty)::numeric AS reserved_qty, max(x.updated_at) AS last_reservation_update
    FROM public.distributor_stock_reservations x
    WHERE x.inventory_id = i.id AND x.status = 'reserved'
  ) r ON true
  WHERE i.is_active
    AND (p_distributor IS NULL OR i.distributor_id = p_distributor)
    AND i.source_product_name ILIKE '%' || q || '%' ESCAPE E'\\'
  ORDER BY d.legal_name, i.source_product_name
  LIMIT 50;
END $$;

-- Rebuild the canonical current snapshot transactionally during each authenticated distributor import.
CREATE OR REPLACE FUNCTION public.import_distributor_stock(p_distributor uuid, p_file_name text, p_sha text, p_rows jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE uid uuid; r jsonb; n int; nm text; q numeric; m numeric; rt numeric; g numeric; ex date; k int := 0;
BEGIN
  IF NOT public.is_business_admin(p_distributor) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF (SELECT b.kind FROM public.businesses b WHERE b.id = p_distributor) IS DISTINCT FROM 'distributor' THEN RAISE EXCEPTION 'not_distributor'; END IF;
  IF length(coalesce(p_file_name, '')) < 1 OR length(p_file_name) > 200
     OR coalesce(p_sha, '') !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'bad_file'; END IF;
  IF EXISTS (SELECT 1 FROM public.stock_uploads WHERE distributor_id = p_distributor AND file_sha256 = p_sha) THEN
    RAISE EXCEPTION 'duplicate_file';
  END IF;
  IF jsonb_typeof(p_rows) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'bad_rows'; END IF;
  n := jsonb_array_length(p_rows);
  IF n < 1 OR n > 20000 THEN RAISE EXCEPTION 'bad_rows'; END IF;
  INSERT INTO public.stock_uploads(distributor_id, file_name, file_sha256, status, uploaded_by)
  VALUES (p_distributor, p_file_name, p_sha, 'staged', auth.uid()) RETURNING id INTO uid;
  UPDATE public.distributor_inventory SET is_active = false, updated_at = now()
    WHERE distributor_id = p_distributor;
  FOR r IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
    k := k + 1;
    nm := btrim(coalesce(r->>'name', ''));
    IF nm = '' OR length(nm) > 200 THEN RAISE EXCEPTION 'bad_row_%', k; END IF;
    q := nullif(r->>'qty', '')::numeric;
    m := nullif(r->>'mrp', '')::numeric;
    rt := nullif(r->>'rate', '')::numeric;
    g := nullif(r->>'gst', '')::numeric;
    ex := nullif(r->>'expiry', '')::date;
    IF q IS NULL OR q < 0 OR q > 10000000
       OR (m IS NOT NULL AND (m < 0 OR m > 1000000))
       OR (rt IS NOT NULL AND (rt < 0 OR rt > 1000000))
       OR (g IS NOT NULL AND (g < 0 OR g > 28)) THEN RAISE EXCEPTION 'bad_row_%', k; END IF;
    IF length(coalesce(r->>'batch', '')) > 60 THEN RAISE EXCEPTION 'bad_row_%', k; END IF;
    INSERT INTO public.distributor_stock(distributor_id, upload_id, source_product_name, batch, expiry_date,
      quantity, mrp, distributor_rate, gst_percent, match_status)
    VALUES (p_distributor, uid, nm, nullif(btrim(coalesce(r->>'batch', '')), ''), ex, q, m, rt, g, 'unmatched');
    INSERT INTO public.distributor_inventory AS current_stock(
      distributor_id, source_product_name, on_hand, is_active, source_upload_id, reported_at, updated_at
    ) VALUES (p_distributor, nm, q, true, uid, now(), now())
    ON CONFLICT (distributor_id, normalized_name) DO UPDATE SET
      source_product_name = EXCLUDED.source_product_name,
      on_hand = CASE WHEN current_stock.source_upload_id = EXCLUDED.source_upload_id
                     THEN current_stock.on_hand + EXCLUDED.on_hand ELSE EXCLUDED.on_hand END,
      is_active = true,
      source_upload_id = EXCLUDED.source_upload_id,
      reported_at = EXCLUDED.reported_at,
      updated_at = now();
  END LOOP;
  IF EXISTS (
    SELECT 1
    FROM public.distributor_inventory i
    LEFT JOIN (SELECT inventory_id, sum(reserved_qty)::numeric AS reserved_qty
               FROM public.distributor_stock_reservations WHERE status = 'reserved' GROUP BY inventory_id) r
      ON r.inventory_id = i.id
    WHERE i.distributor_id = p_distributor AND coalesce(r.reserved_qty, 0) > 0
      AND (NOT i.is_active OR i.on_hand < r.reserved_qty)
  ) THEN RAISE EXCEPTION 'import_conflicts_with_reservations'; END IF;
  UPDATE public.stock_uploads SET status = 'published' WHERE id = uid;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_distributor, 'stock_upload', uid, 'import', jsonb_build_object('rows', n, 'file', p_file_name));
  RETURN uid;
END $$;

CREATE OR REPLACE FUNCTION public.submit_order(p_chemist uuid, p_distributor uuid, p_request uuid, p_note text, p_items jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE oid uuid; existing_distributor uuid; it jsonb; nm text; q numeric; n int; iv uuid; mode text;
        inv record; reserved numeric;
BEGIN
  IF NOT public.is_business_member(p_chemist) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT public.is_active_trade_link(p_distributor, p_chemist) THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF p_request IS NULL THEN RAISE EXCEPTION 'bad_request'; END IF;
  SELECT o.id, o.distributor_id INTO oid, existing_distributor
  FROM public.orders o WHERE o.chemist_id = p_chemist AND o.client_request_id = p_request;
  IF oid IS NOT NULL THEN
    IF existing_distributor <> p_distributor THEN RAISE EXCEPTION 'request_id_reused'; END IF;
    RETURN oid;
  END IF;
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'bad_items'; END IF;
  n := jsonb_array_length(p_items);
  IF n < 1 OR n > 100 THEN RAISE EXCEPTION 'bad_items'; END IF;
  IF length(coalesce(p_note, '')) > 500 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(p_items) AS j(value)
    WHERE nullif(j.value->>'inventory_id', '') IS NOT NULL
    GROUP BY j.value->>'inventory_id' HAVING count(*) > 1
  ) THEN RAISE EXCEPTION 'duplicate_stock_line'; END IF;
  INSERT INTO public.orders(chemist_id, distributor_id, status, client_request_id, note)
  VALUES (p_chemist, p_distributor, 'submitted', p_request, nullif(btrim(coalesce(p_note, '')), '')) RETURNING id INTO oid;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    nm := btrim(coalesce(it->>'product_name', ''));
    q := (it->>'qty')::numeric;
    iv := nullif(it->>'inventory_id', '')::uuid;
    IF q IS NULL OR q <= 0 OR q > 100000 THEN RAISE EXCEPTION 'bad_qty'; END IF;
    IF nm = '' OR length(nm) > 200 THEN RAISE EXCEPTION 'bad_name'; END IF;
    SELECT coalesce(s.visibility_mode, 'hidden') INTO mode
    FROM public.distributor_chemist_links l
    LEFT JOIN public.distributor_stock_sharing s ON s.link_id = l.id
    WHERE l.distributor_id = p_distributor AND l.chemist_id = p_chemist AND l.status = 'active';
    -- Shortage-list items may be free text. When a distributor opted in and the normalized
    -- name exactly matches a published item, bind it to that item so confirmations reserve stock.
    IF iv IS NULL AND mode IS NOT NULL AND mode <> 'hidden' THEN
      SELECT i.* INTO inv FROM public.distributor_inventory i
      JOIN public.stock_uploads u ON u.id = i.source_upload_id AND u.distributor_id = i.distributor_id AND u.status = 'published'
      WHERE i.distributor_id = p_distributor AND i.is_active
        AND i.normalized_name = lower(regexp_replace(nm, '[[:space:]]+', ' ', 'g'));
      IF FOUND THEN iv := inv.id; nm := inv.source_product_name; END IF;
    END IF;
    IF iv IS NOT NULL THEN
      IF mode IS NULL OR mode = 'hidden' THEN RAISE EXCEPTION 'stock_not_shared'; END IF;
      SELECT i.* INTO inv FROM public.distributor_inventory i
      JOIN public.stock_uploads u ON u.id = i.source_upload_id AND u.distributor_id = i.distributor_id AND u.status = 'published'
      WHERE i.id = iv AND i.distributor_id = p_distributor AND i.is_active FOR SHARE OF i;
      IF NOT FOUND THEN RAISE EXCEPTION 'stock_changed'; END IF;
      nm := inv.source_product_name;
    END IF;
    INSERT INTO public.order_items(order_id, product_name, requested_qty, inventory_id)
    VALUES (oid, nm, q, iv);
  END LOOP;
  IF EXISTS (SELECT inventory_id FROM public.order_items WHERE order_id = oid AND inventory_id IS NOT NULL
             GROUP BY inventory_id HAVING count(*) > 1) THEN RAISE EXCEPTION 'duplicate_stock_line'; END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_chemist, 'order', oid, 'submit', jsonb_build_object('distributor', p_distributor, 'items', n,
    'catalogue_lines', (SELECT count(*) FROM public.order_items i WHERE i.order_id = oid AND i.inventory_id IS NOT NULL)));
  RETURN oid;
END $$;

CREATE OR REPLACE FUNCTION public.respond_order(p_order uuid, p_reject boolean, p_items jsonb)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE d uuid; st text; it record; q numeric; req numeric; tot int; full_n int; zero_n int; newst text;
        inv record; reserved numeric; reserved_lines int := 0; payload_count int;
BEGIN
  SELECT o.distributor_id, o.status INTO d, st FROM public.orders o WHERE o.id = p_order FOR UPDATE;
  IF d IS NULL OR NOT public.is_business_member(d) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF st <> 'submitted' THEN RAISE EXCEPTION 'already_answered'; END IF;
  IF p_reject THEN
    UPDATE public.order_items SET confirmed_qty = 0 WHERE order_id = p_order;
    UPDATE public.distributor_stock_reservations SET status = 'released', released_qty = reserved_qty, updated_at = now()
      WHERE order_id = p_order AND status = 'reserved';
    newst := 'rejected';
  ELSE
    IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'bad_items'; END IF;
    payload_count := jsonb_array_length(p_items);
    IF payload_count <> (SELECT count(*) FROM public.order_items WHERE order_id = p_order)
       OR payload_count <> (SELECT count(DISTINCT j.value->>'id') FROM jsonb_array_elements(p_items) AS j(value)) THEN
      RAISE EXCEPTION 'bad_items';
    END IF;
    -- Lock every selected inventory row in stable order so simultaneous confirmations cannot oversell it.
    PERFORM i.id FROM public.distributor_inventory i
      WHERE i.id IN (SELECT oi.inventory_id FROM public.order_items oi WHERE oi.order_id = p_order AND oi.inventory_id IS NOT NULL)
      ORDER BY i.id FOR UPDATE;
    FOR it IN SELECT oi.id, oi.requested_qty, oi.inventory_id
              FROM public.order_items oi WHERE oi.order_id = p_order ORDER BY oi.id FOR UPDATE LOOP
      SELECT (j.value->>'confirmed_qty')::numeric INTO q
      FROM jsonb_array_elements(p_items) AS j(value) WHERE j.value->>'id' = it.id::text;
      req := it.requested_qty;
      IF q IS NULL OR q < 0 OR q > req THEN RAISE EXCEPTION 'bad_qty'; END IF;
      UPDATE public.order_items SET confirmed_qty = q WHERE id = it.id AND order_id = p_order;
      IF it.inventory_id IS NOT NULL AND q > 0 THEN
        SELECT i.* INTO inv FROM public.distributor_inventory i
        WHERE i.id = it.inventory_id AND i.distributor_id = d AND i.is_active FOR UPDATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'stock_changed'; END IF;
        SELECT coalesce(sum(r.reserved_qty), 0) INTO reserved
        FROM public.distributor_stock_reservations r WHERE r.inventory_id = it.inventory_id AND r.status = 'reserved';
        IF q > inv.on_hand - reserved THEN RAISE EXCEPTION 'insufficient_stock'; END IF;
        INSERT INTO public.distributor_stock_reservations(order_id, order_item_id, inventory_id, reserved_qty, status, created_by)
        VALUES (p_order, it.id, it.inventory_id, q, 'reserved', auth.uid());
        reserved_lines := reserved_lines + 1;
      END IF;
    END LOOP;
    IF EXISTS(SELECT 1 FROM public.order_items WHERE order_id = p_order AND confirmed_qty IS NULL) THEN
      RAISE EXCEPTION 'missing_items';
    END IF;
    SELECT count(*), count(*) FILTER (WHERE confirmed_qty = requested_qty), count(*) FILTER (WHERE confirmed_qty = 0)
      INTO tot, full_n, zero_n FROM public.order_items WHERE order_id = p_order;
    newst := CASE WHEN full_n = tot THEN 'accepted' WHEN zero_n = tot THEN 'rejected' ELSE 'part_fulfilled' END;
  END IF;
  UPDATE public.orders SET status = newst, updated_at = now() WHERE id = p_order;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), d, 'order', p_order, 'respond', jsonb_build_object('status', newst, 'reserved_lines', reserved_lines));
  RETURN newst;
END $$;

CREATE OR REPLACE FUNCTION public.cancel_order(p_order uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE o record; actor_business uuid;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR NOT (public.is_business_member(o.chemist_id) OR public.is_business_member(o.distributor_id)) THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;
  IF o.status NOT IN ('submitted', 'accepted', 'part_fulfilled')
     OR EXISTS (SELECT 1 FROM public.bills b WHERE b.order_id = p_order) THEN
    RAISE EXCEPTION 'order_not_cancelable';
  END IF;
  UPDATE public.distributor_stock_reservations
    SET status = 'released', released_qty = reserved_qty, updated_at = now()
    WHERE order_id = p_order AND status = 'reserved';
  UPDATE public.orders SET status = 'cancelled', updated_at = now() WHERE id = p_order;
  actor_business := CASE WHEN public.is_business_member(o.distributor_id) THEN o.distributor_id ELSE o.chemist_id END;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), actor_business, 'order', p_order, 'cancel', jsonb_build_object('previous_status', o.status));
  RETURN 'cancelled';
END $$;

-- Consume supplier inventory only when the chemist records receipt of a billed, reserved order.
CREATE OR REPLACE FUNCTION public.receive_order(p_order uuid, p_lines jsonb, p_note text)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE o record; b record; it record; ln jsonb; q numeric; eid uuid; dname text; n int := 0;
        rqty numeric; inventory_lines int := 0; inv record;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR NOT public.is_business_member(o.chemist_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF o.status <> 'billed' THEN RAISE EXCEPTION 'order_not_billed'; END IF;
  IF EXISTS (SELECT 1 FROM public.order_receipts WHERE order_id = p_order) THEN RAISE EXCEPTION 'already_received'; END IF;
  IF length(coalesce(p_note, '')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  -- Lock reserved inventory rows in a stable order before consuming any quantities.
  FOR inv IN
    SELECT i.id FROM public.distributor_inventory i
    WHERE i.id IN (SELECT r.inventory_id FROM public.distributor_stock_reservations r
                   WHERE r.order_id = p_order AND r.status = 'reserved')
    ORDER BY i.id FOR UPDATE
  LOOP
    NULL;
  END LOOP;
  SELECT bill_number INTO b FROM public.bills WHERE order_id = p_order;
  SELECT legal_name INTO dname FROM public.businesses WHERE id = o.distributor_id;
  INSERT INTO public.order_receipts(order_id, chemist_id, distributor_id, received_by, note)
  VALUES (o.id, o.chemist_id, o.distributor_id, auth.uid(), nullif(btrim(coalesce(p_note, '')), ''));
  FOR it IN SELECT * FROM public.order_items WHERE order_id = p_order AND confirmed_qty > 0 ORDER BY id LOOP
    ln := NULL;
    SELECT j.value INTO ln FROM jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) AS j(value)
      WHERE j.value->>'item_id' = it.id::text;
    IF ln IS NULL THEN RAISE EXCEPTION 'missing_items'; END IF;
    q := (ln->>'qty')::numeric;
    IF q IS NULL OR q < 0 OR q > it.confirmed_qty THEN RAISE EXCEPTION 'bad_qty'; END IF;
    eid := nullif(ln->>'entry_id', '')::uuid;
    IF eid IS NOT NULL THEN
      IF NOT EXISTS (SELECT 1 FROM public.shop_stock_entries WHERE id = eid AND business_id = o.chemist_id) THEN RAISE EXCEPTION 'bad_entry'; END IF;
    ELSE
      INSERT INTO public.shop_stock_entries(business_id, product_name, batch, expiry_date, quantity, review_status)
      VALUES (o.chemist_id, it.product_name, it.batch, it.expiry_date, 0, 'needs_review') RETURNING id INTO eid;
    END IF;
    IF it.inventory_id IS NOT NULL THEN
      SELECT r.reserved_qty INTO rqty FROM public.distributor_stock_reservations r
        WHERE r.order_item_id = it.id AND r.inventory_id = it.inventory_id AND r.status = 'reserved' FOR UPDATE;
      IF rqty IS NULL THEN RAISE EXCEPTION 'stock_not_reserved'; END IF;
      IF q > rqty THEN RAISE EXCEPTION 'bad_qty'; END IF;
      UPDATE public.distributor_inventory SET on_hand = on_hand - q, updated_at = now()
        WHERE id = it.inventory_id AND on_hand >= q;
      IF NOT FOUND THEN RAISE EXCEPTION 'stock_changed'; END IF;
      UPDATE public.distributor_stock_reservations SET status = CASE WHEN q > 0 THEN 'consumed' ELSE 'released' END,
        consumed_qty = q, released_qty = reserved_qty - q, updated_at = now()
        WHERE order_item_id = it.id AND status = 'reserved';
      inventory_lines := inventory_lines + 1;
    END IF;
    IF q > 0 THEN
      PERFORM public.record_stock_movement(eid, 'purchase', q, it.confirmed_rate, b.bill_number, left(dname, 120), current_date);
    END IF;
    INSERT INTO public.order_receipt_lines(order_id, order_item_id, entry_id, received_qty)
      VALUES (o.id, it.id, eid, q);
    n := n + 1;
  END LOOP;
  IF (SELECT count(*) FROM jsonb_array_elements(coalesce(p_lines, '[]'::jsonb))) <> n THEN RAISE EXCEPTION 'bad_item'; END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), o.chemist_id, 'order', o.id, 'receive', jsonb_build_object('lines', n));
  IF inventory_lines > 0 THEN
    INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
    VALUES (auth.uid(), o.distributor_id, 'distributor_inventory', o.id, 'consume_receipt', jsonb_build_object('lines', inventory_lines));
  END IF;
  RETURN n;
END $$;

REVOKE ALL ON FUNCTION public.set_distributor_stock_visibility(uuid, text),
  public.list_distributor_stock_sharing(uuid), public.list_distributor_stock_for_chemist(uuid, uuid, text),
  public.import_distributor_stock(uuid, text, text, jsonb), public.submit_order(uuid, uuid, uuid, text, jsonb),
  public.respond_order(uuid, boolean, jsonb), public.cancel_order(uuid), public.receive_order(uuid, jsonb, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_distributor_stock_visibility(uuid, text),
  public.list_distributor_stock_sharing(uuid), public.list_distributor_stock_for_chemist(uuid, uuid, text),
  public.import_distributor_stock(uuid, text, text, jsonb), public.submit_order(uuid, uuid, uuid, text, jsonb),
  public.respond_order(uuid, boolean, jsonb), public.cancel_order(uuid), public.receive_order(uuid, jsonb, text)
  TO authenticated;
