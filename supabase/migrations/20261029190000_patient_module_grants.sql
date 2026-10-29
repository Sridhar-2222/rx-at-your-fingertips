-- Tighten grants on the patient/directory objects to exactly what the reviewed design intended (issue #10).
-- Supabase default privileges auto-grant ALL on new tables and EXECUTE on new functions to anon and authenticated;
-- the three previous migrations relied on RLS + in-function auth checks, which held, but the privileges were wider
-- than designed. This migration only REVOKES and re-grants the intended minimum. It adds no access.

-- Tables: remove everything from anon/authenticated, then grant back only what the app uses.
REVOKE ALL ON public.shop_join_codes, public.patient_shop_links, public.patient_preorders, public.patient_preorder_items,
  public.patient_record_shares, public.patient_record_share_opens, public.directory_editors, public.care_listings
  FROM anon, authenticated;
GRANT SELECT ON public.patient_shop_links, public.patient_preorders, public.patient_preorder_items TO authenticated;
GRANT SELECT ON public.care_listings TO anon, authenticated;
-- shop_join_codes, patient_record_shares, patient_record_share_opens, directory_editors: RPC-only, no client grants.

-- Sequence behind patient_record_share_opens.id: only used inside SECURITY DEFINER functions.
REVOKE ALL ON SEQUENCE public.patient_record_share_opens_id_seq FROM anon, authenticated;

-- Functions: internal helpers callable by nobody from the API.
REVOKE EXECUTE ON FUNCTION public.new_join_code(), public.share_is_live(public.patient_record_shares),
  public.revoke_shares_on_leave() FROM PUBLIC, anon, authenticated;

-- Signed-in only (each also checks auth.uid() itself).
REVOKE EXECUTE ON FUNCTION public.shop_join_code(uuid), public.rotate_shop_join_code(uuid),
  public.join_shop(text, boolean), public.leave_shop(uuid), public.list_my_shops(),
  public.submit_preorder(uuid, uuid, text, jsonb), public.cancel_preorder(uuid),
  public.respond_preorder(uuid, text, text), public.list_shop_preorders(uuid), public.list_my_preorders(),
  public.share_record(uuid, uuid, integer, boolean), public.revoke_record_share(uuid),
  public.list_my_record_shares(), public.list_shop_shared_records(uuid), public.open_shared_record(uuid),
  public.can_read_shared_vault_object(text),
  public.save_care_listing(uuid, text, text, text, text, text, text, boolean, boolean, text, text),
  public.set_care_listing_verified(uuid, boolean, text), public.set_care_listing_active(uuid, boolean)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.shop_join_code(uuid), public.rotate_shop_join_code(uuid),
  public.join_shop(text, boolean), public.leave_shop(uuid), public.list_my_shops(),
  public.submit_preorder(uuid, uuid, text, jsonb), public.cancel_preorder(uuid),
  public.respond_preorder(uuid, text, text), public.list_shop_preorders(uuid), public.list_my_preorders(),
  public.share_record(uuid, uuid, integer, boolean), public.revoke_record_share(uuid),
  public.list_my_record_shares(), public.list_shop_shared_records(uuid), public.open_shared_record(uuid),
  public.can_read_shared_vault_object(text),
  public.save_care_listing(uuid, text, text, text, text, text, text, boolean, boolean, text, text),
  public.set_care_listing_verified(uuid, boolean, text), public.set_care_listing_active(uuid, boolean)
  TO authenticated;

-- Public by design: shop name for a printed code, and "am I a directory editor" (false for visitors).
GRANT EXECUTE ON FUNCTION public.preview_join_code(text), public.am_directory_editor() TO anon, authenticated;
