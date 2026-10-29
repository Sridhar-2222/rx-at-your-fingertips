-- Patient QR join to a chemist shop + medicine pre-orders (issue #10, Claude-owned patient module).
-- Adds new objects only; reuses businesses, business_members, profiles, audit_logs,
-- is_business_member and is_business_admin without changing them.
-- All writes go through security-definer RPCs that check the caller and write audit_logs.
-- Audit details never contain medicine names or notes (health data stays out of logs).

-- 1. One join code per chemist shop. No client access; read/write only through RPCs.
CREATE TABLE public.shop_join_codes (
  business_id uuid PRIMARY KEY REFERENCES public.businesses(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.shop_join_codes ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.shop_join_codes TO service_role;

-- 2. Which shops a patient has joined. Patient reads own rows only; shops see patients only via RPC.
CREATE TABLE public.patient_shop_links (
  patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'left')),
  consent_at timestamptz NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (patient_id, business_id)
);
CREATE INDEX patient_shop_links_biz_idx ON public.patient_shop_links (business_id, status);
ALTER TABLE public.patient_shop_links ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.patient_shop_links TO authenticated;
GRANT ALL ON public.patient_shop_links TO service_role;
CREATE POLICY psl_own_read ON public.patient_shop_links FOR SELECT TO authenticated USING (patient_id = auth.uid());

-- 3. Pre-orders and their lines. Readable by the patient and by members of that shop only.
CREATE TABLE public.patient_preorders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  client_request_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'ready', 'unavailable', 'collected', 'cancelled')),
  note text CHECK (length(note) <= 300),
  shop_reply text CHECK (length(shop_reply) <= 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (patient_id, client_request_id)
);
CREATE INDEX patient_preorders_biz_idx ON public.patient_preorders (business_id, created_at DESC);
CREATE INDEX patient_preorders_patient_idx ON public.patient_preorders (patient_id, created_at DESC);
CREATE TABLE public.patient_preorder_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  preorder_id uuid NOT NULL REFERENCES public.patient_preorders(id) ON DELETE CASCADE,
  line_no smallint NOT NULL,
  medicine_name text NOT NULL CHECK (length(btrim(medicine_name)) BETWEEN 1 AND 120),
  qty integer NOT NULL CHECK (qty BETWEEN 1 AND 1000),
  UNIQUE (preorder_id, line_no)
);
ALTER TABLE public.patient_preorders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_preorder_items ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.patient_preorders, public.patient_preorder_items TO authenticated;
GRANT ALL ON public.patient_preorders, public.patient_preorder_items TO service_role;
CREATE POLICY ppo_read ON public.patient_preorders FOR SELECT TO authenticated
  USING (patient_id = auth.uid() OR public.is_business_member(business_id));
CREATE POLICY ppi_read ON public.patient_preorder_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.patient_preorders p WHERE p.id = preorder_id
    AND (p.patient_id = auth.uid() OR public.is_business_member(p.business_id))));

-- Helpers
CREATE OR REPLACE FUNCTION public.new_join_code() RETURNS text LANGUAGE plpgsql VOLATILE SET search_path = public AS $$
-- 32-letter alphabet (no I, O, 0, 1). Random bytes come from gen_random_uuid() (built in, no pgcrypto);
-- bytes 6 and 8 carry the UUID version/variant bits, so only fully random bytes are used.
DECLARE alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text := ''; b bytea := uuid_send(gen_random_uuid());
  idx constant int[] := ARRAY[0, 1, 2, 3, 4, 5, 10, 11];
BEGIN
  FOR i IN 1..8 LOOP c := c || substr(alphabet, (get_byte(b, idx[i]) % 32) + 1, 1); END LOOP;
  RETURN c;
END $$;
REVOKE ALL ON FUNCTION public.new_join_code() FROM PUBLIC;

-- Shop owner/admin: get (or first create) the shop's join code.
CREATE OR REPLACE FUNCTION public.shop_join_code(p_business uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_admin(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_business AND kind = 'chemist') THEN RAISE EXCEPTION 'not_chemist'; END IF;
  SELECT code INTO v FROM public.shop_join_codes WHERE business_id = p_business;
  IF v IS NOT NULL THEN RETURN v; END IF;
  LOOP
    BEGIN
      v := public.new_join_code();
      INSERT INTO public.shop_join_codes(business_id, code, created_by) VALUES (p_business, v, auth.uid());
      EXIT;
    EXCEPTION WHEN unique_violation THEN
      SELECT code INTO v FROM public.shop_join_codes WHERE business_id = p_business;
      IF v IS NOT NULL THEN RETURN v; END IF;
    END;
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'shop_join_code', p_business::text, 'created', '{}'::jsonb);
  RETURN v;
END $$;

-- Shop owner/admin: replace the code (old QR stops working; existing patient links stay).
CREATE OR REPLACE FUNCTION public.rotate_shop_join_code(p_business uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_admin(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_business AND kind = 'chemist') THEN RAISE EXCEPTION 'not_chemist'; END IF;
  LOOP
    BEGIN
      v := public.new_join_code();
      INSERT INTO public.shop_join_codes(business_id, code, created_by) VALUES (p_business, v, auth.uid())
      ON CONFLICT (business_id) DO UPDATE SET code = EXCLUDED.code, created_by = EXCLUDED.created_by, created_at = now();
      EXIT;
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'shop_join_code', p_business::text, 'rotated', '{}'::jsonb);
  RETURN v;
END $$;

-- Anyone with the printed code may see which shop it belongs to (name only).
CREATE OR REPLACE FUNCTION public.preview_join_code(p_code text) RETURNS TABLE(business_id uuid, shop_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT b.id, b.legal_name FROM public.shop_join_codes c JOIN public.businesses b ON b.id = c.business_id
  WHERE c.code = upper(btrim(p_code)) AND b.kind = 'chemist';
$$;

-- Patient: join a shop with its code. Consent lets that shop see name + phone on pre-orders.
CREATE OR REPLACE FUNCTION public.join_shop(p_code text, p_consent boolean) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE biz uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF p_consent IS NOT TRUE THEN RAISE EXCEPTION 'consent_required'; END IF;
  SELECT c.business_id INTO biz FROM public.shop_join_codes c JOIN public.businesses b ON b.id = c.business_id
  WHERE c.code = upper(btrim(p_code)) AND b.kind = 'chemist';
  IF biz IS NULL THEN RAISE EXCEPTION 'bad_code'; END IF;
  INSERT INTO public.patient_shop_links(patient_id, business_id, status, consent_at)
  VALUES (auth.uid(), biz, 'active', now())
  ON CONFLICT (patient_id, business_id) DO UPDATE SET status = 'active', consent_at = now(), updated_at = now();
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), biz, 'patient_shop_link', auth.uid()::text, 'joined', '{}'::jsonb);
  RETURN biz;
END $$;

-- Patient: leave a shop. Shop can no longer see the patient's name/phone or receive new pre-orders.
CREATE OR REPLACE FUNCTION public.leave_shop(p_business uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  UPDATE public.patient_shop_links SET status = 'left', updated_at = now()
  WHERE patient_id = auth.uid() AND business_id = p_business AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'not_joined'; END IF;
  UPDATE public.patient_preorders SET status = 'cancelled', updated_at = now()
  WHERE patient_id = auth.uid() AND business_id = p_business AND status IN ('requested', 'ready');
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'patient_shop_link', auth.uid()::text, 'left', '{}'::jsonb);
END $$;

-- Patient: shops joined (businesses RLS hides shop names from non-members, so names come from here).
CREATE OR REPLACE FUNCTION public.list_my_shops() RETURNS TABLE(business_id uuid, shop_name text, status text, joined_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT l.business_id, b.legal_name, l.status, l.joined_at FROM public.patient_shop_links l
  JOIN public.businesses b ON b.id = l.business_id WHERE l.patient_id = auth.uid()
  ORDER BY l.status, b.legal_name;
$$;

-- Patient: send a pre-order to a joined shop. Idempotent per client request id.
CREATE OR REPLACE FUNCTION public.submit_preorder(p_business uuid, p_request uuid, p_note text, p_items jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE oid uuid; it jsonb; n int := 0; nm text; q numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF p_request IS NULL THEN RAISE EXCEPTION 'bad_request'; END IF;
  SELECT id INTO oid FROM public.patient_preorders WHERE patient_id = auth.uid() AND client_request_id = p_request;
  IF oid IS NOT NULL THEN RETURN oid; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patient_shop_links WHERE patient_id = auth.uid() AND business_id = p_business AND status = 'active') THEN
    RAISE EXCEPTION 'not_joined';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) NOT BETWEEN 1 AND 20 THEN RAISE EXCEPTION 'bad_items'; END IF;
  IF length(coalesce(p_note, '')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF (SELECT count(*) FROM public.patient_preorders WHERE patient_id = auth.uid() AND business_id = p_business AND status = 'requested') >= 5 THEN
    RAISE EXCEPTION 'too_many_open';
  END IF;
  INSERT INTO public.patient_preorders(patient_id, business_id, client_request_id, note)
  VALUES (auth.uid(), p_business, p_request, nullif(btrim(coalesce(p_note, '')), '')) RETURNING id INTO oid;
  FOR it IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    n := n + 1;
    nm := btrim(coalesce(it->>'name', ''));
    BEGIN q := (it->>'qty')::numeric; EXCEPTION WHEN others THEN RAISE EXCEPTION 'bad_items'; END;
    IF nm = '' OR length(nm) > 120 OR q IS NULL OR q <> trunc(q) OR q < 1 OR q > 1000 THEN RAISE EXCEPTION 'bad_items'; END IF;
    INSERT INTO public.patient_preorder_items(preorder_id, line_no, medicine_name, qty) VALUES (oid, n, nm, q::int);
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'patient_preorder', oid::text, 'submitted', jsonb_build_object('items', n));
  RETURN oid;
END $$;

-- Patient: cancel own pre-order while the shop has not completed it.
CREATE OR REPLACE FUNCTION public.cancel_preorder(p_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE biz uuid;
BEGIN
  UPDATE public.patient_preorders SET status = 'cancelled', updated_at = now()
  WHERE id = p_id AND patient_id = auth.uid() AND status IN ('requested', 'ready') RETURNING business_id INTO biz;
  IF biz IS NULL THEN RAISE EXCEPTION 'not_allowed'; END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), biz, 'patient_preorder', p_id::text, 'cancelled', '{}'::jsonb);
END $$;

-- Shop member: move a pre-order forward. requested -> ready|unavailable, ready -> collected|unavailable.
CREATE OR REPLACE FUNCTION public.respond_preorder(p_id uuid, p_status text, p_reply text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.patient_preorders;
BEGIN
  SELECT * INTO r FROM public.patient_preorders WHERE id = p_id FOR UPDATE;
  IF r.id IS NULL OR auth.uid() IS NULL OR NOT public.is_business_member(r.business_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT ((r.status = 'requested' AND p_status IN ('ready', 'unavailable'))
       OR (r.status = 'ready' AND p_status IN ('collected', 'unavailable'))) THEN
    RAISE EXCEPTION 'bad_status';
  END IF;
  IF length(coalesce(p_reply, '')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  UPDATE public.patient_preorders SET status = p_status,
    shop_reply = coalesce(nullif(btrim(coalesce(p_reply, '')), ''), shop_reply), updated_at = now()
  WHERE id = p_id;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), r.business_id, 'patient_preorder', p_id::text, p_status, '{}'::jsonb);
END $$;

-- Shop member: pre-orders for the shop. Patient name/phone shown only while the patient is still joined.
CREATE OR REPLACE FUNCTION public.list_shop_preorders(p_business uuid)
RETURNS TABLE(id uuid, status text, note text, shop_reply text, created_at timestamptz, updated_at timestamptz,
  patient_name text, patient_phone text, items jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
  SELECT o.id, o.status, o.note, o.shop_reply, o.created_at, o.updated_at,
    CASE WHEN l.status = 'active' THEN coalesce(pr.full_name, '') END,
    CASE WHEN l.status = 'active' THEN pr.phone END,
    coalesce((SELECT jsonb_agg(jsonb_build_object('name', i.medicine_name, 'qty', i.qty) ORDER BY i.line_no)
      FROM public.patient_preorder_items i WHERE i.preorder_id = o.id), '[]'::jsonb)
  FROM public.patient_preorders o
  LEFT JOIN public.patient_shop_links l ON l.patient_id = o.patient_id AND l.business_id = o.business_id
  LEFT JOIN public.profiles pr ON pr.user_id = o.patient_id
  WHERE o.business_id = p_business
  ORDER BY (o.status IN ('requested', 'ready')) DESC, o.created_at DESC
  LIMIT 200;
END $$;

-- Patient: own pre-orders with shop names.
CREATE OR REPLACE FUNCTION public.list_my_preorders()
RETURNS TABLE(id uuid, business_id uuid, shop_name text, status text, note text, shop_reply text,
  created_at timestamptz, updated_at timestamptz, items jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT o.id, o.business_id, b.legal_name, o.status, o.note, o.shop_reply, o.created_at, o.updated_at,
    coalesce((SELECT jsonb_agg(jsonb_build_object('name', i.medicine_name, 'qty', i.qty) ORDER BY i.line_no)
      FROM public.patient_preorder_items i WHERE i.preorder_id = o.id), '[]'::jsonb)
  FROM public.patient_preorders o JOIN public.businesses b ON b.id = o.business_id
  WHERE o.patient_id = auth.uid()
  ORDER BY o.created_at DESC
  LIMIT 100;
$$;

REVOKE ALL ON FUNCTION public.shop_join_code(uuid), public.rotate_shop_join_code(uuid), public.preview_join_code(text),
  public.join_shop(text, boolean), public.leave_shop(uuid), public.list_my_shops(),
  public.submit_preorder(uuid, uuid, text, jsonb), public.cancel_preorder(uuid),
  public.respond_preorder(uuid, text, text), public.list_shop_preorders(uuid), public.list_my_preorders() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.shop_join_code(uuid), public.rotate_shop_join_code(uuid),
  public.join_shop(text, boolean), public.leave_shop(uuid), public.list_my_shops(),
  public.submit_preorder(uuid, uuid, text, jsonb), public.cancel_preorder(uuid),
  public.respond_preorder(uuid, text, text), public.list_shop_preorders(uuid), public.list_my_preorders() TO authenticated;
GRANT EXECUTE ON FUNCTION public.preview_join_code(text) TO anon, authenticated;
