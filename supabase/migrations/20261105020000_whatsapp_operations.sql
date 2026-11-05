-- WhatsApp as a second door into the same operations engine (Phase 1; owner approval 5 Nov 2026).
-- A WhatsApp number is trusted only after the person links it from inside the app with a one-time code.
-- The bot (Edge Function, service role) then calls wa_* functions, which switch the caller identity to the
-- LINKED person for the rest of the transaction and call the SAME functions the app uses (submit_preorder,
-- list_my_shops) or the same table rules (patient_records). So WhatsApp can never do more than that person
-- could in the app, and every action is audited as that person. All wa_* functions are service-role only.

-- Linked numbers: one number per person, one person per number. The person can see (and remove) their own link.
CREATE TABLE public.wa_links (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  wa_number text NOT NULL UNIQUE CHECK (wa_number ~ '^[0-9]{6,15}$'),
  linked_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);
ALTER TABLE public.wa_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_links FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.wa_links TO authenticated;
GRANT ALL ON public.wa_links TO service_role;
CREATE POLICY wa_links_own_read ON public.wa_links FOR SELECT TO authenticated USING (user_id = auth.uid());

-- One-time link codes (6 digits, 10 minutes). No client access: created and read only through functions.
CREATE TABLE public.wa_link_codes (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE CHECK (code ~ '^[0-9]{6}$'),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.wa_link_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_link_codes FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.wa_link_codes TO service_role;

-- Wrong-code attempts per number (brute-force limit: 5 per hour).
CREATE TABLE public.wa_link_attempts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  wa_number text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX wa_link_attempts_idx ON public.wa_link_attempts (wa_number, at DESC);
ALTER TABLE public.wa_link_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_link_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.wa_link_attempts TO service_role;

-- A request waiting for the person's YES (or a choice), per number; expires after 15 minutes.
CREATE TABLE public.wa_pending (
  wa_number text PRIMARY KEY CHECK (wa_number ~ '^[0-9]{6,15}$'),
  action text NOT NULL CHECK (action IN ('order', 'pick_shop', 'save_media')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  expires_at timestamptz NOT NULL
);
ALTER TABLE public.wa_pending ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_pending FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.wa_pending TO service_role;

-- App: the signed-in person asks for a code to link their WhatsApp. Replaces any earlier code.
CREATE OR REPLACE FUNCTION public.create_wa_link_code() RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c text; tries int := 0;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  DELETE FROM public.wa_link_codes WHERE user_id = auth.uid() OR expires_at < now();
  LOOP
    tries := tries + 1;
    -- gen_random_uuid() is a v4 (cryptographically random) UUID.
    c := lpad((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint % 1000000)::text, 6, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.wa_link_codes WHERE code = c);
    IF tries > 20 THEN RAISE EXCEPTION 'try_again'; END IF;
  END LOOP;
  INSERT INTO public.wa_link_codes(user_id, code, expires_at) VALUES (auth.uid(), c, now() + interval '10 minutes');
  INSERT INTO public.audit_logs(actor_id, entity_type, action, details) VALUES (auth.uid(), 'wa_link', 'code_created', '{}'::jsonb);
  RETURN c;
END $$;

-- App: the signed-in person removes their WhatsApp link.
CREATE OR REPLACE FUNCTION public.unlink_my_whatsapp() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  DELETE FROM public.wa_link_codes WHERE user_id = auth.uid();
  DELETE FROM public.wa_pending WHERE wa_number IN (SELECT wa_number FROM public.wa_links WHERE user_id = auth.uid());
  DELETE FROM public.wa_links WHERE user_id = auth.uid();
  IF FOUND THEN
    INSERT INTO public.audit_logs(actor_id, entity_type, action, details) VALUES (auth.uid(), 'wa_link', 'unlinked_in_app', '{}'::jsonb);
  END IF;
  RETURN FOUND;
END $$;

-- Bot: "LINK 123456" from a number. Returns linked | bad_code | too_many | bad_number.
CREATE OR REPLACE FUNCTION public.wa_claim_link(p_number text, p_code text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.wa_link_codes;
BEGIN
  IF p_number IS NULL OR p_number !~ '^[0-9]{6,15}$' THEN RETURN 'bad_number'; END IF;
  IF (SELECT count(*) FROM public.wa_link_attempts WHERE wa_number = p_number AND at > now() - interval '1 hour') >= 5 THEN RETURN 'too_many'; END IF;
  SELECT * INTO r FROM public.wa_link_codes WHERE code = btrim(coalesce(p_code, '')) AND expires_at > now() FOR UPDATE;
  IF r.user_id IS NULL THEN
    INSERT INTO public.wa_link_attempts(wa_number) VALUES (p_number);
    RETURN 'bad_code';
  END IF;
  DELETE FROM public.wa_link_codes WHERE user_id = r.user_id;
  DELETE FROM public.wa_pending WHERE wa_number = p_number;
  DELETE FROM public.wa_links WHERE wa_number = p_number OR user_id = r.user_id;
  INSERT INTO public.wa_links(user_id, wa_number) VALUES (r.user_id, p_number);
  INSERT INTO public.audit_logs(actor_id, entity_type, action, details) VALUES (r.user_id, 'wa_link', 'linked', jsonb_build_object('number_end', right(p_number, 4)));
  RETURN 'linked';
END $$;

-- Bot: "UNLINK" from the linked number.
CREATE OR REPLACE FUNCTION public.wa_unlink_number(p_number text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid;
BEGIN
  DELETE FROM public.wa_pending WHERE wa_number = p_number;
  DELETE FROM public.wa_links WHERE wa_number = p_number RETURNING user_id INTO uid;
  IF uid IS NOT NULL THEN
    INSERT INTO public.audit_logs(actor_id, entity_type, action, details) VALUES (uid, 'wa_link', 'unlinked_on_whatsapp', '{}'::jsonb);
  END IF;
  RETURN uid IS NOT NULL;
END $$;

-- Internal: become the person linked to this number for the rest of this transaction. NULL when not linked.
CREATE OR REPLACE FUNCTION public.wa_act_as(p_number text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid;
BEGIN
  UPDATE public.wa_links SET last_used_at = now() WHERE wa_number = p_number RETURNING user_id INTO uid;
  IF uid IS NULL THEN RETURN NULL; END IF;
  PERFORM set_config('request.jwt.claim.sub', uid::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  RETURN uid;
END $$;

-- Bot: who is this number? First name for a greeting; user_id only so the bot can store a file in that
-- person's own vault folder (service role only; never sent in a message).
CREATE OR REPLACE FUNCTION public.wa_whoami(p_number text) RETURNS TABLE(linked boolean, first_name text, user_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT true, split_part(btrim(coalesce(p.full_name, '')), ' ', 1), l.user_id
  FROM public.wa_links l LEFT JOIN public.profiles p ON p.user_id = l.user_id WHERE l.wa_number = p_number
  UNION ALL SELECT false, '', NULL::uuid WHERE NOT EXISTS (SELECT 1 FROM public.wa_links WHERE wa_number = p_number)
  LIMIT 1;
$$;

-- Bot: the linked person's ACTIVE shops (same list as the app), with the shop's phone for "connect".
CREATE OR REPLACE FUNCTION public.wa_my_shops(p_number text) RETURNS TABLE(business_id uuid, shop_name text, phone text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  RETURN QUERY
    SELECT s.business_id, s.shop_name, b.phone_e164
    FROM public.list_my_shops() s JOIN public.businesses b ON b.id = s.business_id
    WHERE s.status = 'active' ORDER BY s.shop_name;
END $$;

-- Bot: medicine request = the same patient pre-order the app sends (same checks: joined shop, 1-20 items, limits).
CREATE OR REPLACE FUNCTION public.wa_submit_preorder(p_number text, p_business uuid, p_request uuid, p_items jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.wa_act_as(p_number) IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  RETURN public.submit_preorder(p_business, p_request, 'Sent from WhatsApp', p_items);
END $$;

-- Bot: a photo/PDF the person chose to keep, already stored at <their user id>/... in patient-vault.
-- Same table rules as the app (patient_record_validate: title, kind, consent). Idempotent on p_record.
CREATE OR REPLACE FUNCTION public.wa_add_record(p_number text, p_record uuid, p_kind text, p_title text, p_path text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF p_path IS NULL OR p_path NOT LIKE uid::text || '/%' OR p_path LIKE '%..%' THEN RAISE EXCEPTION 'bad_path'; END IF;
  IF EXISTS (SELECT 1 FROM public.patient_records WHERE id = p_record) THEN
    IF EXISTS (SELECT 1 FROM public.patient_records WHERE id = p_record AND user_id = uid) THEN RETURN p_record; END IF;
    RAISE EXCEPTION 'bad_record';
  END IF;
  INSERT INTO public.patient_records(id, user_id, title, kind, file_path, consent_at)
  VALUES (p_record, uid, p_title, p_kind, p_path, now());
  INSERT INTO public.audit_logs(actor_id, entity_type, entity_id, action, details)
  VALUES (uid, 'patient_record', p_record, 'saved_from_whatsapp', jsonb_build_object('kind', p_kind));
  RETURN p_record;
END $$;

REVOKE ALL ON FUNCTION public.create_wa_link_code(), public.unlink_my_whatsapp(),
  public.wa_claim_link(text, text), public.wa_unlink_number(text), public.wa_act_as(text), public.wa_whoami(text),
  public.wa_my_shops(text), public.wa_submit_preorder(text, uuid, uuid, jsonb),
  public.wa_add_record(text, uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_wa_link_code(), public.unlink_my_whatsapp() TO authenticated;
GRANT EXECUTE ON FUNCTION public.wa_claim_link(text, text), public.wa_unlink_number(text), public.wa_whoami(text),
  public.wa_my_shops(text), public.wa_submit_preorder(text, uuid, uuid, jsonb),
  public.wa_add_record(text, uuid, text, text, text) TO service_role;
-- wa_act_as is called only from inside the wa_* functions above (they run as the function owner).
