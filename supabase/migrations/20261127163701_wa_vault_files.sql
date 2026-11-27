-- WhatsApp-only Vault, part 1 (owner, 27 Nov 2026: "auto account from WhatsApp number + save photos/PDFs to Vault
-- (health papers blocked)"; bot v21, whatsapp/smooth-responder-v21/vault.ts).
-- * A person who only uses WhatsApp gets an account for their number: the bot (service role) makes an auth user with
--   phone = the number and user_metadata.source = 'whatsapp' (no email, no password) and links it here with
--   wa_auto_link. A number already linked from the app keeps that account. Meta delivers messages only from the
--   number's owner, so the number itself is the proof; a WhatsApp account is never joined to an existing app account.
-- * Photos / PDFs go to the existing cloud Vault table customer_vault.vault_documents (domain 'personal'; its kinds
--   have no health kind) and storage customer-vault/<user>/wa-<id>.<ext>, which the owner can already read (cv_read).
-- * Additive only. Every function is service-role only and acts as the linked person (wa_act_as), like wa_save_items.

ALTER TABLE public.wa_pending DROP CONSTRAINT IF EXISTS wa_pending_action_check;
ALTER TABLE public.wa_pending ADD CONSTRAINT wa_pending_action_check
  CHECK (action IN ('order', 'pick_shop', 'save_media', 'item_category', 'seva', 'shop', 'vault_hold', 'vault_pick'));

-- The WhatsApp-made account for this number, if there is one (never an app account that happens to have the phone).
CREATE OR REPLACE FUNCTION public.wa_auto_account_user(p_number text) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT u.id FROM auth.users u
  WHERE p_number ~ '^[0-9]{6,15}$' AND u.phone = p_number AND u.raw_user_meta_data->>'source' = 'whatsapp'
  ORDER BY u.created_at LIMIT 1;
$$;

-- Links a WhatsApp-made account to its own number. 'linked' | 'already' (number linked before) | error.
CREATE OR REPLACE FUNCTION public.wa_auto_link(p_number text, p_user uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_number IS NULL OR p_number !~ '^[0-9]{6,15}$' THEN RAISE EXCEPTION 'bad_number'; END IF;
  IF EXISTS (SELECT 1 FROM public.wa_links WHERE wa_number = p_number) THEN RETURN 'already'; END IF;
  IF p_user IS NULL OR public.wa_auto_account_user(p_number) IS DISTINCT FROM p_user THEN RAISE EXCEPTION 'not_whatsapp_account'; END IF;
  IF EXISTS (SELECT 1 FROM public.wa_links WHERE user_id = p_user) THEN RAISE EXCEPTION 'user_linked'; END IF;
  INSERT INTO public.wa_links(user_id, wa_number) VALUES (p_user, p_number);
  INSERT INTO public.audit_logs(actor_id, entity_type, entity_id, action, details)
  VALUES (p_user, 'wa_link', p_user, 'whatsapp_account_created', '{}'::jsonb);
  RETURN 'linked';
END $$;

-- Adds one waiting file to the "Save to Vault?" question (one row per number, 15 minutes, max 10 files).
-- A waiting MY PAPERS list or an expired row is replaced. Returns the number of waiting files, or 0 when full.
-- p_file: {id, mime, name, caption} (Meta media id; nothing is downloaded until the person says yes).
CREATE OR REPLACE FUNCTION public.wa_vault_hold(p_number text, p_file jsonb) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE files jsonb; f jsonb;
BEGIN
  IF p_number IS NULL OR p_number !~ '^[0-9]{6,15}$' THEN RAISE EXCEPTION 'bad_number'; END IF;
  IF coalesce(p_file->>'id', '') !~ '^[0-9A-Za-z_-]{1,100}$'
     OR coalesce(p_file->>'mime', '') NOT IN ('image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'application/pdf')
    THEN RAISE EXCEPTION 'bad_file'; END IF;
  f := jsonb_build_object('id', p_file->>'id', 'mime', p_file->>'mime',
    'name', left(nullif(btrim(coalesce(p_file->>'name', '')), ''), 120), 'caption', left(nullif(btrim(coalesce(p_file->>'caption', '')), ''), 200));
  SELECT payload->'files' INTO files FROM public.wa_pending
  WHERE wa_number = p_number AND action = 'vault_hold' AND expires_at > now() FOR UPDATE;
  IF files IS NULL THEN
    IF EXISTS (SELECT 1 FROM public.wa_pending WHERE wa_number = p_number AND expires_at > now() AND action NOT IN ('vault_hold', 'vault_pick')) THEN
      RAISE EXCEPTION 'other_step';
    END IF;
    INSERT INTO public.wa_pending(wa_number, action, payload, expires_at)
    VALUES (p_number, 'vault_hold', jsonb_build_object('step', 'hold', 'files', jsonb_build_array(f)), now() + interval '15 minutes')
    ON CONFLICT (wa_number) DO UPDATE SET action = excluded.action, payload = excluded.payload, expires_at = excluded.expires_at;
    RETURN 1;
  END IF;
  IF jsonb_array_length(files) >= 10 THEN RETURN 0; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(files) x WHERE x->>'id' = f->>'id') THEN RETURN jsonb_array_length(files); END IF;
  UPDATE public.wa_pending SET payload = jsonb_build_object('step', 'hold', 'files', files || f), expires_at = now() + interval '15 minutes'
  WHERE wa_number = p_number;
  RETURN jsonb_array_length(files) + 1;
END $$;

-- Records a file the bot stored at customer-vault/<user>/wa-<uuid>.<ext> for the linked person. Max 500 papers.
CREATE OR REPLACE FUNCTION public.wa_add_document(p_number text, p_path text, p_mime text, p_size integer, p_title text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, customer_vault AS $$
DECLARE uid uuid; d uuid;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RAISE EXCEPTION 'not_linked'; END IF;
  IF p_path IS NULL OR p_path !~ ('^' || uid::text || '/wa-[0-9a-f-]{36}\.(jpg|png|webp|heic|heif|pdf)$')
     OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'customer-vault' AND o.name = p_path)
    THEN RAISE EXCEPTION 'bad_file'; END IF;
  IF (SELECT count(*) FROM customer_vault.vault_documents WHERE owner_id = uid) >= 500 THEN RAISE EXCEPTION 'vault_full'; END IF;
  INSERT INTO customer_vault.vault_documents(owner_id, domain, kind, title, file_path, mime, size_bytes, created_by)
  VALUES (uid, 'personal', 'other', left(coalesce(nullif(btrim(p_title), ''), 'WhatsApp file'), 120), p_path, p_mime, p_size, uid)
  RETURNING id INTO d;
  PERFORM customer_vault.log_activity(uid, 'added', d, NULL);
  RETURN d;
END $$;

-- The linked person's latest 10 papers (for MY PAPERS).
CREATE OR REPLACE FUNCTION public.wa_my_documents(p_number text)
RETURNS TABLE(id uuid, title text, mime text, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, customer_vault AS $$
DECLARE uid uuid;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RETURN; END IF;
  RETURN QUERY SELECT d.id, d.title, d.mime, d.created_at FROM customer_vault.vault_documents d
    WHERE d.owner_id = uid ORDER BY d.created_at DESC LIMIT 10;
END $$;

-- The stored file of one of the linked person's OWN papers (the bot makes a 10-minute link from it); else null.
CREATE OR REPLACE FUNCTION public.wa_document_path(p_number text, p_doc uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, customer_vault AS $$
DECLARE uid uuid; f text;
BEGIN
  uid := public.wa_act_as(p_number);
  IF uid IS NULL THEN RETURN NULL; END IF;
  SELECT d.file_path INTO f FROM customer_vault.vault_documents d WHERE d.id = p_doc AND d.owner_id = uid;
  IF f IS NOT NULL THEN PERFORM customer_vault.log_activity(uid, 'opened_whatsapp', p_doc, NULL); END IF;
  RETURN f;
END $$;

REVOKE ALL ON FUNCTION public.wa_auto_account_user(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.wa_auto_link(text, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.wa_vault_hold(text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.wa_add_document(text, text, text, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.wa_my_documents(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.wa_document_path(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wa_auto_account_user(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.wa_auto_link(text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.wa_vault_hold(text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.wa_add_document(text, text, text, integer, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.wa_my_documents(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.wa_document_path(text, uuid) TO service_role;
