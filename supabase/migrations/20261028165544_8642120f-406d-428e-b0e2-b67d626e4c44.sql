CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id),
  entry_id uuid NOT NULL REFERENCES public.shop_stock_entries(id),
  kind text NOT NULL,
  qty numeric NOT NULL,
  rate numeric,
  invoice_ref text,
  party text,
  moved_on date NOT NULL DEFAULT current_date,
  qty_after numeric NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stock_movements_biz_idx ON public.stock_movements(business_id, moved_on DESC);
GRANT SELECT ON public.stock_movements TO authenticated;
GRANT ALL ON public.stock_movements TO service_role;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY stock_movements_read ON public.stock_movements FOR SELECT TO authenticated USING (public.is_business_member(business_id));

CREATE OR REPLACE FUNCTION public.record_stock_movement(p_entry uuid, p_kind text, p_qty numeric, p_rate numeric, p_invoice text, p_party text, p_on date)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare e record; newq numeric; mid uuid;
begin
  select id, business_id, quantity into e from public.shop_stock_entries where id = p_entry for update;
  if e.id is null or not public.is_business_member(e.business_id) then raise exception 'not_allowed'; end if;
  if p_kind not in ('purchase','sale','adjust') then raise exception 'bad_kind'; end if;
  if p_qty is null or p_qty > 1000000 or p_qty < -1000000 or p_qty = 0 or (p_kind <> 'adjust' and p_qty < 0) then raise exception 'bad_qty'; end if;
  if p_rate is not null and (p_rate < 0 or p_rate > 1000000) then raise exception 'bad_rate'; end if;
  if length(coalesce(p_invoice,'')) > 60 or length(coalesce(p_party,'')) > 120 then raise exception 'text_too_long'; end if;
  if p_on is null or p_on > current_date + 1 or p_on < current_date - 400 then raise exception 'bad_date'; end if;
  newq := e.quantity + case p_kind when 'purchase' then p_qty when 'sale' then -p_qty else p_qty end;
  if newq < 0 then raise exception 'not_enough_stock'; end if;
  update public.shop_stock_entries set quantity = newq where id = e.id;
  insert into public.stock_movements(business_id, entry_id, kind, qty, rate, invoice_ref, party, moved_on, qty_after, created_by)
  values (e.business_id, e.id, p_kind, p_qty, p_rate, nullif(btrim(coalesce(p_invoice,'')),''), nullif(btrim(coalesce(p_party,'')),''), p_on, newq, auth.uid()) returning id into mid;
  insert into public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  values (auth.uid(), e.business_id, 'stock_movement', mid, p_kind, jsonb_build_object('entry', e.id, 'qty', p_qty, 'from', e.quantity, 'to', newq));
  return newq;
end $$;
REVOKE EXECUTE ON FUNCTION public.record_stock_movement(uuid,text,numeric,numeric,text,text,date) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.record_stock_movement(uuid,text,numeric,numeric,text,text,date) TO authenticated;

CREATE TABLE public.care_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  kind text NOT NULL,
  name text NOT NULL,
  specialty text,
  town text NOT NULL,
  district text NOT NULL,
  phone text,
  timings text,
  about text,
  emergency boolean NOT NULL DEFAULT false,
  insurance_desk text,
  lab_pickup text,
  published boolean NOT NULL DEFAULT false,
  verification_status text NOT NULL DEFAULT 'unverified',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, kind)
);
GRANT SELECT ON public.care_profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.care_profiles TO authenticated;
GRANT ALL ON public.care_profiles TO service_role;
ALTER TABLE public.care_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY care_read ON public.care_profiles FOR SELECT TO anon, authenticated USING (published OR owner_id = auth.uid());
CREATE POLICY care_insert ON public.care_profiles FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY care_update ON public.care_profiles FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY care_delete ON public.care_profiles FOR DELETE TO authenticated USING (owner_id = auth.uid());
CREATE OR REPLACE FUNCTION public.care_profile_validate() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.name := btrim(coalesce(NEW.name,'')); NEW.town := btrim(coalesce(NEW.town,'')); NEW.district := btrim(coalesce(NEW.district,''));
  IF NEW.kind NOT IN ('doctor','hospital') THEN RAISE EXCEPTION 'bad_kind'; END IF;
  IF length(NEW.name) < 2 OR length(NEW.name) > 120 OR NEW.town = '' OR length(NEW.town) > 80 OR NEW.district = '' OR length(NEW.district) > 80 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF NEW.phone IS NOT NULL AND NEW.phone !~ '^\+?[0-9 \-]{6,20}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
  IF length(coalesce(NEW.specialty,'')) > 120 OR length(coalesce(NEW.timings,'')) > 200 OR length(coalesce(NEW.about,'')) > 1000
     OR length(coalesce(NEW.insurance_desk,'')) > 300 OR length(coalesce(NEW.lab_pickup,'')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF TG_OP = 'INSERT' THEN NEW.verification_status := 'unverified';
  ELSE NEW.verification_status := OLD.verification_status; NEW.owner_id := OLD.owner_id; NEW.kind := OLD.kind; NEW.created_at := OLD.created_at; END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER care_profile_validate_trg BEFORE INSERT OR UPDATE ON public.care_profiles FOR EACH ROW EXECUTE FUNCTION public.care_profile_validate();