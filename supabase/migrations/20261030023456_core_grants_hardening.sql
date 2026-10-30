-- Core grants hardening (issue #8 platform security). REVOKE + minimal re-GRANT only; adds no access.
--
-- Supabase's default privileges gave anon and authenticated ALL on every public table (including TRUNCATE,
-- which RLS does not cover) and EXECUTE on every function. RLS policies were the only guard. This migration
-- makes table grants match exactly the commands the existing RLS policies allow, so the two layers agree:
--   * anon: SELECT only on the four public-read tables; nothing else.
--   * authenticated: per table, only the commands that have a policy; never TRUNCATE/REFERENCES/TRIGGER.
--   * server-only WhatsApp tables: no client access (service_role is untouched).
--   * functions: anon may run only preview_join_code and am_directory_editor; trigger functions and internal
--     helpers are callable by nobody from the API.
-- Policies, RLS, data and service_role are unchanged.

-- 1. Tables: start from nothing for the API roles.
REVOKE ALL ON
  public.audit_logs, public.bills, public.business_members, public.businesses, public.care_profiles,
  public.distributor_chemist_links, public.distributor_stock, public.edu_videos, public.master_products,
  public.order_items, public.orders, public.party_payments, public.patient_medicines, public.patient_records,
  public.prescription_lines, public.prescription_pages, public.prescriptions, public.profiles,
  public.shop_stock_entries, public.shortage_items, public.stock_checks, public.stock_movements,
  public.stock_uploads, public.telangana_healthcare_directory,
  public.wa_contacts, public.wa_events, public.wa_outbound, public.whatsapp_inbox, public.whatsapp_status
  FROM anon, authenticated;

-- 2. Public read (each has a SELECT policy for anon).
GRANT SELECT ON public.care_profiles, public.edu_videos, public.telangana_healthcare_directory TO anon;
-- care_listings already has SELECT for anon/authenticated (20261029152419).

-- 3. Signed-in users: exactly the commands their policies cover.
GRANT SELECT ON
  public.audit_logs, public.bills, public.business_members, public.businesses, public.master_products,
  public.party_payments, public.stock_movements, public.telangana_healthcare_directory
  TO authenticated;                                                          -- SELECT policy only; writes via RPCs
GRANT SELECT, INSERT ON
  public.distributor_chemist_links, public.order_items, public.orders, public.prescription_pages,
  public.stock_checks, public.stock_uploads
  TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.shop_stock_entries, public.shortage_items TO authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.patient_records TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.care_profiles, public.distributor_stock, public.edu_videos, public.patient_medicines,
  public.prescription_lines, public.prescriptions
  TO authenticated;
-- wa_contacts, wa_events, wa_outbound, whatsapp_inbox, whatsapp_status: no policy, server-only, no grant.

-- 4. Sequences: visitors never insert.
DO $$
DECLARE s record;
BEGIN
  FOR s IN SELECT c.oid::regclass AS r FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
           WHERE n.nspname = 'public' AND c.relkind = 'S'
  LOOP
    EXECUTE format('REVOKE ALL ON SEQUENCE %s FROM anon', s.r);
  END LOOP;
END $$;

-- 5. Functions. Nobody runs trigger functions or internal helpers through the API.
REVOKE EXECUTE ON FUNCTION
  public.care_profile_validate(), public.edu_video_validate(), public.handle_new_user_profile(),
  public.patient_med_validate(), public.patient_record_validate(), public.prescription_audit(),
  public.prescription_line_validate(), public.prescription_validate(), public.protect_profile_email(),
  public.shop_stock_validate(), public.shortage_validate(), public.stock_check_validate(),
  public.touch_updated_at()
  FROM PUBLIC, anon, authenticated;

-- Signed-in only: RPCs (each checks auth.uid() and membership itself) and the helpers RLS policies call.
REVOKE EXECUTE ON FUNCTION
  public.add_business_member(uuid, text, text), public.can_access_prescription(uuid),
  public.can_publish_videos(), public.create_my_workspace(text, text),
  public.import_distributor_stock(uuid, text, text, jsonb), public.is_active_trade_link(uuid, uuid),
  public.is_business_admin(uuid), public.is_business_member(uuid), public.list_business_staff(uuid),
  public.list_trade_links(uuid), public.member_role(uuid),
  public.record_bill(uuid, text, numeric, numeric, text),
  public.record_payment(uuid, uuid, numeric, date, text, text, text),
  public.record_stock_movement(uuid, text, numeric, numeric, text, text, date),
  public.remove_business_member(uuid, uuid), public.request_trade_link(uuid, uuid),
  public.respond_order(uuid, boolean, jsonb), public.respond_trade_link(uuid, boolean),
  public.set_business_member_role(uuid, uuid, text),
  public.submit_order(uuid, uuid, uuid, text, jsonb)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.add_business_member(uuid, text, text), public.can_access_prescription(uuid),
  public.can_publish_videos(), public.create_my_workspace(text, text),
  public.import_distributor_stock(uuid, text, text, jsonb), public.is_active_trade_link(uuid, uuid),
  public.is_business_admin(uuid), public.is_business_member(uuid), public.list_business_staff(uuid),
  public.list_trade_links(uuid), public.member_role(uuid),
  public.record_bill(uuid, text, numeric, numeric, text),
  public.record_payment(uuid, uuid, numeric, date, text, text, text),
  public.record_stock_movement(uuid, text, numeric, numeric, text, text, date),
  public.remove_business_member(uuid, uuid), public.request_trade_link(uuid, uuid),
  public.respond_order(uuid, boolean, jsonb), public.respond_trade_link(uuid, boolean),
  public.set_business_member_role(uuid, uuid, text),
  public.submit_order(uuid, uuid, uuid, text, jsonb)
  TO authenticated;
