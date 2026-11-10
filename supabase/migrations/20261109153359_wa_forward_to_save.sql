-- WhatsApp forward-to-save (owner, 9 Nov 2026: "build forward-to-save from our WhatsApp number"). A LINKED number
-- forwards a message with links (or any forwarded text, or "SAVE <text>") to the business number; the bot
-- (smooth-responder v7, service role only) saves it to that person's own Rx Vault → Saved
-- (customer_vault.saved_items) and then lets them pick a category with a number reply.
-- Additive: two service-role-only functions and one more allowed wa_pending action. Same table rules as the app
-- (http(s) links only, lengths, 10 000 items per person through the existing trigger).

ALTER TABLE public.wa_pending DROP CONSTRAINT IF EXISTS wa_pending_action_check;
ALTER TABLE public.wa_pending ADD CONSTRAINT wa_pending_action_check
  CHECK (action IN ('order', 'pick_shop', 'save_media', 'item_category'));

-- p_items: [{kind: 'link'|'note', url, title, note, source}], at most 10. Links the person already saved are skipped.
-- Returns {"ids": [new item ids], "duplicates": n}.
CREATE OR REPLACE FUNCTION public.wa_save_items(p_number text, p_items jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, customer_vault
AS $$
DECLARE
  uid uuid;
  it jsonb;
  new_id uuid;
  ids uuid[] := '{}';
  dups int := 0;
  k text;
  u text;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 10 THEN
    RAISE EXCEPTION 'bad_items';
  END IF;
  FOR it IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    k := it->>'kind';
    u := nullif(btrim(coalesce(it->>'url', '')), '');
    IF k NOT IN ('link', 'note') THEN RAISE EXCEPTION 'bad_items'; END IF;
    IF k = 'link' AND EXISTS (SELECT 1 FROM customer_vault.saved_items WHERE owner_id = uid AND url = u) THEN
      dups := dups + 1;
      CONTINUE;
    END IF;
    INSERT INTO customer_vault.saved_items(owner_id, kind, url, title, note, category, source)
    VALUES (uid, k, CASE WHEN k = 'link' THEN u END,
            left(nullif(btrim(coalesce(it->>'title', '')), ''), 200),
            left(nullif(btrim(coalesce(it->>'note', '')), ''), 2000),
            'Other',
            left(nullif(btrim(coalesce(it->>'source', '')), ''), 40))
    RETURNING id INTO new_id;
    ids := ids || new_id;
  END LOOP;
  INSERT INTO public.audit_logs(actor_id, entity_type, entity_id, action, details)
  VALUES (uid, 'saved_item', ids[1], 'saved_from_whatsapp', jsonb_build_object('saved', cardinality(ids), 'duplicates', dups));
  RETURN jsonb_build_object('ids', to_jsonb(ids), 'duplicates', dups);
END $$;

-- Sets the category on the linked person's OWN items only (ids of anyone else are ignored).
CREATE OR REPLACE FUNCTION public.wa_set_saved_category(p_number text, p_ids uuid[], p_category text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, customer_vault
AS $$
DECLARE uid uuid; n integer;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF p_category NOT IN ('Medicine information', 'Bills & receipts', 'Warranty', 'Offers', 'Recipes', 'Learning', 'Family', 'Travel', 'Work', 'Home', 'Other') THEN
    RAISE EXCEPTION 'bad_category';
  END IF;
  IF p_ids IS NULL OR cardinality(p_ids) > 10 THEN RAISE EXCEPTION 'bad_items'; END IF;
  UPDATE customer_vault.saved_items SET category = p_category WHERE owner_id = uid AND id = ANY(p_ids);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

REVOKE ALL ON FUNCTION public.wa_save_items(text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.wa_set_saved_category(text, uuid[], text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wa_save_items(text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.wa_set_saved_category(text, uuid[], text) TO service_role;
