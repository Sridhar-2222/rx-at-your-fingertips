-- Labs and emergency services directory, maintained by named directory editors (issue #10, Claude-owned module).
-- New objects only. Public can read active listings; only directory editors can write, through audited RPCs.
-- "Verified" means an editor confirmed the listing (for example by phone) and recorded a note; the app shows
-- verifications older than 365 days as "needs recheck".

-- Directory editors are added by the project owner in the Supabase dashboard / SQL editor
-- (service role). There is deliberately no RPC to add editors.
CREATE TABLE public.directory_editors (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.directory_editors ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.directory_editors TO service_role;

CREATE OR REPLACE FUNCTION public.am_directory_editor() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.directory_editors WHERE user_id = auth.uid());
$$;

CREATE TABLE public.care_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('lab', 'emergency', 'ambulance', 'blood_bank', 'pharmacy_24x7')),
  name text NOT NULL CHECK (length(name) BETWEEN 2 AND 120),
  district text NOT NULL CHECK (length(district) BETWEEN 1 AND 80),
  town text NOT NULL CHECK (length(town) BETWEEN 1 AND 80),
  address text CHECK (length(address) <= 300),
  phone text CHECK (phone ~ '^\+?[0-9 \-]{3,20}$'),
  open_24x7 boolean NOT NULL DEFAULT false,
  home_collection boolean NOT NULL DEFAULT false,
  services text CHECK (length(services) <= 500),
  timings text CHECK (length(timings) <= 200),
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'verified')),
  verified_at timestamptz,
  verified_by uuid,
  verified_note text CHECK (length(verified_note) <= 300),
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (verification_status = 'unverified' OR (verified_at IS NOT NULL AND verified_by IS NOT NULL AND verified_note IS NOT NULL))
);
CREATE INDEX care_listings_kind_idx ON public.care_listings (kind, district, name) WHERE active;
ALTER TABLE public.care_listings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.care_listings TO anon, authenticated;
GRANT ALL ON public.care_listings TO service_role;
CREATE POLICY care_listings_public_read ON public.care_listings FOR SELECT TO anon, authenticated
  USING (active OR public.am_directory_editor());

-- Editor: add (p_id null) or edit a listing. Any edit of name/phone/address resets verification.
CREATE OR REPLACE FUNCTION public.save_care_listing(p_id uuid, p_kind text, p_name text, p_district text, p_town text,
  p_address text, p_phone text, p_open_24x7 boolean, p_home_collection boolean, p_services text, p_timings text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.care_listings; lid uuid; reset_verify boolean := false;
  nm text := btrim(coalesce(p_name, '')); ds text := btrim(coalesce(p_district, '')); tw text := btrim(coalesce(p_town, ''));
  ad text := nullif(btrim(coalesce(p_address, '')), ''); ph text := nullif(btrim(coalesce(p_phone, '')), '');
BEGIN
  IF NOT public.am_directory_editor() THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_kind NOT IN ('lab', 'emergency', 'ambulance', 'blood_bank', 'pharmacy_24x7') THEN RAISE EXCEPTION 'bad_kind'; END IF;
  IF length(nm) NOT BETWEEN 2 AND 120 OR length(ds) NOT BETWEEN 1 AND 80 OR length(tw) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF ph IS NOT NULL AND ph !~ '^\+?[0-9 \-]{3,20}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
  IF length(coalesce(ad, '')) > 300 OR length(coalesce(p_services, '')) > 500 OR length(coalesce(p_timings, '')) > 200 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.care_listings(kind, name, district, town, address, phone, open_24x7, home_collection, services, timings, created_by)
    VALUES (p_kind, nm, ds, tw, ad, ph, coalesce(p_open_24x7, false), coalesce(p_home_collection, false),
      nullif(btrim(coalesce(p_services, '')), ''), nullif(btrim(coalesce(p_timings, '')), ''), auth.uid())
    RETURNING id INTO lid;
    INSERT INTO public.audit_logs(actor_id, entity_type, entity_id, action, details)
    VALUES (auth.uid(), 'care_listing', lid::text, 'created', jsonb_build_object('kind', p_kind));
    RETURN lid;
  END IF;
  SELECT * INTO r FROM public.care_listings WHERE id = p_id FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  reset_verify := r.name IS DISTINCT FROM nm OR r.phone IS DISTINCT FROM ph OR r.address IS DISTINCT FROM ad
    OR r.town IS DISTINCT FROM tw OR r.district IS DISTINCT FROM ds OR r.kind IS DISTINCT FROM p_kind;
  UPDATE public.care_listings SET kind = p_kind, name = nm, district = ds, town = tw, address = ad, phone = ph,
    open_24x7 = coalesce(p_open_24x7, false), home_collection = coalesce(p_home_collection, false),
    services = nullif(btrim(coalesce(p_services, '')), ''), timings = nullif(btrim(coalesce(p_timings, '')), ''),
    verification_status = CASE WHEN reset_verify THEN 'unverified' ELSE verification_status END,
    verified_at = CASE WHEN reset_verify THEN NULL ELSE verified_at END,
    verified_by = CASE WHEN reset_verify THEN NULL ELSE verified_by END,
    verified_note = CASE WHEN reset_verify THEN NULL ELSE verified_note END,
    updated_at = now()
  WHERE id = p_id;
  INSERT INTO public.audit_logs(actor_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), 'care_listing', p_id::text, 'updated', jsonb_build_object('verification_reset', reset_verify));
  RETURN p_id;
END $$;

-- Editor: mark verified (note required, e.g. "Called 29 Oct, confirmed 24x7 and phone") or back to unverified.
CREATE OR REPLACE FUNCTION public.set_care_listing_verified(p_id uuid, p_verified boolean, p_note text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE note text := btrim(coalesce(p_note, ''));
BEGIN
  IF NOT public.am_directory_editor() THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_verified AND length(note) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'note_required'; END IF;
  UPDATE public.care_listings SET
    verification_status = CASE WHEN p_verified THEN 'verified' ELSE 'unverified' END,
    verified_at = CASE WHEN p_verified THEN now() END,
    verified_by = CASE WHEN p_verified THEN auth.uid() END,
    verified_note = CASE WHEN p_verified THEN note END,
    updated_at = now()
  WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  INSERT INTO public.audit_logs(actor_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), 'care_listing', p_id::text, CASE WHEN p_verified THEN 'verified' ELSE 'unverified' END, '{}'::jsonb);
END $$;

-- Editor: hide or show a listing (listings are never deleted, so history stays).
CREATE OR REPLACE FUNCTION public.set_care_listing_active(p_id uuid, p_active boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.am_directory_editor() THEN RAISE EXCEPTION 'not_allowed'; END IF;
  UPDATE public.care_listings SET active = p_active, updated_at = now() WHERE id = p_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'not_found'; END IF;
  INSERT INTO public.audit_logs(actor_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), 'care_listing', p_id::text, CASE WHEN p_active THEN 'shown' ELSE 'hidden' END, '{}'::jsonb);
END $$;

REVOKE ALL ON FUNCTION public.am_directory_editor(),
  public.save_care_listing(uuid, text, text, text, text, text, text, boolean, boolean, text, text),
  public.set_care_listing_verified(uuid, boolean, text), public.set_care_listing_active(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.am_directory_editor() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.save_care_listing(uuid, text, text, text, text, text, text, boolean, boolean, text, text),
  public.set_care_listing_verified(uuid, boolean, text), public.set_care_listing_active(uuid, boolean) TO authenticated;
