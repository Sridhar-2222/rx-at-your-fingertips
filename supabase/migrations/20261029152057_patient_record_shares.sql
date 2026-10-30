-- Time-limited, patient-controlled sharing of one vault record with a joined chemist shop (issue #10).
-- Builds on patient_shop_links (20261029130000). Adds new objects only.
-- A share works only while: not revoked, not expired, and the patient is still joined to that shop.
-- Access model: a shop member can read the file from storage ONLY within 2 minutes after they personally
-- called open_shared_record (which checks the share, counts the view and writes audit_logs). So every
-- file access is preceded by an audited open by that same person.
-- Note: a signed URL already issued (the app uses 60 seconds) stays usable until it expires, even if the
-- patient revokes the share in that window. Storage cannot cancel an issued signed URL.

CREATE TABLE public.patient_record_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES public.patient_records(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  view_count integer NOT NULL DEFAULT 0,
  last_viewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX patient_record_shares_biz_idx ON public.patient_record_shares (business_id, expires_at DESC);
CREATE INDEX patient_record_shares_rec_idx ON public.patient_record_shares (record_id);
ALTER TABLE public.patient_record_shares ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.patient_record_shares TO service_role;
-- No direct client access: patients and shops use the RPCs below.

-- One row per audited open. Grants the opener a 2-minute storage read window for that share's file.
CREATE TABLE public.patient_record_share_opens (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  share_id uuid NOT NULL REFERENCES public.patient_record_shares(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL,
  opened_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX patient_record_share_opens_idx ON public.patient_record_share_opens (share_id, viewer_id, opened_at DESC);
ALTER TABLE public.patient_record_share_opens ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.patient_record_share_opens TO service_role;
-- No client access.

-- True while a share is usable by the given shop.
CREATE OR REPLACE FUNCTION public.share_is_live(s public.patient_record_shares) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.revoked_at IS NULL AND s.expires_at > now() AND EXISTS (
    SELECT 1 FROM public.patient_shop_links l
    WHERE l.patient_id = s.patient_id AND l.business_id = s.business_id AND l.status = 'active');
$$;
REVOKE ALL ON FUNCTION public.share_is_live(public.patient_record_shares) FROM PUBLIC;

-- Storage check: may the caller read this patient-vault object? Only if the share is live, they are a member
-- of the shop it is shared with, AND they themselves opened it through open_shared_record in the last 2 minutes.
CREATE OR REPLACE FUNCTION public.can_read_shared_vault_object(p_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.patient_record_shares s
    JOIN public.patient_records r ON r.id = s.record_id
    JOIN public.patient_record_share_opens o ON o.share_id = s.id
    WHERE r.file_path = p_name AND r.user_id = s.patient_id
      AND o.viewer_id = auth.uid() AND o.opened_at > now() - interval '2 minutes'
      AND public.share_is_live(s) AND public.is_business_member(s.business_id));
$$;
REVOKE ALL ON FUNCTION public.can_read_shared_vault_object(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_read_shared_vault_object(text) TO authenticated;

-- Additional read policy; the patient's own vault_own_* policies are unchanged.
CREATE POLICY vault_shared_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'patient-vault' AND public.can_read_shared_vault_object(name));

-- Patient: share own record with a joined shop for 1, 3 or 7 days. Replaces any live share of the same record to that shop.
CREATE OR REPLACE FUNCTION public.share_record(p_record uuid, p_business uuid, p_days integer, p_consent boolean) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF p_consent IS NOT TRUE THEN RAISE EXCEPTION 'consent_required'; END IF;
  IF p_days NOT IN (1, 3, 7) THEN RAISE EXCEPTION 'bad_days'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patient_records WHERE id = p_record AND user_id = auth.uid()) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patient_shop_links WHERE patient_id = auth.uid() AND business_id = p_business AND status = 'active') THEN
    RAISE EXCEPTION 'not_joined';
  END IF;
  UPDATE public.patient_record_shares SET revoked_at = now()
  WHERE record_id = p_record AND business_id = p_business AND revoked_at IS NULL AND expires_at > now();
  INSERT INTO public.patient_record_shares(record_id, patient_id, business_id, expires_at)
  VALUES (p_record, auth.uid(), p_business, now() + make_interval(days => p_days)) RETURNING id INTO sid;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'patient_record_share', sid, 'shared', jsonb_build_object('days', p_days));
  RETURN sid;
END $$;

-- Patient: stop sharing now.
CREATE OR REPLACE FUNCTION public.revoke_record_share(p_share uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE biz uuid;
BEGIN
  UPDATE public.patient_record_shares SET revoked_at = now()
  WHERE id = p_share AND patient_id = auth.uid() AND revoked_at IS NULL RETURNING business_id INTO biz;
  IF biz IS NULL THEN RAISE EXCEPTION 'not_allowed'; END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), biz, 'patient_record_share', p_share, 'revoked', '{}'::jsonb);
END $$;

-- Patient: own shares (live and recent), with shop names and view counts.
CREATE OR REPLACE FUNCTION public.list_my_record_shares()
RETURNS TABLE(id uuid, record_id uuid, business_id uuid, shop_name text, expires_at timestamptz, live boolean,
  view_count integer, last_viewed_at timestamptz, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.record_id, s.business_id, b.legal_name, s.expires_at, public.share_is_live(s), s.view_count, s.last_viewed_at, s.created_at
  FROM public.patient_record_shares s JOIN public.businesses b ON b.id = s.business_id
  WHERE s.patient_id = auth.uid() AND s.created_at > now() - interval '30 days'
  ORDER BY s.created_at DESC;
$$;

-- Shop member: records currently shared with the shop (live shares only).
CREATE OR REPLACE FUNCTION public.list_shop_shared_records(p_business uuid)
RETURNS TABLE(share_id uuid, title text, kind text, record_date date, patient_name text, expires_at timestamptz, view_count integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_business_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
  SELECT s.id, r.title, r.kind, r.record_date, coalesce(pr.full_name, ''), s.expires_at, s.view_count
  FROM public.patient_record_shares s
  JOIN public.patient_records r ON r.id = s.record_id
  LEFT JOIN public.profiles pr ON pr.user_id = s.patient_id
  WHERE s.business_id = p_business AND public.share_is_live(s)
  ORDER BY s.created_at DESC;
END $$;

-- Shop member: open a live share. Records the view (count + audit + 2-minute read window for this person)
-- and returns the storage path; the app then creates a 60-second signed URL.
CREATE OR REPLACE FUNCTION public.open_shared_record(p_share uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.patient_record_shares; path text;
BEGIN
  SELECT * INTO s FROM public.patient_record_shares WHERE id = p_share FOR UPDATE;
  IF s.id IS NULL OR auth.uid() IS NULL OR NOT public.is_business_member(s.business_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF NOT public.share_is_live(s) THEN RAISE EXCEPTION 'share_ended'; END IF;
  SELECT file_path INTO path FROM public.patient_records WHERE id = s.record_id;
  UPDATE public.patient_record_shares SET view_count = view_count + 1, last_viewed_at = now() WHERE id = p_share;
  INSERT INTO public.patient_record_share_opens(share_id, viewer_id) VALUES (p_share, auth.uid());
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), s.business_id, 'patient_record_share', p_share, 'viewed', '{}'::jsonb);
  RETURN path;
END $$;

-- Leaving a shop ends every share with it.
CREATE OR REPLACE FUNCTION public.revoke_shares_on_leave() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'left' AND OLD.status = 'active' THEN
    UPDATE public.patient_record_shares SET revoked_at = now()
    WHERE patient_id = NEW.patient_id AND business_id = NEW.business_id AND revoked_at IS NULL;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER patient_shop_links_revoke_shares AFTER UPDATE OF status ON public.patient_shop_links
  FOR EACH ROW EXECUTE FUNCTION public.revoke_shares_on_leave();

REVOKE ALL ON FUNCTION public.share_record(uuid, uuid, integer, boolean), public.revoke_record_share(uuid),
  public.list_my_record_shares(), public.list_shop_shared_records(uuid), public.open_shared_record(uuid),
  public.revoke_shares_on_leave() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.share_record(uuid, uuid, integer, boolean), public.revoke_record_share(uuid),
  public.list_my_record_shares(), public.list_shop_shared_records(uuid), public.open_shared_record(uuid) TO authenticated;
