-- Platform: storage upload restrictions and doctor/hospital profile verification (issue #8).

-- 1. Upload restrictions. Every private bucket had allowed_mime_types = NULL (any file type). Limit each bucket
--    to exactly the types the app already accepts and checks; size limits are unchanged. Existing files stay.
UPDATE storage.buckets SET allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp'] WHERE id = 'bill-files';
UPDATE storage.buckets SET allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif'] WHERE id = 'patient-vault';
UPDATE storage.buckets SET allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp'] WHERE id = 'rx-scans';
UPDATE storage.buckets SET allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/heic','image/heif'] WHERE id = 'shop-photos';
UPDATE storage.buckets SET allowed_mime_types = ARRAY['video/mp4','video/webm'] WHERE id = 'edu-videos';

-- 2. Doctor/hospital verification by directory editors (the role from 20261029152132). The owner's own profile
--    rules are untouched (care_profile_validate still keeps verification_status as the server set it). A
--    verification is a separate record. When the owner changes any listed detail, a new AFTER UPDATE trigger marks
--    it stale at once, so the public only ever sees verifications of the profile as it was checked. The note on
--    how it was checked stays private to editors.
CREATE TABLE public.care_profile_verifications (
  profile_id uuid PRIMARY KEY REFERENCES public.care_profiles(id) ON DELETE CASCADE,
  verified_by uuid NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now(),
  note text NOT NULL CHECK (length(btrim(note)) BETWEEN 5 AND 300),
  stale boolean NOT NULL DEFAULT false
);
ALTER TABLE public.care_profile_verifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY care_verification_public_read ON public.care_profile_verifications FOR SELECT TO anon, authenticated USING (NOT stale);
REVOKE ALL ON public.care_profile_verifications FROM anon, authenticated;
GRANT SELECT (profile_id, verified_at) ON public.care_profile_verifications TO anon, authenticated;   -- not the note

CREATE OR REPLACE FUNCTION public.set_care_profile_verified(p_profile uuid, p_verified boolean, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p record;
BEGIN
  IF NOT public.am_directory_editor() THEN RAISE EXCEPTION 'not_allowed'; END IF;
  SELECT id, published INTO p FROM public.care_profiles WHERE id = p_profile;
  IF p.id IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  IF p_verified THEN
    IF NOT p.published THEN RAISE EXCEPTION 'not_published'; END IF;
    IF length(btrim(coalesce(p_note, ''))) NOT BETWEEN 5 AND 300 THEN RAISE EXCEPTION 'note_required'; END IF;
    INSERT INTO public.care_profile_verifications(profile_id, verified_by, verified_at, note) VALUES (p_profile, auth.uid(), now(), btrim(p_note))
    ON CONFLICT (profile_id) DO UPDATE SET verified_by = excluded.verified_by, verified_at = excluded.verified_at, note = excluded.note, stale = false;
  ELSE
    DELETE FROM public.care_profile_verifications WHERE profile_id = p_profile;
  END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), NULL, 'care_profile', p_profile, CASE WHEN p_verified THEN 'verify' ELSE 'unverify' END, '{}'::jsonb);
END $$;

-- Editors' review list: every published profile with its verification state (note included).
CREATE OR REPLACE FUNCTION public.list_care_profiles_for_review()
RETURNS TABLE(id uuid, kind text, name text, specialty text, town text, district text, phone text, updated_at timestamptz,
  verified_at timestamptz, note text, current boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.am_directory_editor() THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY SELECT c.id, c.kind, c.name, c.specialty, c.town, c.district, c.phone, c.updated_at, v.verified_at, v.note,
    (v.profile_id IS NOT NULL AND NOT v.stale)
  FROM public.care_profiles c LEFT JOIN public.care_profile_verifications v ON v.profile_id = c.id
  WHERE c.published ORDER BY (v.profile_id IS NULL) DESC, c.updated_at DESC LIMIT 500;
END $$;

-- Any change to what the public sees makes the verification stale (owner edits go through RLS as usual).
CREATE OR REPLACE FUNCTION public.care_profile_mark_stale() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.care_profile_verifications SET stale = true WHERE profile_id = NEW.id AND NOT stale;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.care_profile_mark_stale() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER care_profile_mark_stale_trg AFTER UPDATE ON public.care_profiles FOR EACH ROW
  WHEN (ROW(OLD.kind, OLD.name, OLD.specialty, OLD.town, OLD.district, OLD.phone, OLD.timings, OLD.about, OLD.emergency, OLD.insurance_desk, OLD.lab_pickup)
        IS DISTINCT FROM ROW(NEW.kind, NEW.name, NEW.specialty, NEW.town, NEW.district, NEW.phone, NEW.timings, NEW.about, NEW.emergency, NEW.insurance_desk, NEW.lab_pickup))
  EXECUTE FUNCTION public.care_profile_mark_stale();

REVOKE EXECUTE ON FUNCTION public.set_care_profile_verified(uuid, boolean, text), public.list_care_profiles_for_review() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_care_profile_verified(uuid, boolean, text), public.list_care_profiles_for_review() TO authenticated;
