-- Save to Vault (owner, 9 Nov 2026: "Create save to vault from WhatsApp and any app"). A person shares a link or a
-- piece of text from WhatsApp, Instagram, YouTube or any app into the Fingertip Customer app and keeps it with a
-- category and a note, searchable later. Only TEXT is kept here (link, title, note, category, source, date); shared
-- photos, PDFs and videos stay on the person's phone (owner decision: files on phones). Owner-only: nobody else,
-- including businesses the person joined, can read these rows. Up to 10 000 items per person.

CREATE TABLE IF NOT EXISTS customer_vault.saved_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('link', 'note')),
  url text CHECK (url IS NULL OR (length(url) <= 2000 AND url ~* '^https?://[^\s]+$')),
  title text CHECK (title IS NULL OR length(title) <= 200),
  note text CHECK (note IS NULL OR length(note) <= 2000),
  category text NOT NULL DEFAULT 'Other' CHECK (length(btrim(category)) BETWEEN 1 AND 40),
  source text CHECK (source IS NULL OR length(source) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind = 'link' AND url IS NOT NULL) OR (kind = 'note' AND coalesce(btrim(note), '') <> ''))
);
CREATE INDEX IF NOT EXISTS saved_items_owner_idx ON customer_vault.saved_items (owner_id, created_at DESC);
ALTER TABLE customer_vault.saved_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON customer_vault.saved_items FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON customer_vault.saved_items TO authenticated;
CREATE POLICY saved_items_own_read ON customer_vault.saved_items FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
CREATE POLICY saved_items_own_insert ON customer_vault.saved_items FOR INSERT TO authenticated WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY saved_items_own_update ON customer_vault.saved_items FOR UPDATE TO authenticated USING (owner_id = (SELECT auth.uid())) WITH CHECK (owner_id = (SELECT auth.uid()));
CREATE POLICY saved_items_own_delete ON customer_vault.saved_items FOR DELETE TO authenticated USING (owner_id = (SELECT auth.uid()));

-- At most 10 000 saved items per person (keeps the free database small as the crowd grows).
CREATE OR REPLACE FUNCTION customer_vault.saved_items_limit() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = customer_vault AS $$
BEGIN
  IF (SELECT count(*) FROM customer_vault.saved_items WHERE owner_id = NEW.owner_id) >= 10000 THEN RAISE EXCEPTION 'saved_limit'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION customer_vault.saved_items_limit() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS saved_items_limit ON customer_vault.saved_items;
CREATE TRIGGER saved_items_limit BEFORE INSERT ON customer_vault.saved_items FOR EACH ROW EXECUTE FUNCTION customer_vault.saved_items_limit();
