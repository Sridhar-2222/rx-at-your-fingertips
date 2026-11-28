-- Fingertip Vault, Business vault: Catalog (owner, 9 Nov 2026: "catalog upload ... video upload ... for business exposure
-- to customer"; step 2). Any business (street vendor to big company) lists items with a price, a photo and a short
-- video (or a YouTube / Instagram link). Customers who JOINED the business with consent see the catalog and order
-- from it (Orders & Quotes). Nobody else sees it.
--   * Table customer_vault.catalog_items: read-only to clients; members of the business and its joined customers
--     can read (can_view_catalog). Changes only through save_catalog_item / delete_catalog_item.
--   * Files: NEW private bucket catalog-media (photos and short videos, 20 MB each) at <business_id>/<uuid>.<ext>.
--     Members upload and delete; members and joined customers read (signed links). Other buckets are not changed.
--   * At most 500 items per business. Money in paise.
-- Additive: one table, one bucket, functions and storage rules; nothing existing changes.

CREATE TABLE IF NOT EXISTS customer_vault.catalog_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES customer_vault.businesses(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  price_paise bigint CHECK (price_paise IS NULL OR price_paise BETWEEN 0 AND 1000000000),
  unit text CHECK (unit IS NULL OR char_length(unit) BETWEEN 1 AND 20),
  description text CHECK (description IS NULL OR char_length(description) <= 500),
  photo_path text CHECK (photo_path IS NULL OR (photo_path LIKE business_id::text || '/%'
    AND photo_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$')),
  video_path text CHECK (video_path IS NULL OR (video_path LIKE business_id::text || '/%'
    AND video_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(mp4|webm|mov|3gp)$')),
  video_url text CHECK (video_url IS NULL OR (char_length(video_url) <= 500 AND video_url ~* '^https://[^[:space:]]+$')),
  in_stock boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS catalog_items_business_idx ON customer_vault.catalog_items (business_id, updated_at DESC);

-- Who may see a business's catalog: its members, and customers whose link to it is active.
CREATE OR REPLACE FUNCTION customer_vault.can_view_catalog(p_business uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  SELECT auth.uid() IS NOT NULL AND (customer_vault.is_member(p_business) OR EXISTS (
    SELECT 1 FROM customer_vault.customer_links WHERE business_id = p_business AND customer_id = auth.uid() AND status = 'active'));
$$;

ALTER TABLE customer_vault.catalog_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON customer_vault.catalog_items FROM anon, authenticated;
GRANT SELECT ON customer_vault.catalog_items TO authenticated;
CREATE POLICY catalog_items_read ON customer_vault.catalog_items FOR SELECT TO authenticated
  USING (customer_vault.can_view_catalog(business_id));

-- Storage names: <business uuid>/<uuid>.<photo or video extension>.
CREATE OR REPLACE FUNCTION customer_vault.catalog_file_business(p_name text) RETURNS uuid
LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN p_name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|mp4|webm|mov|3gp)$'
    THEN split_part(p_name, '/', 1)::uuid END;
$$;
CREATE OR REPLACE FUNCTION customer_vault.catalog_file_member(p_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  SELECT coalesce(customer_vault.is_member(customer_vault.catalog_file_business(p_name)), false);
$$;
CREATE OR REPLACE FUNCTION customer_vault.catalog_file_viewable(p_name text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
  SELECT coalesce(customer_vault.can_view_catalog(customer_vault.catalog_file_business(p_name)), false);
$$;

INSERT INTO storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
VALUES ('catalog-media', 'catalog-media', false, 20971520,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm', 'video/quicktime', 'video/3gpp'])
ON CONFLICT (id) DO NOTHING;
DROP POLICY IF EXISTS catalog_media_upload ON storage.objects;
DROP POLICY IF EXISTS catalog_media_read ON storage.objects;
DROP POLICY IF EXISTS catalog_media_delete ON storage.objects;
CREATE POLICY catalog_media_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'catalog-media' AND customer_vault.catalog_file_member(name));
CREATE POLICY catalog_media_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'catalog-media' AND customer_vault.catalog_file_viewable(name));
CREATE POLICY catalog_media_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'catalog-media' AND customer_vault.catalog_file_member(name));

-- Member: add (p_id NULL) or change an item. Returns the item id.
CREATE OR REPLACE FUNCTION customer_vault.save_catalog_item(p_business uuid, p_id uuid, p_name text, p_price_paise bigint,
  p_unit text, p_description text, p_photo_path text, p_video_path text, p_video_url text, p_in_stock boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE i uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT customer_vault.is_member(p_business) THEN RAISE EXCEPTION 'not_allowed'; END IF;
  IF char_length(btrim(coalesce(p_name, ''))) NOT BETWEEN 1 AND 120 THEN RAISE EXCEPTION 'bad_name'; END IF;
  IF p_price_paise IS NOT NULL AND (p_price_paise < 0 OR p_price_paise > 1000000000) THEN RAISE EXCEPTION 'bad_price'; END IF;
  IF p_video_url IS NOT NULL AND btrim(p_video_url) <> '' AND btrim(p_video_url) !~* '^https://[^[:space:]]+$' THEN RAISE EXCEPTION 'bad_link'; END IF;
  IF p_id IS NULL THEN
    IF (SELECT count(*) FROM customer_vault.catalog_items WHERE business_id = p_business) >= 500 THEN RAISE EXCEPTION 'too_many_items'; END IF;
    INSERT INTO customer_vault.catalog_items(business_id, name, price_paise, unit, description, photo_path, video_path, video_url, in_stock, created_by)
    VALUES (p_business, btrim(p_name), p_price_paise, nullif(btrim(coalesce(p_unit, '')), ''), nullif(btrim(coalesce(p_description, '')), ''),
      nullif(p_photo_path, ''), nullif(p_video_path, ''), nullif(btrim(coalesce(p_video_url, '')), ''), coalesce(p_in_stock, true), auth.uid())
    RETURNING id INTO i;
  ELSE
    UPDATE customer_vault.catalog_items SET name = btrim(p_name), price_paise = p_price_paise, unit = nullif(btrim(coalesce(p_unit, '')), ''),
      description = nullif(btrim(coalesce(p_description, '')), ''), photo_path = nullif(p_photo_path, ''), video_path = nullif(p_video_path, ''),
      video_url = nullif(btrim(coalesce(p_video_url, '')), ''), in_stock = coalesce(p_in_stock, true), updated_at = now()
    WHERE id = p_id AND business_id = p_business
    RETURNING id INTO i;
    IF i IS NULL THEN RAISE EXCEPTION 'not_found'; END IF;
  END IF;
  RETURN i;
END $$;

-- Owner or admin: remove an item. Returns its file names so the app can remove the files too.
CREATE OR REPLACE FUNCTION customer_vault.delete_catalog_item(p_id uuid) RETURNS text[]
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE r customer_vault.catalog_items;
BEGIN
  SELECT * INTO r FROM customer_vault.catalog_items WHERE id = p_id;
  IF r.id IS NULL OR coalesce(customer_vault.member_role(r.business_id), '') NOT IN ('owner', 'admin') THEN RAISE EXCEPTION 'not_allowed'; END IF;
  DELETE FROM customer_vault.catalog_items WHERE id = p_id;
  RETURN array_remove(ARRAY[r.photo_path, r.video_path], NULL);
END $$;

REVOKE ALL ON FUNCTION customer_vault.catalog_file_business(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION customer_vault.can_view_catalog(uuid), customer_vault.catalog_file_member(text), customer_vault.catalog_file_viewable(text),
  customer_vault.save_catalog_item(uuid, uuid, text, bigint, text, text, text, text, text, boolean), customer_vault.delete_catalog_item(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION customer_vault.can_view_catalog(uuid), customer_vault.catalog_file_member(text), customer_vault.catalog_file_viewable(text),
  customer_vault.save_catalog_item(uuid, uuid, text, bigint, text, text, text, text, text, boolean), customer_vault.delete_catalog_item(uuid) TO authenticated;
