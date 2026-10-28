ALTER TABLE public.shop_stock_entries
  ADD COLUMN IF NOT EXISTS front_photo_path text,
  ADD COLUMN IF NOT EXISTS back_photo_path text,
  ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'verified',
  ADD COLUMN IF NOT EXISTS verified_by uuid,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.shop_stock_entries ALTER COLUMN review_status SET DEFAULT 'needs_review';

CREATE OR REPLACE FUNCTION public.shop_stock_validate()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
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
    NEW.verified_by := auth.uid(); NEW.verified_at := now();
  ELSIF NEW.review_status = 'needs_review' THEN
    NEW.verified_by := NULL; NEW.verified_at := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.verified_by := OLD.verified_by; NEW.verified_at := OLD.verified_at;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $function$;

CREATE POLICY shop_photos_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'shop-photos' AND EXISTS (SELECT 1 FROM public.business_members m WHERE m.user_id = auth.uid() AND m.business_id::text = (storage.foldername(name))[1]));
CREATE POLICY shop_photos_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'shop-photos' AND EXISTS (SELECT 1 FROM public.business_members m WHERE m.user_id = auth.uid() AND m.business_id::text = (storage.foldername(name))[1]));
CREATE POLICY shop_photos_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'shop-photos' AND EXISTS (SELECT 1 FROM public.business_members m WHERE m.user_id = auth.uid() AND m.business_id::text = (storage.foldername(name))[1]));

CREATE TABLE public.stock_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  entry_id uuid NOT NULL REFERENCES public.shop_stock_entries(id),
  week_start date NOT NULL,
  expected_qty numeric NOT NULL,
  counted_qty numeric NOT NULL,
  result text NOT NULL,
  note text,
  checked_by uuid NOT NULL DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.stock_checks TO authenticated;
GRANT ALL ON public.stock_checks TO service_role;
ALTER TABLE public.stock_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY stock_checks_read ON public.stock_checks FOR SELECT TO authenticated USING (public.is_business_member(business_id));
CREATE POLICY stock_checks_insert ON public.stock_checks FOR INSERT TO authenticated
  WITH CHECK (public.is_business_member(business_id) AND checked_by = auth.uid()
    AND EXISTS (SELECT 1 FROM public.shop_stock_entries e WHERE e.id = entry_id AND e.business_id = stock_checks.business_id));
CREATE INDEX stock_checks_biz_week ON public.stock_checks(business_id, week_start);

CREATE OR REPLACE FUNCTION public.stock_check_validate()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
  IF NEW.counted_qty < 0 OR NEW.counted_qty > 1000000 THEN RAISE EXCEPTION 'invalid_quantity'; END IF;
  IF NEW.result NOT IN ('matched','short','extra','expiring_soon') THEN RAISE EXCEPTION 'bad_result'; END IF;
  IF length(coalesce(NEW.note,'')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  NEW.week_start := date_trunc('week', NEW.week_start)::date;
  NEW.checked_by := auth.uid();
  RETURN NEW;
END $$;
CREATE TRIGGER stock_check_validate_trg BEFORE INSERT ON public.stock_checks FOR EACH ROW EXECUTE FUNCTION public.stock_check_validate();