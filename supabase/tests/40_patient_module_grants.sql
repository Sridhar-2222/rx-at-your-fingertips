-- Privilege tests: with Supabase default privileges in place, the new objects expose only the intended grants.
select t.ok('anon cannot execute any signed-in-only patient/directory RPC',
  not exists (select 1 from unnest(array['shop_join_code(uuid)','rotate_shop_join_code(uuid)','join_shop(text,boolean)','leave_shop(uuid)','list_my_shops()',
    'submit_preorder(uuid,uuid,text,jsonb)','cancel_preorder(uuid)','respond_preorder(uuid,text,text,integer,timestamp with time zone)','list_shop_preorders(uuid)','list_my_preorders()',
    'share_record(uuid,uuid,integer,boolean)','revoke_record_share(uuid)','list_my_record_shares()','list_shop_shared_records(uuid)','open_shared_record(uuid)',
    'can_read_shared_vault_object(text)','save_care_listing(uuid,text,text,text,text,text,text,boolean,boolean,text,text)',
    'set_care_listing_verified(uuid,boolean,text)','set_care_listing_active(uuid,boolean)']) f
    where has_function_privilege('anon', 'public.' || f, 'EXECUTE')));
select t.ok('signed-in users can execute the patient/directory RPCs',
  has_function_privilege('authenticated', 'public.submit_preorder(uuid,uuid,text,jsonb)', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.open_shared_record(uuid)', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.can_read_shared_vault_object(text)', 'EXECUTE'));
select t.ok('nobody outside can call internal helpers',
  not has_function_privilege('anon', 'public.new_join_code()', 'EXECUTE') and not has_function_privilege('authenticated', 'public.new_join_code()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.share_is_live(public.patient_record_shares)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.revoke_shares_on_leave()', 'EXECUTE'));
select t.ok('visitors can still preview a join code and ask am_directory_editor',
  has_function_privilege('anon', 'public.preview_join_code(text)', 'EXECUTE') and has_function_privilege('anon', 'public.am_directory_editor()', 'EXECUTE'));
select t.ok('anon has no privileges on new tables except SELECT on care_listings',
  not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and grantee = 'anon'
    and table_name in ('shop_join_codes','patient_shop_links','patient_preorders','patient_preorder_items','patient_record_shares','patient_record_share_opens','directory_editors','care_listings')
    and not (table_name = 'care_listings' and privilege_type = 'SELECT')));
select t.ok('signed-in users only have SELECT on the readable new tables (no insert/update/delete/truncate)',
  not exists (select 1 from information_schema.role_table_grants where table_schema = 'public' and grantee = 'authenticated'
    and table_name in ('shop_join_codes','patient_shop_links','patient_preorders','patient_preorder_items','patient_record_shares','patient_record_share_opens','directory_editors','care_listings')
    and privilege_type <> 'SELECT')
  and not has_table_privilege('authenticated', 'public.shop_join_codes', 'SELECT')
  and not has_table_privilege('authenticated', 'public.patient_record_shares', 'SELECT')
  and not has_table_privilege('authenticated', 'public.directory_editors', 'SELECT'));
