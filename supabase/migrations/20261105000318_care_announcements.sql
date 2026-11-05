-- Doctor / hospital announcements to patients (StockEasy AI brief, owner approval 5 Nov 2026).
-- New objects only. Free OPD, health camps, vaccination, seasonal and awareness notices, and emergency
-- declarations. Only an owner/admin of a clinic (doctor) or hospital workspace can publish or withdraw,
-- through audited SECURITY DEFINER RPCs; the table has no direct write grants. Signed-in users read
-- published notices that have not ended; members of the publishing workspace also see their withdrawn
-- and ended ones. Notices carry no patient data. Emergency declarations are marked, dated, and last at
-- most 7 days; other notices at most 90 days. Nothing is deleted: withdrawing keeps the history.

CREATE TABLE public.care_announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('free_opd', 'health_camp', 'vaccination', 'seasonal', 'awareness', 'emergency')),
  title text NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
  body text NOT NULL CHECK (length(body) BETWEEN 3 AND 1000),
  town text CHECK (length(town) <= 80),
  contact_phone text CHECK (contact_phone ~ '^\+?[0-9 \-]{3,20}$'),
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'withdrawn')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz,
  withdrawn_by uuid,
  CHECK (ends_on >= starts_on),
  CHECK (ends_on - starts_on <= CASE WHEN kind = 'emergency' THEN 7 ELSE 90 END),
  CHECK ((status = 'withdrawn') = (withdrawn_at IS NOT NULL AND withdrawn_by IS NOT NULL))
);
CREATE INDEX care_announcements_live_idx ON public.care_announcements (ends_on, starts_on) WHERE status = 'published';
CREATE INDEX care_announcements_business_idx ON public.care_announcements (business_id, created_at DESC);
ALTER TABLE public.care_announcements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.care_announcements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.care_announcements TO authenticated;
GRANT ALL ON public.care_announcements TO service_role;
CREATE POLICY care_announcements_read ON public.care_announcements FOR SELECT TO authenticated
  USING ((status = 'published' AND ends_on >= current_date) OR public.is_business_member(business_id));

-- Publisher's workspace must be a clinic (doctor) or hospital and the caller its owner/admin.
CREATE OR REPLACE FUNCTION public.can_publish_announcements(p_business uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = p_business AND b.kind IN ('clinic', 'hospital'))
    AND public.is_business_admin(p_business);
$$;

CREATE OR REPLACE FUNCTION public.publish_care_announcement(p_business uuid, p_kind text, p_title text, p_body text,
  p_town text, p_phone text, p_starts_on date, p_ends_on date) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE aid uuid; max_days int := CASE WHEN p_kind = 'emergency' THEN 7 ELSE 90 END;
  ti text := btrim(coalesce(p_title, '')); bo text := btrim(coalesce(p_body, ''));
  tw text := nullif(btrim(coalesce(p_town, '')), ''); ph text := nullif(btrim(coalesce(p_phone, '')), '');
BEGIN
  IF NOT public.can_publish_announcements(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('free_opd', 'health_camp', 'vaccination', 'seasonal', 'awareness', 'emergency') THEN RAISE EXCEPTION 'bad_kind'; END IF;
  IF length(ti) NOT BETWEEN 3 AND 120 OR length(bo) NOT BETWEEN 3 AND 1000 THEN RAISE EXCEPTION 'bad_text'; END IF;
  IF length(coalesce(tw, '')) > 80 THEN RAISE EXCEPTION 'bad_text'; END IF;
  IF ph IS NOT NULL AND ph !~ '^\+?[0-9 \-]{3,20}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
  IF p_starts_on IS NULL OR p_ends_on IS NULL OR p_ends_on < p_starts_on OR p_ends_on < current_date
     OR p_starts_on > current_date + 365 THEN RAISE EXCEPTION 'bad_dates'; END IF;
  IF p_ends_on - p_starts_on > max_days THEN RAISE EXCEPTION 'too_long'; END IF;
  INSERT INTO public.care_announcements(business_id, kind, title, body, town, contact_phone, starts_on, ends_on, created_by)
  VALUES (p_business, p_kind, ti, bo, tw, ph, p_starts_on, p_ends_on, auth.uid())
  RETURNING id INTO aid;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), p_business, 'care_announcement', aid, 'published', jsonb_build_object('kind', p_kind));
  RETURN aid;
END $$;

CREATE OR REPLACE FUNCTION public.withdraw_care_announcement(p_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.care_announcements;
BEGIN
  SELECT * INTO r FROM public.care_announcements WHERE id = p_id FOR UPDATE;
  IF r.id IS NULL OR NOT public.can_publish_announcements(r.business_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF r.status = 'withdrawn' THEN RETURN; END IF;
  UPDATE public.care_announcements SET status = 'withdrawn', withdrawn_at = now(), withdrawn_by = auth.uid() WHERE id = p_id;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), r.business_id, 'care_announcement', p_id, 'withdrawn', jsonb_build_object('kind', r.kind));
END $$;

-- Publisher name for display: only for published, current notices (businesses RLS hides other workspaces).
CREATE OR REPLACE FUNCTION public.list_care_announcements() RETURNS TABLE (
  id uuid, business_id uuid, publisher text, publisher_kind text, kind text, title text, body text, town text,
  contact_phone text, starts_on date, ends_on date, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT a.id, a.business_id, b.legal_name, b.kind, a.kind, a.title, a.body, a.town, a.contact_phone, a.starts_on, a.ends_on, a.created_at
  FROM public.care_announcements a JOIN public.businesses b ON b.id = a.business_id
  WHERE auth.uid() IS NOT NULL AND a.status = 'published' AND a.ends_on >= current_date
  ORDER BY (a.kind = 'emergency') DESC, a.starts_on, a.created_at DESC
  LIMIT 200;
$$;

REVOKE ALL ON FUNCTION public.can_publish_announcements(uuid),
  public.publish_care_announcement(uuid, text, text, text, text, text, date, date),
  public.withdraw_care_announcement(uuid), public.list_care_announcements() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_publish_announcements(uuid),
  public.publish_care_announcement(uuid, text, text, text, text, text, date, date),
  public.withdraw_care_announcement(uuid), public.list_care_announcements() TO authenticated;
