CREATE TABLE public.shop_stock_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  product_name text NOT NULL,
  pack text,
  batch text,
  expiry_date date,
  mrp numeric(12,2),
  quantity numeric(12,2) NOT NULL DEFAULT 0,
  bin text,
  note text,
  entered_by uuid NOT NULL DEFAULT auth.uid(),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shop_stock_entries_biz_idx ON public.shop_stock_entries (business_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE ON public.shop_stock_entries TO authenticated;
GRANT ALL ON public.shop_stock_entries TO service_role;
ALTER TABLE public.shop_stock_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY shop_stock_read_member ON public.shop_stock_entries FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY shop_stock_insert_member ON public.shop_stock_entries FOR INSERT TO authenticated WITH CHECK (public.is_business_member(business_id) AND entered_by = auth.uid());
CREATE POLICY shop_stock_update_member ON public.shop_stock_entries FOR UPDATE TO authenticated USING (public.is_business_member(business_id)) WITH CHECK (public.is_business_member(business_id));

CREATE OR REPLACE FUNCTION public.shop_stock_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.product_name := btrim(NEW.product_name);
  IF NEW.product_name = '' OR length(NEW.product_name) > 200 THEN RAISE EXCEPTION 'invalid_product_name'; END IF;
  IF NEW.quantity IS NULL OR NEW.quantity < 0 OR NEW.quantity > 1000000 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  IF NEW.mrp IS NOT NULL AND (NEW.mrp < 0 OR NEW.mrp > 1000000) THEN RAISE EXCEPTION 'invalid_mrp'; END IF;
  IF length(coalesce(NEW.pack,'')) > 60 OR length(coalesce(NEW.batch,'')) > 60 OR length(coalesce(NEW.bin,'')) > 60 OR length(coalesce(NEW.note,'')) > 500 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.business_id := OLD.business_id;
    NEW.entered_by := OLD.entered_by;
    NEW.created_at := OLD.created_at;
    NEW.updated_by := auth.uid();
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER shop_stock_validate_trg BEFORE INSERT OR UPDATE ON public.shop_stock_entries FOR EACH ROW EXECUTE FUNCTION public.shop_stock_validate();