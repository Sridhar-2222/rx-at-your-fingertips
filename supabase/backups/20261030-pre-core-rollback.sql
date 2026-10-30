-- Production state of fsftbvchnifshndssowe captured read-only on 2026-10-30, just before applying
-- 20261030100000..20261030140000. Running this restores the previous grants, bucket settings and
-- prescription_audit() exactly. It does not drop the new tables/functions (they hold no data until used).
-- Rows at capture: users 3, businesses 1, members 2, audit 1, directory 473, everything else 0, storage objects 0.

-- Table grants as they were (Supabase default privileges gave ALL to both API roles).
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON
  public.bills, public.business_members, public.businesses, public.care_profiles, public.distributor_chemist_links,
  public.distributor_stock, public.edu_videos, public.master_products, public.order_items, public.orders,
  public.party_payments, public.patient_medicines, public.patient_records, public.prescription_lines,
  public.prescription_pages, public.prescriptions, public.profiles, public.shop_stock_entries, public.shortage_items,
  public.stock_checks, public.stock_movements, public.stock_uploads, public.telangana_healthcare_directory,
  public.wa_contacts, public.wa_events, public.wa_outbound, public.whatsapp_inbox, public.whatsapp_status
  TO anon, authenticated;
GRANT REFERENCES, SELECT, TRIGGER ON public.audit_logs TO authenticated;
GRANT SELECT ON public.care_listings TO anon, authenticated;
GRANT SELECT ON public.patient_preorder_items, public.patient_preorders, public.patient_shop_links TO authenticated;

-- Function EXECUTE as it was.
GRANT EXECUTE ON FUNCTION public.am_directory_editor(), public.care_profile_validate(), public.edu_video_validate(),
  public.is_active_trade_link(uuid, uuid), public.is_business_admin(uuid), public.is_business_member(uuid),
  public.patient_med_validate(), public.patient_record_validate(), public.prescription_line_validate(),
  public.prescription_validate(), public.preview_join_code(text), public.protect_profile_email(),
  public.shop_stock_validate(), public.shortage_validate(), public.stock_check_validate(), public.touch_updated_at()
  TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user_profile() TO authenticated;
-- (all other RPCs were already authenticated-only and stay that way)

-- Buckets as they were: no type limits.
UPDATE storage.buckets SET allowed_mime_types = NULL WHERE id IN ('bill-files','edu-videos','patient-vault','rx-scans','shop-photos');

-- prescription_audit() as it was (note: this version makes every prescription insert fail).
CREATE OR REPLACE FUNCTION public.prescription_audit()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r record; v_rx uuid; v_biz uuid;
BEGIN
  r := COALESCE(NEW, OLD);
  IF TG_TABLE_NAME = 'prescriptions' THEN v_rx := r.id; v_biz := r.business_id;
  ELSE v_rx := r.prescription_id; SELECT business_id INTO v_biz FROM public.prescriptions WHERE id = v_rx; END IF;
  INSERT INTO public.audit_logs(actor_id, business_id, entity_type, entity_id, action, details)
  VALUES (auth.uid(), v_biz, TG_TABLE_NAME, r.id, lower(TG_OP),
    jsonb_build_object('prescription_id', v_rx) ||
    CASE WHEN TG_TABLE_NAME = 'prescription_lines' AND TG_OP <> 'DELETE' THEN jsonb_build_object('verify_status', NEW.verify_status, 'source', NEW.source)
         WHEN TG_TABLE_NAME = 'prescriptions' AND TG_OP <> 'DELETE' THEN jsonb_build_object('status', NEW.status)
         ELSE '{}'::jsonb END);
  RETURN NULL;
END $function$;
