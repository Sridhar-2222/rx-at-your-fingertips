-- Order fulfilment (issue #11 core): distributor prices the confirmed lines, the bill is computed from
-- confirmed qty x rate (+ GST), and the chemist receives the goods into shop stock.
-- New objects only. Existing functions are called, not replaced, so their checks and audit rows still apply:
--   record_bill (bill row, order -> billed) and record_stock_movement (stock + append-only movement row).

-- 1. Distributor sets rate / GST / batch / expiry on confirmed lines before billing.
CREATE OR REPLACE FUNCTION public.set_order_item_rates(p_order uuid, p_items jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o record; it jsonb; r numeric; g numeric; n int := 0;
BEGIN
  SELECT id, distributor_id, status INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR NOT public.is_business_member(o.distributor_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF o.status NOT IN ('accepted','part_fulfilled') THEN RAISE EXCEPTION 'order_not_ready'; END IF;
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items) > 100 THEN RAISE EXCEPTION 'bad_items'; END IF;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    r := (it->>'rate')::numeric; g := coalesce((it->>'gst_percent')::numeric, 0);
    IF r IS NULL OR r < 0 OR r > 1000000 OR r <> round(r, 2) THEN RAISE EXCEPTION 'bad_rate'; END IF;
    IF g NOT IN (0, 5, 12, 18, 28) THEN RAISE EXCEPTION 'bad_gst'; END IF;
    IF length(coalesce(it->>'batch','')) > 60 THEN RAISE EXCEPTION 'text_too_long'; END IF;
    UPDATE public.order_items SET confirmed_rate = r, gst_percent = g,
      batch = nullif(btrim(coalesce(it->>'batch','')), ''), expiry_date = nullif(it->>'expiry_date','')::date
    WHERE id = (it->>'id')::uuid AND order_id = p_order AND confirmed_qty > 0;
    IF NOT FOUND THEN RAISE EXCEPTION 'bad_item'; END IF;
    n := n + 1;
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), o.distributor_id, 'order', o.id, 'set_rates', jsonb_build_object('lines', n));
END $$;

-- 2. Totals from confirmed qty x rate; readable by both parties of the order.
CREATE OR REPLACE FUNCTION public.order_bill_totals(p_order uuid)
RETURNS TABLE(subtotal numeric, tax numeric, grand_total numeric, unpriced_lines int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE o record;
BEGIN
  SELECT id, distributor_id, chemist_id INTO o FROM public.orders WHERE id = p_order;
  IF o.id IS NULL OR NOT (public.is_business_member(o.distributor_id) OR public.is_business_member(o.chemist_id)) THEN
    RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
  SELECT round(coalesce(sum(i.confirmed_qty * i.confirmed_rate), 0), 2),
         round(coalesce(sum(round(i.confirmed_qty * i.confirmed_rate * coalesce(i.gst_percent, 0) / 100, 2)), 0), 2),
         round(coalesce(sum(i.confirmed_qty * i.confirmed_rate), 0), 2)
           + round(coalesce(sum(round(i.confirmed_qty * i.confirmed_rate * coalesce(i.gst_percent, 0) / 100, 2)), 0), 2),
         (count(*) FILTER (WHERE i.confirmed_qty > 0 AND i.confirmed_rate IS NULL))::int
  FROM public.order_items i WHERE i.order_id = p_order;
END $$;

-- 3. Bill from the computed totals (no typed amounts). Delegates to record_bill for every other check.
CREATE OR REPLACE FUNCTION public.record_bill_from_order(p_order uuid, p_bill_number text, p_file_path text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t record;
BEGIN
  SELECT * INTO t FROM public.order_bill_totals(p_order);
  IF t.unpriced_lines > 0 THEN RAISE EXCEPTION 'lines_not_priced'; END IF;
  RETURN public.record_bill(p_order, p_bill_number, t.subtotal, t.tax, p_file_path);
END $$;

-- 4. Goods received by the chemist. One receipt per order; lines say how much of each item arrived.
CREATE TABLE public.order_receipts (
  order_id uuid PRIMARY KEY REFERENCES public.orders(id),
  chemist_id uuid NOT NULL REFERENCES public.businesses(id),
  distributor_id uuid NOT NULL REFERENCES public.businesses(id),
  received_by uuid NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  note text CHECK (length(note) <= 300)
);
CREATE TABLE public.order_receipt_lines (
  order_id uuid NOT NULL REFERENCES public.order_receipts(order_id),
  order_item_id uuid NOT NULL REFERENCES public.order_items(id),
  entry_id uuid NOT NULL REFERENCES public.shop_stock_entries(id),
  received_qty numeric(12,3) NOT NULL CHECK (received_qty >= 0),
  PRIMARY KEY (order_id, order_item_id)
);
ALTER TABLE public.order_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_receipt_lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY order_receipts_read ON public.order_receipts FOR SELECT TO authenticated
  USING (public.is_business_member(chemist_id) OR public.is_business_member(distributor_id));
CREATE POLICY order_receipt_lines_read ON public.order_receipt_lines FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.order_receipts r WHERE r.order_id = order_receipt_lines.order_id
    AND (public.is_business_member(r.chemist_id) OR public.is_business_member(r.distributor_id))));
REVOKE ALL ON public.order_receipts, public.order_receipt_lines FROM anon, authenticated;
GRANT SELECT ON public.order_receipts, public.order_receipt_lines TO authenticated;

-- p_lines: [{item_id, qty, entry_id?}] - one per confirmed item. entry_id adds to an existing stock row of this
-- shop; without it a new row (needs_review) is created from the item's name/batch/expiry.
CREATE OR REPLACE FUNCTION public.receive_order(p_order uuid, p_lines jsonb, p_note text)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o record; b record; it record; ln jsonb; q numeric; eid uuid; dname text; n int := 0;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order FOR UPDATE;
  IF o.id IS NULL OR NOT public.is_business_member(o.chemist_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF o.status <> 'billed' THEN RAISE EXCEPTION 'order_not_billed'; END IF;
  IF EXISTS (SELECT 1 FROM public.order_receipts WHERE order_id = p_order) THEN RAISE EXCEPTION 'already_received'; END IF;
  IF length(coalesce(p_note,'')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  SELECT bill_number INTO b FROM public.bills WHERE order_id = p_order;
  SELECT legal_name INTO dname FROM public.businesses WHERE id = o.distributor_id;
  INSERT INTO public.order_receipts(order_id, chemist_id, distributor_id, received_by, note)
  VALUES (o.id, o.chemist_id, o.distributor_id, auth.uid(), nullif(btrim(coalesce(p_note,'')), ''));
  FOR it IN SELECT * FROM public.order_items WHERE order_id = p_order AND confirmed_qty > 0 ORDER BY id LOOP
    ln := NULL;
    SELECT l INTO ln FROM jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) l WHERE l->>'item_id' = it.id::text;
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
    IF q > 0 THEN
      PERFORM public.record_stock_movement(eid, 'purchase', q, it.confirmed_rate, b.bill_number, left(dname, 120), current_date);
    END IF;
    INSERT INTO public.order_receipt_lines(order_id, order_item_id, entry_id, received_qty) VALUES (o.id, it.id, eid, q);
    n := n + 1;
  END LOOP;
  IF (SELECT count(*) FROM jsonb_array_elements(coalesce(p_lines, '[]'::jsonb))) <> n THEN RAISE EXCEPTION 'bad_item'; END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), o.chemist_id, 'order', o.id, 'receive', jsonb_build_object('lines', n));
  RETURN n;
END $$;

-- 5. Ledger summary for one chemist-distributor pair: billed - paid = outstanding.
CREATE OR REPLACE FUNCTION public.party_ledger_summary(p_distributor uuid, p_chemist uuid)
RETURNS TABLE(billed numeric, paid numeric, outstanding numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.is_business_member(p_distributor) OR public.is_business_member(p_chemist)) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
  SELECT b.v, p.v, b.v - p.v FROM
    (SELECT coalesce(sum(grand_total), 0) v FROM public.bills WHERE distributor_id = p_distributor AND chemist_id = p_chemist) b,
    (SELECT coalesce(sum(amount), 0) v FROM public.party_payments WHERE distributor_id = p_distributor AND chemist_id = p_chemist) p;
END $$;

REVOKE EXECUTE ON FUNCTION public.set_order_item_rates(uuid, jsonb), public.order_bill_totals(uuid),
  public.record_bill_from_order(uuid, text, text), public.receive_order(uuid, jsonb, text),
  public.party_ledger_summary(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_order_item_rates(uuid, jsonb), public.order_bill_totals(uuid),
  public.record_bill_from_order(uuid, text, text), public.receive_order(uuid, jsonb, text),
  public.party_ledger_summary(uuid, uuid) TO authenticated;
