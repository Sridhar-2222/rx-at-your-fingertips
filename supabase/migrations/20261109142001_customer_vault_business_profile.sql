-- Universal Business & Customer apps, step 1 (owner, 9 Nov 2026): every seller from a roadside vendor to a
-- multi-million builder uses ONE Business app; buyers use the Customer app. This adds to the live Vault
-- (schema customer_vault) only what step 1 needs; everything else (create_business, join codes, link_business with
-- consent, unlink, members and roles) already exists and is reused.
--  * businesses: tags (what it sells), a tiny logo (data URL, at most 8 000 characters so lakhs of businesses stay
--    small; files and photos stay on people's phones), phone, area.
--  * set_business_profile: owner/admin only.
--  * preview_business(code): what a person sees before agreeing to join (name, logo, tags, area). Signed-in only.
--  * customer_profiles: the name and phone a customer chooses to show; visible only to businesses they joined
--    (active link), never to others.
--  * business_customers(business): the business's customer list (members only).
-- Additive only: no existing column, policy or function changes.

ALTER TABLE customer_vault.businesses
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS logo text,
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS area text;
ALTER TABLE customer_vault.businesses
  ADD CONSTRAINT businesses_tags_ok CHECK (cardinality(tags) <= 8 AND array_position(tags, NULL) IS NULL),
  ADD CONSTRAINT businesses_logo_ok CHECK (logo IS NULL OR (length(logo) <= 8000 AND logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$')),
  ADD CONSTRAINT businesses_phone_ok CHECK (phone IS NULL OR phone ~ '^\+?[0-9 ]{6,16}$'),
  ADD CONSTRAINT businesses_area_ok CHECK (area IS NULL OR length(area) <= 80);
CREATE INDEX IF NOT EXISTS businesses_tags_idx ON customer_vault.businesses USING gin (tags);

-- Owner/admin sets the business's name and profile. Tags: trimmed, at most 30 characters each, no repeats, max 8.
CREATE OR REPLACE FUNCTION customer_vault.set_business_profile(p_business uuid, p_name text, p_tags text[], p_logo text, p_phone text, p_area text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE clean text[];
BEGIN
  IF auth.uid() IS NULL OR coalesce(customer_vault.member_role(p_business), '') NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF length(btrim(coalesce(p_name, ''))) NOT BETWEEN 2 AND 120 THEN RAISE EXCEPTION 'bad_name'; END IF;
  SELECT coalesce(array_agg(t ORDER BY first_at), '{}') INTO clean FROM (
    SELECT (array_agg(left(btrim(x), 30) ORDER BY ord))[1] AS t, min(ord) AS first_at
    FROM unnest(coalesce(p_tags, '{}')) WITH ORDINALITY AS u(x, ord)
    WHERE btrim(coalesce(x, '')) <> '' GROUP BY lower(left(btrim(x), 30))) s;
  IF cardinality(clean) > 8 THEN RAISE EXCEPTION 'too_many_tags'; END IF;
  UPDATE customer_vault.businesses
     SET name = btrim(p_name), tags = clean, logo = nullif(btrim(coalesce(p_logo, '')), ''),
         phone = nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9+ ]', '', 'g'), ''), area = nullif(left(btrim(coalesce(p_area, '')), 80), '')
   WHERE id = p_business;
END $$;

-- What a signed-in person sees before agreeing to join a business by its code.
CREATE OR REPLACE FUNCTION customer_vault.preview_business(p_code text)
RETURNS TABLE(business_id uuid, business_name text, logo text, tags text[], area text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  SELECT id, name, logo, tags, area FROM customer_vault.businesses
  WHERE auth.uid() IS NOT NULL AND join_code = upper(btrim(p_code));
$$;

CREATE TABLE IF NOT EXISTS customer_vault.customer_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 80),
  phone text CHECK (phone IS NULL OR phone ~ '^\+?[0-9 ]{6,16}$'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE customer_vault.customer_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON customer_vault.customer_profiles FROM anon, authenticated;
GRANT SELECT ON customer_vault.customer_profiles TO authenticated;
-- Your own card, or a card of a customer who joined (active link) a business you are a member of.
CREATE POLICY customer_profiles_read ON customer_vault.customer_profiles FOR SELECT TO authenticated USING (
  user_id = (SELECT auth.uid()) OR EXISTS (
    SELECT 1 FROM customer_vault.customer_links l
    WHERE l.customer_id = customer_profiles.user_id AND l.status = 'active' AND customer_vault.is_member(l.business_id)));

CREATE OR REPLACE FUNCTION customer_vault.set_my_customer_profile(p_name text, p_phone text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  INSERT INTO customer_vault.customer_profiles(user_id, display_name, phone, updated_at)
  VALUES (auth.uid(), btrim(p_name), nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9+ ]', '', 'g'), ''), now())
  ON CONFLICT (user_id) DO UPDATE SET display_name = excluded.display_name, phone = excluded.phone, updated_at = now();
END $$;

-- A business's customers (members only). Name and phone only when the customer has a card.
CREATE OR REPLACE FUNCTION customer_vault.business_customers(p_business uuid)
RETURNS TABLE(customer_id uuid, display_name text, phone text, status text, joined_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
    SELECT l.customer_id, p.display_name, p.phone, l.status, l.consent_at
    FROM customer_vault.customer_links l LEFT JOIN customer_vault.customer_profiles p ON p.user_id = l.customer_id
    WHERE l.business_id = p_business AND l.status = 'active'
    ORDER BY l.consent_at DESC NULLS LAST;
END $$;

REVOKE ALL ON FUNCTION customer_vault.set_business_profile(uuid, text, text[], text, text, text),
  customer_vault.preview_business(text), customer_vault.set_my_customer_profile(text, text),
  customer_vault.business_customers(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION customer_vault.set_business_profile(uuid, text, text[], text, text, text),
  customer_vault.preview_business(text), customer_vault.set_my_customer_profile(text, text),
  customer_vault.business_customers(uuid) TO authenticated;
