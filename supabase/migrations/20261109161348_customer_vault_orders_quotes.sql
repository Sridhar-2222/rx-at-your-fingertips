-- Universal Business & Customer apps, step 3: Orders & Quotes (owner, 9 Nov 2026: "Build the next feature on the
-- list"; the Business app's "Orders & Quotes" tile). Works for every kind of seller, not only pharmacies.
--   * A customer who JOINED a business (active customer_links row, given with consent) sends an order: lines of
--     item + quantity and a note. The business prices it and sends a quote; or the business sends a quote to a
--     joined customer directly. The customer accepts or declines; the business marks it ready and done.
--   * Either side can cancel while it is still open (customer: before accepting; business: until done).
--   * Read only: the customer sees their own orders, members (owner/admin/staff) see their business's orders.
--     Every change goes through the checked functions below; totals are worked out here, never trusted.
--   * Text only (no files). Money in paise. Messages are sent from people's own WhatsApp by the app (wa.me).
-- Additive: one new table and new functions; nothing existing changes.

CREATE TABLE IF NOT EXISTS customer_vault.biz_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES customer_vault.businesses(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  number integer NOT NULL CHECK (number > 0),
  started_by text NOT NULL CHECK (started_by IN ('customer', 'business')),
  status text NOT NULL CHECK (status IN ('requested', 'quoted', 'accepted', 'declined', 'ready', 'done', 'cancelled')),
  lines jsonb NOT NULL CHECK (jsonb_typeof(lines) = 'array' AND jsonb_array_length(lines) BETWEEN 1 AND 50),
  note text CHECK (note IS NULL OR char_length(note) <= 1000),
  reply text CHECK (reply IS NULL OR char_length(reply) <= 1000),
  total_paise bigint CHECK (total_paise IS NULL OR total_paise BETWEEN 0 AND 100000000000),
  valid_until date,
  cancelled_by text CHECK (cancelled_by IS NULL OR cancelled_by IN ('customer', 'business')),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, number)
);
CREATE INDEX IF NOT EXISTS biz_orders_business_idx ON customer_vault.biz_orders (business_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS biz_orders_customer_idx ON customer_vault.biz_orders (customer_id, updated_at DESC);
ALTER TABLE customer_vault.biz_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON customer_vault.biz_orders FROM anon, authenticated;
GRANT SELECT ON customer_vault.biz_orders TO authenticated;
CREATE POLICY biz_orders_read ON customer_vault.biz_orders FOR SELECT TO authenticated
  USING (customer_id = (SELECT auth.uid()) OR customer_vault.is_member(business_id));

-- Lines: [{name, qty, unit?, price_paise?}] → cleaned lines; prices required when p_priced.
CREATE OR REPLACE FUNCTION customer_vault.clean_order_lines(p_lines jsonb, p_priced boolean) RETURNS jsonb
LANGUAGE plpgsql IMMUTABLE SET search_path = customer_vault AS $$
DECLARE l jsonb; res jsonb := '[]'; n text; u text; q numeric; pr bigint;
BEGIN
  IF p_lines IS NULL OR jsonb_typeof(p_lines) <> 'array' OR jsonb_array_length(p_lines) = 0 THEN RAISE EXCEPTION 'no_items'; END IF;
  IF jsonb_array_length(p_lines) > 50 THEN RAISE EXCEPTION 'too_many_items'; END IF;
  FOR l IN SELECT value FROM jsonb_array_elements(p_lines) LOOP
    IF jsonb_typeof(l) <> 'object' THEN RAISE EXCEPTION 'bad_item'; END IF;
    n := btrim(coalesce(l->>'name', ''));
    u := nullif(btrim(coalesce(l->>'unit', '')), '');
    IF char_length(n) NOT BETWEEN 1 AND 120 OR (u IS NOT NULL AND char_length(u) > 20) THEN RAISE EXCEPTION 'bad_item'; END IF;
    BEGIN q := (l->>'qty')::numeric; EXCEPTION WHEN others THEN RAISE EXCEPTION 'bad_qty'; END;
    IF q IS NULL OR q <= 0 OR q > 100000 OR q <> round(q, 3) THEN RAISE EXCEPTION 'bad_qty'; END IF;
    pr := NULL;
    IF l ? 'price_paise' AND l->>'price_paise' IS NOT NULL THEN
      BEGIN pr := (l->>'price_paise')::bigint; EXCEPTION WHEN others THEN RAISE EXCEPTION 'bad_price'; END;
      IF pr < 0 OR pr > 1000000000 THEN RAISE EXCEPTION 'bad_price'; END IF;
    END IF;
    IF p_priced AND pr IS NULL THEN RAISE EXCEPTION 'price_needed'; END IF;
    res := res || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('name', n, 'qty', q, 'unit', u, 'price_paise', CASE WHEN p_priced THEN pr END)));
  END LOOP;
  RETURN res;
END $$;
CREATE OR REPLACE FUNCTION customer_vault.order_lines_total(p_lines jsonb) RETURNS bigint
LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(sum(round((l->>'qty')::numeric * (l->>'price_paise')::bigint)), 0)::bigint FROM jsonb_array_elements(p_lines) l;
$$;

-- Next order number for a business (rows of the business are locked, so two orders never get the same number).
CREATE OR REPLACE FUNCTION customer_vault.next_order_number(p_business uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE n integer;
BEGIN
  PERFORM 1 FROM customer_vault.businesses WHERE id = p_business FOR UPDATE;
  SELECT coalesce(max(number), 0) + 1 INTO n FROM customer_vault.biz_orders WHERE business_id = p_business;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION customer_vault.is_linked_customer(p_business uuid, p_customer uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  SELECT EXISTS (SELECT 1 FROM customer_vault.customer_links WHERE business_id = p_business AND customer_id = p_customer AND status = 'active');
$$;

-- Customer: send an order to a business I joined. At most 20 open orders per customer per business.
CREATE OR REPLACE FUNCTION customer_vault.place_order(p_business uuid, p_lines jsonb, p_note text DEFAULT NULL) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE o uuid; ls jsonb;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF NOT customer_vault.is_linked_customer(p_business, auth.uid()) THEN RAISE EXCEPTION 'not_joined'; END IF;
  IF char_length(coalesce(p_note, '')) > 1000 THEN RAISE EXCEPTION 'note_too_long'; END IF;
  ls := customer_vault.clean_order_lines(p_lines, false);
  IF (SELECT count(*) FROM customer_vault.biz_orders WHERE business_id = p_business AND customer_id = auth.uid()
      AND status IN ('requested', 'quoted', 'accepted', 'ready')) >= 20 THEN RAISE EXCEPTION 'too_many_open'; END IF;
  INSERT INTO customer_vault.biz_orders(business_id, customer_id, number, started_by, status, lines, note, created_by)
  VALUES (p_business, auth.uid(), customer_vault.next_order_number(p_business), 'customer', 'requested', ls, nullif(btrim(coalesce(p_note, '')), ''), auth.uid())
  RETURNING id INTO o;
  RETURN o;
END $$;

-- Business member: price an order (requested, or re-quote a quoted one) → quoted.
CREATE OR REPLACE FUNCTION customer_vault.quote_order(p_order uuid, p_lines jsonb, p_reply text DEFAULT NULL, p_valid_until date DEFAULT NULL)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE r customer_vault.biz_orders; ls jsonb; tot bigint;
BEGIN
  SELECT * INTO r FROM customer_vault.biz_orders WHERE id = p_order FOR UPDATE;
  IF r.id IS NULL OR NOT customer_vault.is_member(r.business_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF r.status NOT IN ('requested', 'quoted') THEN RAISE EXCEPTION 'wrong_status'; END IF;
  IF char_length(coalesce(p_reply, '')) > 1000 THEN RAISE EXCEPTION 'note_too_long'; END IF;
  IF p_valid_until IS NOT NULL AND p_valid_until < current_date THEN RAISE EXCEPTION 'bad_date'; END IF;
  ls := customer_vault.clean_order_lines(p_lines, true);
  tot := customer_vault.order_lines_total(ls);
  UPDATE customer_vault.biz_orders SET lines = ls, total_paise = tot, reply = nullif(btrim(coalesce(p_reply, '')), ''),
    valid_until = p_valid_until, status = 'quoted', updated_at = now() WHERE id = p_order;
  RETURN tot;
END $$;

-- Business member: send a priced quote straight to a joined customer.
CREATE OR REPLACE FUNCTION customer_vault.create_quote(p_business uuid, p_customer uuid, p_lines jsonb, p_reply text DEFAULT NULL, p_valid_until date DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE o uuid; ls jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT customer_vault.is_linked_customer(p_business, p_customer) THEN RAISE EXCEPTION 'not_joined'; END IF;
  IF char_length(coalesce(p_reply, '')) > 1000 THEN RAISE EXCEPTION 'note_too_long'; END IF;
  IF p_valid_until IS NOT NULL AND p_valid_until < current_date THEN RAISE EXCEPTION 'bad_date'; END IF;
  ls := customer_vault.clean_order_lines(p_lines, true);
  INSERT INTO customer_vault.biz_orders(business_id, customer_id, number, started_by, status, lines, reply, total_paise, valid_until, created_by)
  VALUES (p_business, p_customer, customer_vault.next_order_number(p_business), 'business', 'quoted', ls, nullif(btrim(coalesce(p_reply, '')), ''),
    customer_vault.order_lines_total(ls), p_valid_until, auth.uid())
  RETURNING id INTO o;
  RETURN o;
END $$;

-- Customer: accept or decline a quote (an expired quote cannot be accepted).
CREATE OR REPLACE FUNCTION customer_vault.answer_quote(p_order uuid, p_accept boolean) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE r customer_vault.biz_orders; s text;
BEGIN
  SELECT * INTO r FROM customer_vault.biz_orders WHERE id = p_order FOR UPDATE;
  IF r.id IS NULL OR r.customer_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF r.status <> 'quoted' THEN RAISE EXCEPTION 'wrong_status'; END IF;
  IF p_accept AND r.valid_until IS NOT NULL AND r.valid_until < current_date THEN RAISE EXCEPTION 'quote_expired'; END IF;
  s := CASE WHEN p_accept THEN 'accepted' ELSE 'declined' END;
  UPDATE customer_vault.biz_orders SET status = s, updated_at = now() WHERE id = p_order;
  RETURN s;
END $$;

-- Business member: accepted → ready → done (accepted → done allowed); cancel anything not finished.
-- Customer: cancel while requested or quoted.
CREATE OR REPLACE FUNCTION customer_vault.set_order_status(p_order uuid, p_status text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE r customer_vault.biz_orders; member boolean; mine boolean;
BEGIN
  SELECT * INTO r FROM customer_vault.biz_orders WHERE id = p_order FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'not_allowed'; END IF;
  member := customer_vault.is_member(r.business_id);
  mine := r.customer_id = auth.uid();
  IF NOT member AND NOT mine THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_status = 'cancelled' THEN
    IF member AND r.status IN ('requested', 'quoted', 'accepted', 'ready') THEN
      UPDATE customer_vault.biz_orders SET status = 'cancelled', cancelled_by = 'business', updated_at = now() WHERE id = p_order;
    ELSIF mine AND r.status IN ('requested', 'quoted') THEN
      UPDATE customer_vault.biz_orders SET status = 'cancelled', cancelled_by = 'customer', updated_at = now() WHERE id = p_order;
    ELSE RAISE EXCEPTION 'wrong_status'; END IF;
    RETURN 'cancelled';
  END IF;
  IF NOT member THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF (p_status = 'ready' AND r.status = 'accepted') OR (p_status = 'done' AND r.status IN ('accepted', 'ready')) THEN
    UPDATE customer_vault.biz_orders SET status = p_status, updated_at = now() WHERE id = p_order;
    RETURN p_status;
  END IF;
  RAISE EXCEPTION 'wrong_status';
END $$;

REVOKE ALL ON FUNCTION customer_vault.clean_order_lines(jsonb, boolean), customer_vault.order_lines_total(jsonb),
  customer_vault.next_order_number(uuid), customer_vault.is_linked_customer(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION customer_vault.place_order(uuid, jsonb, text), customer_vault.quote_order(uuid, jsonb, text, date),
  customer_vault.create_quote(uuid, uuid, jsonb, text, date), customer_vault.answer_quote(uuid, boolean),
  customer_vault.set_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION customer_vault.place_order(uuid, jsonb, text), customer_vault.quote_order(uuid, jsonb, text, date),
  customer_vault.create_quote(uuid, uuid, jsonb, text, date), customer_vault.answer_quote(uuid, boolean),
  customer_vault.set_order_status(uuid, text) TO authenticated;
