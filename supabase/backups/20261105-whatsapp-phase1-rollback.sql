-- ROLLBACK for WhatsApp Phase 1 (migration *_whatsapp_operations.sql). Run only if the owner asks to undo it.
-- Removes the link/pending tables and the wa_* + link-code functions. It does NOT delete anything a person
-- saved or ordered through WhatsApp: those are ordinary patient_records / patient_preorders rows owned by the
-- person (their vault files stay in patient-vault), and audit_logs rows are kept.
-- Before running: redeploy the smooth-responder v5 Edge Function (v6 calls these functions).
BEGIN;
DROP FUNCTION IF EXISTS public.wa_add_record(text, uuid, text, text, text);
DROP FUNCTION IF EXISTS public.wa_submit_preorder(text, uuid, uuid, jsonb);
DROP FUNCTION IF EXISTS public.wa_my_shops(text);
DROP FUNCTION IF EXISTS public.wa_whoami(text);
DROP FUNCTION IF EXISTS public.wa_act_as(text);
DROP FUNCTION IF EXISTS public.wa_unlink_number(text);
DROP FUNCTION IF EXISTS public.wa_claim_link(text, text);
DROP FUNCTION IF EXISTS public.unlink_my_whatsapp();
DROP FUNCTION IF EXISTS public.create_wa_link_code();
DROP TABLE IF EXISTS public.wa_pending;
DROP TABLE IF EXISTS public.wa_link_attempts;
DROP TABLE IF EXISTS public.wa_link_codes;
DROP TABLE IF EXISTS public.wa_links;
COMMIT;
