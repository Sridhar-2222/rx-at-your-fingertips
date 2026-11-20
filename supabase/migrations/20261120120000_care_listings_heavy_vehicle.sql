-- Transport page (owner, 20 Nov 2026: "a transport page where autos, heavy vehicles and hospital emergency numbers
-- are part"; "rural autos"). Additive: listing kind 'heavy_vehicle' (goods / tractor / lorry). Village autos stay
-- kind 'transport' with route in services and times in timings. Same editor-only writes and audit.
alter table public.care_listings drop constraint care_listings_kind_check;
alter table public.care_listings add constraint care_listings_kind_check
  check (kind in ('lab', 'emergency', 'ambulance', 'blood_bank', 'pharmacy_24x7', 'transport', 'heavy_vehicle'));
CREATE OR REPLACE FUNCTION public.save_care_listing(p_id uuid, p_kind text, p_name text, p_district text, p_town text,
  p_address text, p_phone text, p_open_24x7 boolean, p_home_collection boolean, p_services text, p_timings text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.care_listings; lid uuid; reset_verify boolean := false;
  nm text := btrim(coalesce(p_name, '')); ds text := btrim(coalesce(p_district, '')); tw text := btrim(coalesce(p_town, ''));
  ad text := nullif(btrim(coalesce(p_address, '')), ''); ph text := nullif(btrim(coalesce(p_phone, '')), '');
BEGIN
  IF NOT public.am_directory_editor() THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_kind NOT IN ('lab', 'emergency', 'ambulance', 'blood_bank', 'pharmacy_24x7', 'transport', 'heavy_vehicle') THEN RAISE EXCEPTION 'bad_kind'; END IF;
  IF length(nm) NOT BETWEEN 2 AND 120 OR length(ds) NOT BETWEEN 1 AND 80 OR length(tw) NOT BETWEEN 1 AND 80 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF ph IS NOT NULL AND ph !~ '^\+?[0-9 \-]{3,20}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
  IF length(coalesce(ad, '')) > 300 OR length(coalesce(p_services, '')) > 500 OR length(coalesce(p_timings, '')) > 200 THEN RAISE EXCEPTION 'text_too_long'; END IF;
  IF p_id IS NULL THEN
    INSERT INTO public.care_listings(kind, name, district, town, address, phone, open_24x7, home_collection, services, timings, created_by)
    VALUES (p_kind, nm, ds, tw, ad, ph, coalesce(p_open_24x7, false), coalesce(p_home_collection, false),
      nullif(btrim(coalesce(p_services, '')), ''), nullif(btrim(coalesce(p_timings, '')), ''), auth.uid())
    RETURNING id INTO lid;
    INSERT INTO public.audit_logs(actor_id, entity_type, entity_id, action, details)
    VALUES (auth.uid(), 'care_listing', lid, 'created', jsonb_build_object('kind', p_kind));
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
  VALUES (auth.uid(), 'care_listing', p_id, 'updated', jsonb_build_object('verification_reset', reset_verify));
  RETURN p_id;
END $$;
