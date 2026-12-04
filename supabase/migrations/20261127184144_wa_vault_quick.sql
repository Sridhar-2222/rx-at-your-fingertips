-- WhatsApp Vault v23 (owner, 27-28 Nov 2026: "simple forward letter with save"; "then activate v23").
-- Forward a photo / PDF → saved at once. Two small service-role-only helpers for the bot:
--   wa_delete_document: UNDO removes one of the person's OWN papers that the bot saved (wa- file) in the last hour.
--   wa_find_documents:  a word like PAN finds the person's own papers whose title has every word (latest 10).
-- Additive; no table or policy changes. Both act as the linked person via wa_act_as, like the other wa_* functions.

CREATE OR REPLACE FUNCTION public.wa_delete_document(p_number text, p_doc uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, customer_vault AS $$
DECLARE uid uuid; f text;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RETURN NULL; END IF;
  DELETE FROM customer_vault.vault_documents d
   WHERE d.id = p_doc AND d.owner_id = uid
     AND d.file_path LIKE uid::text || '/wa-%'
     AND d.created_at > now() - interval '1 hour'
  RETURNING d.file_path INTO f;
  IF f IS NOT NULL THEN PERFORM customer_vault.log_activity(uid, 'deleted', p_doc, NULL); END IF;
  RETURN f;
END $$;

CREATE OR REPLACE FUNCTION public.wa_find_documents(p_number text, p_words text[])
RETURNS TABLE(id uuid, title text, mime text, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, customer_vault AS $$
DECLARE uid uuid; w text[];
BEGIN
  SELECT array_agg(x) INTO w FROM (
    SELECT lower(btrim(x)) AS x FROM unnest(coalesce(p_words, '{}')) x
     WHERE length(btrim(x)) BETWEEN 2 AND 30 LIMIT 3) s;
  IF w IS NULL THEN RETURN; END IF;
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RETURN; END IF;
  RETURN QUERY SELECT d.id, d.title, d.mime, d.created_at FROM customer_vault.vault_documents d
    WHERE d.owner_id = uid
      AND NOT EXISTS (SELECT 1 FROM unnest(w) k WHERE strpos(lower(d.title), k) = 0)
    ORDER BY d.created_at DESC LIMIT 10;
END $$;

REVOKE ALL ON FUNCTION public.wa_delete_document(text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.wa_find_documents(text, text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wa_delete_document(text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.wa_find_documents(text, text[]) TO service_role;
