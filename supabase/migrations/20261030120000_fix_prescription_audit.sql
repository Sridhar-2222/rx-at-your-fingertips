-- Fix: prescription_audit() made every INSERT/UPDATE on public.prescriptions fail with
--   ERROR: record "new" has no field "verify_status"
-- because PL/pgSQL resolves every NEW.<field> in the statement, including the CASE branch meant only for
-- prescription_lines. Same behaviour and same audit content, but fields are read through to_jsonb(NEW),
-- which works for both tables. Audit rows still hold no medicine text.
CREATE OR REPLACE FUNCTION public.prescription_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; v_rx uuid; v_biz uuid;
BEGIN
  r := to_jsonb(COALESCE(NEW, OLD));
  IF TG_TABLE_NAME = 'prescriptions' THEN v_rx := (r->>'id')::uuid; v_biz := (r->>'business_id')::uuid;
  ELSE v_rx := (r->>'prescription_id')::uuid; SELECT business_id INTO v_biz FROM public.prescriptions WHERE id = v_rx; END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), v_biz, TG_TABLE_NAME, (r->>'id')::uuid, lower(TG_OP),
    jsonb_build_object('prescription_id', v_rx) ||
    CASE WHEN TG_OP = 'DELETE' THEN '{}'::jsonb
         WHEN TG_TABLE_NAME = 'prescription_lines' THEN jsonb_build_object('verify_status', r->>'verify_status', 'source', r->>'source')
         ELSE jsonb_build_object('status', r->>'status') END);
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.prescription_audit() FROM PUBLIC, anon, authenticated;
