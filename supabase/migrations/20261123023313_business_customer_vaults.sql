-- Customer vaults opened by a business (owner, 23 Nov 2026: "make a business owner ability to activate a vault for
-- their respective customers"; all three ways). Additive only: new tables, functions and two storage policies.
--
-- A business (owner/admin) opens a private vault for ONE customer and drops files and notes into it (bills, receipts,
-- warranty cards, documents). The customer owns it and sees it in Fingertip Vault → From my shops.
-- Three ways to activate:
--   1. Open by phone: open_biz_vault(business, phone, label) → a PENDING vault + a one-time 8-letter claim code
--      (30 days, stored only as a SHA-256 hash). Phone alone never gives access (phones are not verified here);
--      the customer signs in and claims with the code (claim_biz_vault). Wrong codes: 5 an hour per person.
--   2. Switch on/off for a customer who already joined with consent (customer_links active):
--      start_biz_vault / set_biz_vault. Off = the business can no longer add or see items; the customer keeps all.
--   3. Invite with vault: link_business_with_vault(join code, consent) joins the business AND opens the vault.
-- The customer can stop a vault at any time (end_biz_vault, status 'ended'); after that the business cannot see it
-- and cannot switch it back on until the customer joins or claims again.
-- Who sees what: the customer sees every vault they claimed and all its items, whatever its status. Members of the
-- business see their own business's vaults (not ended) and the items only while pending or active.
-- Files: private bucket customer-vault at bv/<vault>/<uuid>.<ext> (photos and PDF only, bucket limits apply).
-- Health records stay in the patient vault (rule of 20261107174819); these items are shop papers.

CREATE TABLE customer_vault.biz_vaults (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES customer_vault.businesses(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text CHECK (phone IS NULL OR phone ~ '^[6-9][0-9]{9}$'),
  label text NOT NULL DEFAULT '' CHECK (char_length(label) <= 80),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'off', 'ended')),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz,
  ended_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((status = 'pending') = (customer_id IS NULL)),
  CHECK ((status = 'ended') = (ended_at IS NOT NULL))
);
-- One live vault per business and customer; one waiting vault per business and phone.
CREATE UNIQUE INDEX biz_vaults_one_live ON customer_vault.biz_vaults (business_id, customer_id) WHERE customer_id IS NOT NULL AND status <> 'ended';
CREATE UNIQUE INDEX biz_vaults_one_pending_phone ON customer_vault.biz_vaults (business_id, phone) WHERE status = 'pending' AND phone IS NOT NULL;
CREATE INDEX biz_vaults_customer_idx ON customer_vault.biz_vaults (customer_id);
CREATE INDEX biz_vaults_business_idx ON customer_vault.biz_vaults (business_id, status);

-- Claim codes live apart from the vault rows so no client can ever read even the hash.
CREATE TABLE customer_vault.biz_vault_codes (
  vault_id uuid PRIMARY KEY REFERENCES customer_vault.biz_vaults(id) ON DELETE CASCADE,
  code_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE customer_vault.biz_vault_claim_tries (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX biz_vault_claim_tries_idx ON customer_vault.biz_vault_claim_tries (user_id, at);

CREATE TABLE customer_vault.biz_vault_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vault_id uuid NOT NULL REFERENCES customer_vault.biz_vaults(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('file', 'note')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  note text CHECK (note IS NULL OR char_length(note) <= 2000),
  file_path text UNIQUE,
  mime text CHECK (mime IS NULL OR mime IN ('application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif')),
  size_bytes integer CHECK (size_bytes IS NULL OR size_bytes BETWEEN 1 AND 20971520),
  added_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind = 'file') = (file_path IS NOT NULL)),
  CHECK (kind <> 'file' OR (mime IS NOT NULL AND size_bytes IS NOT NULL)),
  CHECK (kind <> 'note' OR char_length(btrim(coalesce(note, ''))) >= 1)
);
CREATE INDEX biz_vault_items_vault_idx ON customer_vault.biz_vault_items (vault_id, created_at DESC);

ALTER TABLE customer_vault.biz_vaults ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_vault.biz_vault_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_vault.biz_vault_claim_tries ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_vault.biz_vault_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON customer_vault.biz_vaults, customer_vault.biz_vault_codes, customer_vault.biz_vault_claim_tries, customer_vault.biz_vault_items FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE customer_vault.biz_vault_claim_tries_id_seq FROM PUBLIC, anon, authenticated;
GRANT SELECT ON customer_vault.biz_vaults, customer_vault.biz_vault_items TO authenticated;

-- ---------- checks used by policies ----------
CREATE OR REPLACE FUNCTION customer_vault.bv_is_manager(p_business uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  SELECT coalesce(customer_vault.member_role(p_business), '') IN ('owner', 'admin');
$$;
-- May the caller add to this vault / see its items as the business? Only while pending or active.
CREATE OR REPLACE FUNCTION customer_vault.bv_business_open(p_vault uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  SELECT EXISTS (SELECT 1 FROM customer_vault.biz_vaults v WHERE v.id = p_vault AND v.status IN ('pending', 'active')
    AND customer_vault.is_member(v.business_id));
$$;
CREATE OR REPLACE FUNCTION customer_vault.bv_is_mine(p_vault uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  SELECT EXISTS (SELECT 1 FROM customer_vault.biz_vaults v WHERE v.id = p_vault AND v.customer_id = auth.uid());
$$;

CREATE POLICY biz_vaults_read ON customer_vault.biz_vaults FOR SELECT TO authenticated
  USING (customer_id = (SELECT auth.uid()) OR (status <> 'ended' AND customer_vault.is_member(business_id)));
CREATE POLICY biz_vault_items_read ON customer_vault.biz_vault_items FOR SELECT TO authenticated
  USING (customer_vault.bv_is_mine(vault_id) OR customer_vault.bv_business_open(vault_id));

-- Files: bv/<vault>/<file>. Upload only by a member while the vault is open; read only through a recorded item.
CREATE OR REPLACE FUNCTION customer_vault.bv_upload_ok(p_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  WITH f AS (SELECT storage.foldername(p_name) AS parts)
  SELECT array_length(parts, 1) = 2 AND parts[1] = 'bv' AND parts[2] ~ '^[0-9a-f-]{36}$'
    AND customer_vault.bv_business_open(parts[2]::uuid) FROM f;
$$;
CREATE POLICY cv_bizvault_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'customer-vault' AND customer_vault.bv_upload_ok(name));
CREATE POLICY cv_bizvault_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'customer-vault' AND (storage.foldername(name))[1] = 'bv' AND EXISTS (
    SELECT 1 FROM customer_vault.biz_vault_items i WHERE i.file_path = storage.objects.name
      AND (customer_vault.bv_is_mine(i.vault_id) OR customer_vault.bv_business_open(i.vault_id))));

-- ---------- codes ----------
-- 8 letters from a strong random source (gen_random_uuid bytes, version bits skipped); 32 symbols, no 0/O/1/I.
CREATE OR REPLACE FUNCTION customer_vault.bv_new_code() RETURNS text LANGUAGE plpgsql VOLATILE SET search_path = customer_vault AS $$
DECLARE b bytea := uuid_send(gen_random_uuid()); idx int[] := ARRAY[0, 1, 2, 3, 4, 5, 10, 11]; r text := ''; i int;
BEGIN
  FOREACH i IN ARRAY idx LOOP r := r || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 32), 1); END LOOP;
  RETURN r;
END $$;
CREATE OR REPLACE FUNCTION customer_vault.bv_hash(p_code text) RETURNS text LANGUAGE sql IMMUTABLE SET search_path = customer_vault AS $$
  SELECT encode(sha256(convert_to(upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')), 'UTF8')), 'hex');
$$;
-- Gives a pending vault a fresh code (the old one stops working) and returns it.
CREATE OR REPLACE FUNCTION customer_vault.bv_set_code(p_vault uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE c text;
BEGIN
  LOOP
    c := customer_vault.bv_new_code();
    BEGIN
      INSERT INTO customer_vault.biz_vault_codes(vault_id, code_hash, expires_at) VALUES (p_vault, customer_vault.bv_hash(c), now() + interval '30 days')
      ON CONFLICT (vault_id) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at;
      RETURN c;
    EXCEPTION WHEN unique_violation THEN NULL; -- same code as another vault: try again
    END;
  END LOOP;
END $$;

-- ---------- 1. open by phone ----------
CREATE OR REPLACE FUNCTION customer_vault.open_biz_vault(p_business uuid, p_phone text, p_label text DEFAULT NULL)
RETURNS TABLE(vault_id uuid, code text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'); v uuid; lbl text := left(btrim(coalesce(p_label, '')), 80);
BEGIN
  IF auth.uid() IS NULL OR NOT customer_vault.bv_is_manager(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF length(ph) = 12 AND ph LIKE '91%' THEN ph := substr(ph, 3); END IF;
  IF ph !~ '^[6-9][0-9]{9}$' THEN RAISE EXCEPTION 'bad_phone'; END IF;
  SELECT id INTO v FROM customer_vault.biz_vaults WHERE business_id = p_business AND phone = ph AND status = 'pending' FOR UPDATE;
  IF v IS NULL THEN
    IF (SELECT count(*) FROM customer_vault.biz_vaults b JOIN customer_vault.biz_vault_codes c ON c.vault_id = b.id
        WHERE b.business_id = p_business AND b.status = 'pending' AND c.expires_at > now()) >= 200 THEN RAISE EXCEPTION 'too_many_waiting'; END IF;
    INSERT INTO customer_vault.biz_vaults(business_id, phone, label, status, created_by) VALUES (p_business, ph, lbl, 'pending', auth.uid()) RETURNING id INTO v;
  ELSIF lbl <> '' THEN
    UPDATE customer_vault.biz_vaults SET label = lbl, updated_at = now() WHERE id = v;
  END IF;
  RETURN QUERY SELECT v, customer_vault.bv_set_code(v);
END $$;

-- A new code for a waiting vault (to send again; the old code stops working).
CREATE OR REPLACE FUNCTION customer_vault.biz_vault_new_code(p_vault uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE b uuid;
BEGIN
  SELECT business_id INTO b FROM customer_vault.biz_vaults WHERE id = p_vault AND status = 'pending' FOR UPDATE;
  IF b IS NULL OR NOT customer_vault.bv_is_manager(b) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN customer_vault.bv_set_code(p_vault);
END $$;

-- The customer claims a waiting vault with its code. Never raises for a wrong code (so the try is counted).
CREATE OR REPLACE FUNCTION customer_vault.claim_biz_vault(p_code text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE uid uuid := auth.uid(); v customer_vault.biz_vaults; live uuid; bname text;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF (SELECT count(*) FROM customer_vault.biz_vault_claim_tries WHERE user_id = uid AND at > now() - interval '1 hour') >= 5 THEN
    RETURN jsonb_build_object('status', 'too_many_tries');
  END IF;
  SELECT b.* INTO v FROM customer_vault.biz_vaults b JOIN customer_vault.biz_vault_codes c ON c.vault_id = b.id
  WHERE c.code_hash = customer_vault.bv_hash(p_code) AND c.expires_at > now() AND b.status = 'pending' FOR UPDATE OF b;
  IF v.id IS NULL THEN
    INSERT INTO customer_vault.biz_vault_claim_tries(user_id) VALUES (uid);
    RETURN jsonb_build_object('status', 'bad_code');
  END IF;
  IF customer_vault.is_member(v.business_id) THEN RETURN jsonb_build_object('status', 'own_business'); END IF;
  SELECT name INTO bname FROM customer_vault.businesses WHERE id = v.business_id;
  DELETE FROM customer_vault.biz_vault_codes WHERE vault_id = v.id;
  SELECT id INTO live FROM customer_vault.biz_vaults WHERE business_id = v.business_id AND customer_id = uid AND status <> 'ended' FOR UPDATE;
  IF live IS NOT NULL THEN
    -- Already has a vault from this shop: move the new papers into it, switch it on, drop the empty waiting one.
    UPDATE customer_vault.biz_vault_items SET vault_id = live WHERE vault_id = v.id;
    UPDATE customer_vault.biz_vaults SET status = 'active', updated_at = now(), phone = coalesce(phone, v.phone) WHERE id = live;
    DELETE FROM customer_vault.biz_vaults WHERE id = v.id;
  ELSE
    UPDATE customer_vault.biz_vaults SET customer_id = uid, status = 'active', claimed_at = now(), updated_at = now() WHERE id = v.id;
    live := v.id;
  END IF;
  PERFORM customer_vault.log_activity(uid, 'biz_vault_claimed', NULL, v.business_id);
  RETURN jsonb_build_object('status', 'ok', 'vault_id', live, 'business_name', bname);
END $$;

-- ---------- 2. switch on / off for a customer who joined ----------
CREATE OR REPLACE FUNCTION customer_vault.start_biz_vault(p_business uuid, p_customer uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE v uuid; consent timestamptz; stopped timestamptz; nm text;
BEGIN
  IF auth.uid() IS NULL OR NOT customer_vault.bv_is_manager(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  SELECT consent_at INTO consent FROM customer_vault.customer_links WHERE business_id = p_business AND customer_id = p_customer AND status = 'active';
  IF consent IS NULL THEN RAISE EXCEPTION 'customer_not_linked'; END IF;
  -- A customer who stopped this shop's vault after joining must join again first.
  SELECT max(ended_at) INTO stopped FROM customer_vault.biz_vaults WHERE business_id = p_business AND customer_id = p_customer AND status = 'ended';
  IF stopped IS NOT NULL AND stopped > consent THEN RAISE EXCEPTION 'customer_stopped'; END IF;
  SELECT id INTO v FROM customer_vault.biz_vaults WHERE business_id = p_business AND customer_id = p_customer AND status <> 'ended' FOR UPDATE;
  IF v IS NULL THEN
    SELECT left(coalesce(display_name, ''), 80) INTO nm FROM customer_vault.customer_profiles WHERE user_id = p_customer;
    INSERT INTO customer_vault.biz_vaults(business_id, customer_id, label, status, created_by, claimed_at)
    VALUES (p_business, p_customer, coalesce(nm, ''), 'active', auth.uid(), now()) RETURNING id INTO v;
  ELSE
    UPDATE customer_vault.biz_vaults SET status = 'active', updated_at = now() WHERE id = v;
  END IF;
  PERFORM customer_vault.log_activity(p_customer, 'biz_vault_on', NULL, p_business);
  RETURN v;
END $$;

CREATE OR REPLACE FUNCTION customer_vault.set_biz_vault(p_vault uuid, p_on boolean) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE v customer_vault.biz_vaults;
BEGIN
  SELECT * INTO v FROM customer_vault.biz_vaults WHERE id = p_vault FOR UPDATE;
  IF v.id IS NULL OR v.status = 'ended' OR NOT customer_vault.bv_is_manager(v.business_id) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF v.status = 'pending' THEN RAISE EXCEPTION 'still_waiting'; END IF;
  IF p_on IS TRUE THEN RETURN customer_vault.start_biz_vault(v.business_id, v.customer_id)::text; END IF;
  UPDATE customer_vault.biz_vaults SET status = 'off', updated_at = now() WHERE id = p_vault;
  PERFORM customer_vault.log_activity(v.customer_id, 'biz_vault_off', NULL, v.business_id);
  RETURN 'off';
END $$;

-- ---------- 3. invite with vault ----------
CREATE OR REPLACE FUNCTION customer_vault.link_business_with_vault(p_code text, p_consent boolean) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE b uuid; v uuid; nm text;
BEGIN
  b := customer_vault.link_business(p_code, p_consent); -- checks sign-in, consent and code; records the link
  SELECT id INTO v FROM customer_vault.biz_vaults WHERE business_id = b AND customer_id = auth.uid() AND status <> 'ended' FOR UPDATE;
  IF v IS NULL THEN
    SELECT left(coalesce(display_name, ''), 80) INTO nm FROM customer_vault.customer_profiles WHERE user_id = auth.uid();
    INSERT INTO customer_vault.biz_vaults(business_id, customer_id, label, status, created_by, claimed_at)
    VALUES (b, auth.uid(), coalesce(nm, ''), 'active', auth.uid(), now());
  ELSE
    UPDATE customer_vault.biz_vaults SET status = 'active', updated_at = now() WHERE id = v;
  END IF;
  PERFORM customer_vault.log_activity(auth.uid(), 'biz_vault_on', NULL, b);
  RETURN b;
END $$;

-- ---------- the customer stops a shop ----------
CREATE OR REPLACE FUNCTION customer_vault.end_biz_vault(p_vault uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE b uuid;
BEGIN
  UPDATE customer_vault.biz_vaults SET status = 'ended', ended_at = now(), updated_at = now()
  WHERE id = p_vault AND customer_id = auth.uid() AND status <> 'ended' RETURNING business_id INTO b;
  IF b IS NULL THEN RAISE EXCEPTION 'not_allowed'; END IF;
  PERFORM customer_vault.log_activity(auth.uid(), 'biz_vault_stopped', NULL, b);
END $$;

-- ---------- adding papers (any member, only while the vault is open) ----------
CREATE OR REPLACE FUNCTION customer_vault.add_biz_vault_note(p_vault uuid, p_title text, p_note text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE i uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT customer_vault.bv_business_open(p_vault) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  INSERT INTO customer_vault.biz_vault_items(vault_id, kind, title, note, added_by)
  VALUES (p_vault, 'note', left(btrim(coalesce(nullif(btrim(p_title), ''), left(btrim(p_note), 60))), 120), btrim(p_note), auth.uid()) RETURNING id INTO i;
  UPDATE customer_vault.biz_vaults SET updated_at = now() WHERE id = p_vault;
  RETURN i;
END $$;

CREATE OR REPLACE FUNCTION customer_vault.add_biz_vault_file(p_vault uuid, p_title text, p_file_path text, p_mime text, p_size integer) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE i uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT customer_vault.bv_business_open(p_vault) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF p_file_path IS NULL OR p_file_path NOT LIKE 'bv/' || p_vault::text || '/%' OR array_length(storage.foldername(p_file_path), 1) <> 2
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'customer-vault' AND o.name = p_file_path)
    THEN RAISE EXCEPTION 'bad_file'; END IF;
  INSERT INTO customer_vault.biz_vault_items(vault_id, kind, title, file_path, mime, size_bytes, added_by)
  VALUES (p_vault, 'file', left(btrim(p_title), 120), p_file_path, p_mime, p_size, auth.uid()) RETURNING id INTO i;
  UPDATE customer_vault.biz_vaults SET updated_at = now() WHERE id = p_vault;
  RETURN i;
END $$;

-- ---------- lists ----------
-- The business's vaults (not ended). Item counts only while the vault is open to the business.
CREATE OR REPLACE FUNCTION customer_vault.list_biz_vaults(p_business uuid)
RETURNS TABLE(id uuid, customer_id uuid, label text, phone text, status text, customer_name text, items bigint,
  code_expires_at timestamptz, created_at timestamptz, updated_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  RETURN QUERY
    SELECT v.id, v.customer_id, v.label, v.phone, v.status, p.display_name,
      CASE WHEN v.status IN ('pending', 'active') THEN (SELECT count(*) FROM customer_vault.biz_vault_items i WHERE i.vault_id = v.id) END,
      c.expires_at, v.created_at, v.updated_at
    FROM customer_vault.biz_vaults v
    LEFT JOIN customer_vault.customer_profiles p ON p.user_id = v.customer_id
    LEFT JOIN customer_vault.biz_vault_codes c ON c.vault_id = v.id
    WHERE v.business_id = p_business AND v.status <> 'ended'
    ORDER BY v.updated_at DESC
    LIMIT 1000;
END $$;

-- The customer's vaults from shops, with the shop's name and logo (claiming by code does not join the shop, so
-- the businesses table is not readable for these by itself).
CREATE OR REPLACE FUNCTION customer_vault.my_biz_vaults()
RETURNS TABLE(id uuid, business_id uuid, business_name text, logo text, status text, items bigint, updated_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  RETURN QUERY
    SELECT v.id, v.business_id, b.name, b.logo, v.status, (SELECT count(*) FROM customer_vault.biz_vault_items i WHERE i.vault_id = v.id), v.updated_at
    FROM customer_vault.biz_vaults v JOIN customer_vault.businesses b ON b.id = v.business_id
    WHERE v.customer_id = auth.uid()
    ORDER BY v.updated_at DESC;
END $$;

REVOKE ALL ON FUNCTION customer_vault.bv_is_manager(uuid), customer_vault.bv_business_open(uuid), customer_vault.bv_is_mine(uuid),
  customer_vault.bv_upload_ok(text), customer_vault.bv_new_code(), customer_vault.bv_hash(text), customer_vault.bv_set_code(uuid),
  customer_vault.open_biz_vault(uuid, text, text), customer_vault.biz_vault_new_code(uuid), customer_vault.claim_biz_vault(text),
  customer_vault.start_biz_vault(uuid, uuid), customer_vault.set_biz_vault(uuid, boolean), customer_vault.link_business_with_vault(text, boolean),
  customer_vault.end_biz_vault(uuid), customer_vault.add_biz_vault_note(uuid, text, text),
  customer_vault.add_biz_vault_file(uuid, text, text, text, integer), customer_vault.list_biz_vaults(uuid), customer_vault.my_biz_vaults()
  FROM PUBLIC, anon;
-- Policy helpers must be callable by signed-in users (RLS runs as them); code helpers stay internal.
REVOKE ALL ON FUNCTION customer_vault.bv_new_code(), customer_vault.bv_hash(text), customer_vault.bv_set_code(uuid) FROM authenticated;
GRANT EXECUTE ON FUNCTION customer_vault.bv_is_manager(uuid), customer_vault.bv_business_open(uuid), customer_vault.bv_is_mine(uuid),
  customer_vault.bv_upload_ok(text), customer_vault.open_biz_vault(uuid, text, text), customer_vault.biz_vault_new_code(uuid),
  customer_vault.claim_biz_vault(text), customer_vault.start_biz_vault(uuid, uuid), customer_vault.set_biz_vault(uuid, boolean),
  customer_vault.link_business_with_vault(text, boolean), customer_vault.end_biz_vault(uuid), customer_vault.add_biz_vault_note(uuid, text, text),
  customer_vault.add_biz_vault_file(uuid, text, text, text, integer), customer_vault.list_biz_vaults(uuid), customer_vault.my_biz_vaults()
  TO authenticated;
