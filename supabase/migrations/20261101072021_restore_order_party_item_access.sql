-- Owner-approved compensation for the already-applied pre-bill privacy migration.
-- Applied to the existing Supabase project as migration version 20261101072021.
-- Restores pre-existing order-party read behavior without expanding stock discovery or changing rows.

-- Keep direct reads authenticated-only and governed by the existing order_items_read_parties RLS policy.
REVOKE ALL ON TABLE public.order_items FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.order_items TO authenticated;

-- The party-scoped read remains bounded and membership-checked, but no longer masks
-- distributor-entered line fields from the chemist before billing.
CREATE OR REPLACE FUNCTION public.list_order_items_for_party(p_business uuid, p_order_ids uuid[])
RETURNS TABLE(
  id uuid, order_id uuid, product_name text, requested_qty numeric, confirmed_qty numeric,
  inventory_id uuid, confirmed_rate numeric, gst_percent numeric, batch text, expiry_date date
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF auth.uid() IS NULL OR p_business IS NULL OR NOT public.is_business_member(p_business) THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;
  IF p_order_ids IS NULL OR cardinality(p_order_ids) = 0 THEN RETURN; END IF;
  IF cardinality(p_order_ids) > 200 THEN RAISE EXCEPTION 'bad_order_ids'; END IF;

  RETURN QUERY
  SELECT i.id, i.order_id, i.product_name, i.requested_qty, i.confirmed_qty, i.inventory_id,
         i.confirmed_rate, i.gst_percent, i.batch, i.expiry_date
  FROM public.order_items i
  JOIN public.orders o ON o.id = i.order_id
  WHERE i.order_id = ANY (p_order_ids)
    AND p_business IN (o.chemist_id, o.distributor_id)
  ORDER BY i.order_id, i.id;
END $$;

REVOKE ALL ON FUNCTION public.list_order_items_for_party(uuid, uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_order_items_for_party(uuid, uuid[]) TO authenticated;

-- Restore the original party-readable totals contract and preserve its existing arithmetic.
CREATE OR REPLACE FUNCTION public.order_bill_totals(p_order uuid)
RETURNS TABLE(subtotal numeric, tax numeric, grand_total numeric, unpriced_lines int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE o record;
BEGIN
  SELECT id, distributor_id, chemist_id INTO o FROM public.orders WHERE id = p_order;
  IF o.id IS NULL OR NOT (public.is_business_member(o.distributor_id) OR public.is_business_member(o.chemist_id)) THEN
    RAISE EXCEPTION 'not_allowed';
  END IF;
  RETURN QUERY
  SELECT round(coalesce(sum(i.confirmed_qty * i.confirmed_rate), 0), 2),
         round(coalesce(sum(round(i.confirmed_qty * i.confirmed_rate * coalesce(i.gst_percent, 0) / 100, 2)), 0), 2),
         round(coalesce(sum(i.confirmed_qty * i.confirmed_rate), 0), 2)
           + round(coalesce(sum(round(i.confirmed_qty * i.confirmed_rate * coalesce(i.gst_percent, 0) / 100, 2)), 0), 2),
         (count(*) FILTER (WHERE i.confirmed_qty > 0 AND i.confirmed_rate IS NULL))::int
  FROM public.order_items i WHERE i.order_id = p_order;
END $$;

REVOKE ALL ON FUNCTION public.order_bill_totals(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.order_bill_totals(uuid) TO authenticated;
