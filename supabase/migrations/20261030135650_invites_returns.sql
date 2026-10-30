-- Distributor invitations and chemist returns with credit (issue #11 distributor workflows). New objects only,
-- except party_ledger_summary (added by the still-pending 20261030110000), which is recreated to include credits.
-- Stock changes go through the existing record_stock_movement, so they stay append-only and audited.

-- 1. Invitations: a distributor owner/admin creates a single-use 8-letter code (14 days). A chemist owner/admin who
--    enters it is linked straight away (the distributor approved in advance by creating the code).
CREATE TABLE public.trade_invites (
  code text PRIMARY KEY CHECK (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  distributor_id uuid NOT NULL REFERENCES public.businesses(id),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_by uuid REFERENCES public.businesses(id),
  used_at timestamptz,
  CHECK ((used_by IS NULL) = (used_at IS NULL))
);
ALTER TABLE public.trade_invites ENABLE ROW LEVEL SECURITY;   -- no policies: RPC only
REVOKE ALL ON public.trade_invites FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_trade_invite(p_distributor uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c text; n int := 0;
BEGIN
  IF NOT public.is_business_admin(p_distributor) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_distributor AND kind = 'distributor') THEN RAISE EXCEPTION 'not_distributor'; END IF;
  IF (SELECT count(*) FROM public.trade_invites WHERE distributor_id = p_distributor AND used_by IS NULL AND expires_at > now()) >= 20 THEN
    RAISE EXCEPTION 'too_many_invites'; END IF;
  LOOP
    c := public.new_join_code(); n := n + 1;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.trade_invites WHERE code = c);
    IF n > 10 THEN RAISE EXCEPTION 'try_again'; END IF;
  END LOOP;
  INSERT INTO public.trade_invites(code, distributor_id, created_by, expires_at) VALUES (c, p_distributor, auth.uid(), now() + interval '14 days');
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_distributor, 'trade_invite', NULL, 'create', jsonb_build_object('expires_days', 14));
  RETURN c;
END $$;

CREATE OR REPLACE FUNCTION public.accept_trade_invite(p_chemist uuid, p_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv record; c text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')); lid uuid; st text;
BEGIN
  IF NOT public.is_business_admin(p_chemist) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_chemist AND kind = 'chemist') THEN RAISE EXCEPTION 'not_chemist'; END IF;
  SELECT * INTO inv FROM public.trade_invites WHERE code = c FOR UPDATE;
  IF inv.code IS NULL OR inv.used_by IS NOT NULL OR inv.expires_at <= now() THEN RAISE EXCEPTION 'bad_invite'; END IF;
  SELECT id, status INTO lid, st FROM public.distributor_chemist_links WHERE distributor_id = inv.distributor_id AND chemist_id = p_chemist FOR UPDATE;
  IF st = 'active' THEN RAISE EXCEPTION 'already_linked'; END IF;
  IF lid IS NULL THEN
    INSERT INTO public.distributor_chemist_links(distributor_id, chemist_id, status) VALUES (inv.distributor_id, p_chemist, 'active') RETURNING id INTO lid;
  ELSE
    UPDATE public.distributor_chemist_links SET status = 'active' WHERE id = lid;
  END IF;
  UPDATE public.trade_invites SET used_by = p_chemist, used_at = now() WHERE code = c;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details) VALUES
    (auth.uid(), p_chemist, 'trade_link', lid, 'accept_invite', jsonb_build_object('distributor', inv.distributor_id)),
    (auth.uid(), inv.distributor_id, 'trade_link', lid, 'invite_used', jsonb_build_object('chemist', p_chemist));
  RETURN lid;
END $$;

CREATE OR REPLACE FUNCTION public.list_trade_invites(p_distributor uuid)
RETURNS TABLE(code text, created_at timestamptz, expires_at timestamptz, used_at timestamptz, chemist_name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_business_admin(p_distributor) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY SELECT i.code, i.created_at, i.expires_at, i.used_at, b.legal_name
    FROM public.trade_invites i LEFT JOIN public.businesses b ON b.id = i.used_by
    WHERE i.distributor_id = p_distributor ORDER BY i.created_at DESC LIMIT 50;
END $$;

-- 2. Returns: the chemist sends goods back (stock goes down at once), the distributor accepts with a credit
--    amount or rejects; a rejected return can be taken back into stock by the chemist.
CREATE TABLE public.stock_returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chemist_id uuid NOT NULL REFERENCES public.businesses(id),
  distributor_id uuid NOT NULL REFERENCES public.businesses(id),
  entry_id uuid NOT NULL REFERENCES public.shop_stock_entries(id),
  product_name text NOT NULL,
  batch text,
  qty numeric(12,3) NOT NULL CHECK (qty > 0),
  reason text NOT NULL CHECK (reason IN ('expired','near_expiry','damaged','wrong_item','other')),
  note text CHECK (length(note) <= 300),
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','accepted','rejected','taken_back')),
  credit_amount numeric(12,2) CHECK (credit_amount >= 0),
  decision_note text CHECK (length(decision_note) <= 300),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_by uuid,
  decided_at timestamptz,
  CHECK ((status = 'accepted') = (credit_amount IS NOT NULL))
);
CREATE INDEX stock_returns_parties_idx ON public.stock_returns(distributor_id, chemist_id, created_at DESC);
ALTER TABLE public.stock_returns ENABLE ROW LEVEL SECURITY;
CREATE POLICY stock_returns_read ON public.stock_returns FOR SELECT TO authenticated
  USING (public.is_business_member(chemist_id) OR public.is_business_member(distributor_id));
REVOKE ALL ON public.stock_returns FROM anon, authenticated;
GRANT SELECT ON public.stock_returns TO authenticated;

CREATE OR REPLACE FUNCTION public.send_return(p_chemist uuid, p_distributor uuid, p_entry uuid, p_qty numeric, p_reason text, p_note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e record; rid uuid; dname text;
BEGIN
  IF NOT public.is_business_member(p_chemist) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT public.is_active_trade_link(p_distributor, p_chemist) THEN RAISE EXCEPTION 'not_linked'; END IF;
  SELECT id, product_name, batch INTO e FROM public.shop_stock_entries WHERE id = p_entry AND business_id = p_chemist;
  IF e.id IS NULL THEN RAISE EXCEPTION 'bad_entry'; END IF;
  IF p_reason NOT IN ('expired','near_expiry','damaged','wrong_item','other') THEN RAISE EXCEPTION 'bad_reason'; END IF;
  IF p_qty IS NULL OR p_qty <= 0 OR p_qty > 1000000 THEN RAISE EXCEPTION 'bad_qty'; END IF;
  IF length(coalesce(p_note,'')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  SELECT legal_name INTO dname FROM public.businesses WHERE id = p_distributor;
  INSERT INTO public.stock_returns(chemist_id, distributor_id, entry_id, product_name, batch, qty, reason, note, created_by)
  VALUES (p_chemist, p_distributor, e.id, e.product_name, e.batch, p_qty, p_reason, nullif(btrim(coalesce(p_note,'')), ''), auth.uid())
  RETURNING id INTO rid;
  -- Refuses (not_enough_stock) if the shop does not hold that many; the whole return is then rolled back.
  PERFORM public.record_stock_movement(e.id, 'adjust', -p_qty, NULL, 'RETURN', left(dname, 120), current_date);
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_chemist, 'stock_return', rid, 'send', jsonb_build_object('distributor', p_distributor, 'qty', p_qty, 'reason', p_reason));
  RETURN rid;
END $$;

CREATE OR REPLACE FUNCTION public.decide_return(p_id uuid, p_accept boolean, p_credit numeric, p_note text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; newst text;
BEGIN
  SELECT * INTO r FROM public.stock_returns WHERE id = p_id FOR UPDATE;
  IF r.id IS NULL OR NOT public.is_business_member(r.distributor_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF r.status <> 'sent' THEN RAISE EXCEPTION 'already_answered'; END IF;
  IF length(coalesce(p_note,'')) > 300 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF p_accept THEN
    IF p_credit IS NULL OR p_credit < 0 OR p_credit > 100000000 OR p_credit <> round(p_credit, 2) THEN RAISE EXCEPTION 'bad_amount'; END IF;
    newst := 'accepted';
  ELSE newst := 'rejected'; END IF;
  UPDATE public.stock_returns SET status = newst, credit_amount = CASE WHEN p_accept THEN p_credit END,
    decision_note = nullif(btrim(coalesce(p_note,'')), ''), decided_by = auth.uid(), decided_at = now() WHERE id = p_id;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), r.distributor_id, 'stock_return', p_id, newst, jsonb_build_object('credit', CASE WHEN p_accept THEN p_credit END));
  RETURN newst;
END $$;

CREATE OR REPLACE FUNCTION public.take_back_return(p_id uuid)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; dname text; q numeric;
BEGIN
  SELECT * INTO r FROM public.stock_returns WHERE id = p_id FOR UPDATE;
  IF r.id IS NULL OR NOT public.is_business_member(r.chemist_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF r.status <> 'rejected' THEN RAISE EXCEPTION 'not_rejected'; END IF;
  SELECT legal_name INTO dname FROM public.businesses WHERE id = r.distributor_id;
  q := public.record_stock_movement(r.entry_id, 'adjust', r.qty, NULL, 'RETURN-BACK', left(dname, 120), current_date);
  UPDATE public.stock_returns SET status = 'taken_back' WHERE id = p_id;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), r.chemist_id, 'stock_return', p_id, 'take_back', jsonb_build_object('qty', r.qty));
  RETURN q;
END $$;

-- 3. Ledger: accepted return credits reduce what the chemist owes.
DROP FUNCTION public.party_ledger_summary(uuid, uuid);
CREATE FUNCTION public.party_ledger_summary(p_distributor uuid, p_chemist uuid)
RETURNS TABLE(billed numeric, paid numeric, credited numeric, outstanding numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.is_business_member(p_distributor) OR public.is_business_member(p_chemist)) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
  SELECT b.v, p.v, c.v, b.v - p.v - c.v FROM
    (SELECT coalesce(sum(grand_total), 0) v FROM public.bills WHERE distributor_id = p_distributor AND chemist_id = p_chemist) b,
    (SELECT coalesce(sum(amount), 0) v FROM public.party_payments WHERE distributor_id = p_distributor AND chemist_id = p_chemist) p,
    (SELECT coalesce(sum(credit_amount), 0) v FROM public.stock_returns WHERE distributor_id = p_distributor AND chemist_id = p_chemist AND status = 'accepted') c;
END $$;

REVOKE EXECUTE ON FUNCTION public.create_trade_invite(uuid), public.accept_trade_invite(uuid, text), public.list_trade_invites(uuid),
  public.send_return(uuid, uuid, uuid, numeric, text, text), public.decide_return(uuid, boolean, numeric, text),
  public.take_back_return(uuid), public.party_ledger_summary(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_trade_invite(uuid), public.accept_trade_invite(uuid, text), public.list_trade_invites(uuid),
  public.send_return(uuid, uuid, uuid, numeric, text, text), public.decide_return(uuid, boolean, numeric, text),
  public.take_back_return(uuid), public.party_ledger_summary(uuid, uuid) TO authenticated;
