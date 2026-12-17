-- Platform-wide privilege rules (20261030100000_core_grants_hardening). Written as general rules over every
-- public table and function, so a future migration that reintroduces wide grants fails here too.

-- Commands each role may run on each table according to its RLS policies (ALL = every command).
create temp view t_policy_cmds as
  select p.tablename::text tbl, r.role, c.cmd
  from pg_policies p
  cross join lateral unnest(p.roles) r(role)
  cross join lateral unnest(case p.cmd when 'ALL' then array['SELECT','INSERT','UPDATE','DELETE'] else array[p.cmd] end) c(cmd)
  where p.schemaname = 'public';

select t.ok('anon may only SELECT, and only on the public-read tables',
  not exists (select 1 from information_schema.role_table_grants g where g.table_schema = 'public' and g.grantee = 'anon'
    and not (g.privilege_type = 'SELECT' and g.table_name in ('care_listings','care_profiles','edu_videos','telangana_healthcare_directory','bs_shops','bs_products'))));
select t.ok('anon and signed-in users never hold TRUNCATE, REFERENCES or TRIGGER on public tables',
  not exists (select 1 from information_schema.role_table_grants g where g.table_schema = 'public' and g.grantee in ('anon','authenticated')
    and g.privilege_type in ('TRUNCATE','REFERENCES','TRIGGER')));
select t.ok('every table privilege of anon/authenticated is backed by an RLS policy for that command',
  not exists (select 1 from information_schema.role_table_grants g where g.table_schema = 'public' and g.grantee in ('anon','authenticated')
    and not exists (select 1 from t_policy_cmds pc where pc.tbl = g.table_name and pc.cmd = g.privilege_type and pc.role in (g.grantee, 'public'))
    and not exists (select 1 from pg_class vc join pg_namespace vn on vn.oid = vc.relnamespace where vn.nspname = 'public' and vc.relname = g.table_name and vc.relkind = 'v' and 'security_invoker=true' = any(coalesce(vc.reloptions, '{}')))));
select t.ok('server-only WhatsApp tables are closed to anon and signed-in users',
  not exists (select 1 from unnest(array['wa_contacts','wa_events','wa_outbound','whatsapp_inbox','whatsapp_status','whatsapp_webhook_queue']) tb
    cross join unnest(array['anon','authenticated']) r
    where has_table_privilege(r, 'public.' || tb, 'SELECT') or has_table_privilege(r, 'public.' || tb, 'INSERT')
       or has_table_privilege(r, 'public.' || tb, 'UPDATE') or has_table_privilege(r, 'public.' || tb, 'DELETE')));
select t.ok('anon executes only explicitly allowed RPCs',
  not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'EXECUTE')
      and p.proname not in ('preview_join_code','am_directory_editor','request_pilot_access','mx_page','mx_posts_open',
        -- hj_claim_login: WhatsApp-code sign-in for job pages, anon on purpose (20261127191553; owner OK 30 Nov 2026).
      'hj_claim_login','hj_edit_get','hj_edit_save',
        -- lt_browse: Learn & Teach public announcements, no phones or learner names (20261130094117).
        'lt_browse',
        -- temple_web_*: Temple Doorway screen (20261130141821). Browse/temple/event are public (no phone numbers); every other
        -- one needs the device key from a one-time WhatsApp code (only hashes stored) and checks it inside.
        'temple_web_claim','temple_web_signout','temple_web_browse','temple_web_temple','temple_web_event','temple_web_me',
        'temple_web_profile','temple_web_join','temple_web_act','temple_web_save_temple','temple_web_create_event','temple_web_set_event',
        'temple_web_decor','temple_web_save_decor','temple_web_pj','temple_web_pj_do',
        'temple_web_roles_do','sanatana_lib_search', -- AI for Sanatani (20261205120000, issue #593)
        'temple_central_help', -- central help queue (20261206120000)
        'sc_public','sc_browse','sc_do','sc_ai_context','sc_editor', -- Sanatani Consultations (20261206130000): public pages without phones; sc_do/sc_ai_context/sc_editor check the device key inside
        -- temple_space_*: Sanatana AI Temple Space (20261202170000; owner OK 3 Dec 2026), same reasons as in security-audit.sql.
        'temple_space_public','temple_space_image','temple_space_do',
        -- temple_space_since (20261203100000): the signed-in devotee's own registration time, same device-key check.
        'temple_space_since',
        -- temple_space_programmes (read-only public list, no phone numbers) and temple_space_programme_do (Pujari-only, device-key
        -- and temple_space_admin checked inside): Sadhana programmes, 20261203140000, owner OK 3 Dec 2026.
        'temple_space_programmes','temple_space_programme_do','temple_space_programme_audio',
        -- temple_space_kshetras (read-only public list) and temple_space_kshetra_do (editors only; device key + temple_space_editors checked inside): 20261203132635, owner OK 3 Dec 2026.
        'temple_space_kshetras','temple_space_kshetra_do',
        -- temple_space_reports (approved, unexpired list), temple_space_report_add and temple_space_report_mod (device key checked inside; admins moderate): 20261204090000, #560 layout approved 4 Dec 2026; migration apply still needs owner OK.
        'temple_space_reports','temple_space_report_add','temple_space_report_mod',
        -- SX batch 3 (20261207140000): temple_space_report_queue (pending visitor updates; device key + temple_space_admin checked inside),
        -- temple_space_repeats (read-only public list, no phone numbers), temple_space_repeat_do (Pujari only; device key + temple_space_admin inside).
        'temple_space_report_queue','temple_space_repeats','temple_space_repeat_do',
        -- SX batch 4 (20261207160000): temple_space_home_public (read-only: decoration + today's approved sponsor cards, no phone numbers),
        -- temple_space_home_do (device key checked inside; decorate/sponsors need admin or a dated delegation; commercial OK = top person or committee).
        'temple_space_home_public','temple_space_home_do',
        -- SX Pujari circle (20261208031325): temple_space_circle_public (count only), temple_space_circle_do (device key checked inside; members list for temple_space_admin only, names without phones).
        'temple_space_circle_public','temple_space_circle_do',
        -- SX Temple Circles groups (20261208060648): temple_group_do (device key checked inside; never returns phone numbers).
        'temple_group_do',
        -- Temple Knowledge DB + మా గుడి (20261212233000, NOT applied): temple_kb_read/temple_kb_counts/temple_exp_feed are public reads of
        -- published rows only (no phone numbers); temple_kb_edit (central editors) and temple_exp_do check the device key inside.
        'temple_kb_read','temple_kb_counts','temple_kb_edit','temple_exp_feed','temple_exp_do',
        -- SEC-16 Kshetra Packages (20261217170000, LIVE 17 Dec 2026): temple_kb_pack reads stored travel rows of public places only.
        'temple_kb_pack',
        -- drv_web_*: driver page (20261201120000). Same device-key pattern as temple_web_*: codes come from the bot (service role),
        -- only hashes are stored, and drv_web_do checks the key inside and only calls the chat's own auto_wa_driver_*_svc functions.
        'drv_web_claim','drv_web_signout','drv_web_do','ic_web_claim','ic_web_signout','ic_web_do','biz_talk_read','biz_talk_callback')
      and not exists (
        select 1 from unnest(array[
          'public.ka_trips(text)',
          'public.ka_post_trip(text,text,numeric,numeric,text)',
          'public.ka_move_trip(text,uuid,numeric,numeric)',
          'public.ka_cancel_trip(text,uuid)',
          'public.ka_announcements(text)',
          'public.ka_announce(text,text,text,timestamptz,text)',
          'public.ka_cancel_announcement(text,uuid)',
          'public.ka_join(text,text,text,text)',
          'public.ka_me(text)',
          'public.ka_members()',
          'public.seva_join(text,text)',
          'public.seva_me(text)',
          'public.seva_update(text,text[],text,text,boolean,numeric,numeric)',
          'public.seva_find(text,numeric,numeric)',
          'public.seva_lookup(text)',
          'public.seva_catalog()',
          'public.seva_profile(text,text,text,numeric,numeric)',
          'public.seva_listing_set(text,text,text,text,boolean)',
          'public.seva_my_listings(text)',
          'public.seva_people(text,text,text,numeric,numeric)',
          'public.seva_add_item(text,text,text,text)'
        ]) as transport(signature)
        where to_regprocedure(transport.signature) = p.oid
      )));
select t.ok('no trigger function is executable by anon or signed-in users',
  not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prorettype = 'trigger'::regtype
      and (has_function_privilege('anon', p.oid, 'EXECUTE') or has_function_privilege('authenticated', p.oid, 'EXECUTE'))));
select t.ok('signed-in users keep the RPCs and the helpers RLS policies call',
  (select bool_and(has_function_privilege('authenticated', f, 'EXECUTE')) from unnest(array[
    'public.is_business_member(uuid)','public.is_business_admin(uuid)','public.is_active_trade_link(uuid,uuid)',
    'public.can_access_prescription(uuid)','public.can_publish_videos()','public.create_my_workspace(text,text)',
    'public.submit_order(uuid,uuid,uuid,text,jsonb)','public.respond_order(uuid,boolean,jsonb)',
    'public.set_distributor_stock_visibility(uuid,text)','public.list_distributor_stock_sharing(uuid)',
    'public.list_distributor_stock_for_chemist(uuid,uuid,text)','public.list_order_items_for_party(uuid,uuid[])','public.cancel_order(uuid)',
    'public.record_bill(uuid,text,numeric,numeric,text)','public.record_payment(uuid,uuid,numeric,date,text,text,text)',
    'public.record_stock_movement(uuid,text,numeric,numeric,text,text,date)','public.import_distributor_stock(uuid,text,text,jsonb)']) f));
select t.ok('signed-in users can still use the tables the app writes directly',
  has_table_privilege('authenticated', 'public.shop_stock_entries', 'INSERT') and has_table_privilege('authenticated', 'public.shop_stock_entries', 'UPDATE')
  and has_table_privilege('authenticated', 'public.patient_medicines', 'DELETE') and has_table_privilege('authenticated', 'public.patient_records', 'INSERT')
  and has_table_privilege('authenticated', 'public.profiles', 'UPDATE') and has_table_privilege('authenticated', 'public.edu_videos', 'UPDATE')
  and has_table_privilege('authenticated', 'public.care_profiles', 'INSERT') and has_table_privilege('authenticated', 'public.shortage_items', 'UPDATE')
  and has_table_privilege('authenticated', 'public.stock_checks', 'INSERT'));
select t.ok('trade links, orders and order items are writable only through audited RPCs',
  not has_table_privilege('authenticated', 'public.distributor_chemist_links', 'INSERT')
  and not has_table_privilege('authenticated', 'public.orders', 'INSERT')
  and not has_table_privilege('authenticated', 'public.order_items', 'INSERT'));
select t.ok('order parties retain RLS-filtered order-item reads; anon and direct writes stay denied',
  not has_table_privilege('anon', 'public.order_items', 'SELECT')
  and has_table_privilege('authenticated', 'public.order_items', 'SELECT')
  and has_column_privilege('authenticated', 'public.order_items', 'confirmed_rate', 'SELECT')
  and has_column_privilege('authenticated', 'public.order_items', 'gst_percent', 'SELECT')
  and has_column_privilege('authenticated', 'public.order_items', 'batch', 'SELECT')
  and has_column_privilege('authenticated', 'public.order_items', 'expiry_date', 'SELECT')
  and exists (select 1 from pg_policies where schemaname='public' and tablename='order_items'
    and policyname='order_items_read_parties' and cmd='SELECT' and 'authenticated'=any(roles))
  and not has_table_privilege('authenticated', 'public.order_items', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.order_items', 'DELETE')
  and not has_table_privilege('anon', 'public.order_items', 'INSERT')
  and not has_table_privilege('anon', 'public.order_items', 'UPDATE')
  and not has_table_privilege('anon', 'public.order_items', 'DELETE'));
select t.ok('allowlisted stock/order read RPCs remain SECURITY DEFINER',
  (select prosecdef from pg_proc where oid='public.list_distributor_stock_for_chemist(uuid,uuid,text)'::regprocedure)
  and (select prosecdef from pg_proc where oid='public.list_order_items_for_party(uuid,uuid[])'::regprocedure)
  and (select prosecdef from pg_proc where oid='public.order_bill_totals(uuid)'::regprocedure));
select t.ok('raw distributor stock, canonical inventory, reservations and sharing settings are RPC-only',
  not has_table_privilege('anon', 'public.distributor_stock', 'SELECT')
  and not has_table_privilege('authenticated', 'public.distributor_stock', 'SELECT')
  and not has_table_privilege('authenticated', 'public.distributor_stock', 'INSERT')
  and not has_table_privilege('authenticated', 'public.distributor_stock', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.distributor_stock', 'DELETE')
  and not has_table_privilege('anon', 'public.distributor_inventory', 'SELECT')
  and not has_table_privilege('authenticated', 'public.distributor_inventory', 'SELECT')
  and not has_table_privilege('authenticated', 'public.distributor_stock_reservations', 'SELECT')
  and not has_table_privilege('authenticated', 'public.distributor_stock_sharing', 'SELECT')
  and has_table_privilege('authenticated', 'public.stock_uploads', 'SELECT')
  and not has_table_privilege('anon', 'public.stock_uploads', 'SELECT')
  and not has_table_privilege('authenticated', 'public.stock_uploads', 'INSERT'));
select t.ok('capture drafts keep authenticated RLS reads but no direct writes or anon access',
  has_table_privilege('authenticated', 'public.chemist_capture_drafts', 'SELECT')
  and not has_table_privilege('anon', 'public.chemist_capture_drafts', 'SELECT')
  and not has_table_privilege('anon', 'public.chemist_capture_drafts', 'INSERT')
  and not has_table_privilege('authenticated', 'public.chemist_capture_drafts', 'INSERT')
  and not has_table_privilege('authenticated', 'public.chemist_capture_drafts', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.chemist_capture_drafts', 'DELETE')
  and not has_table_privilege('authenticated', 'public.chemist_capture_drafts', 'TRUNCATE'));
select t.ok('append-only ledgers cannot be changed directly by signed-in users',
  not has_table_privilege('authenticated', 'public.party_payments', 'UPDATE') and not has_table_privilege('authenticated', 'public.party_payments', 'DELETE')
  and not has_table_privilege('authenticated', 'public.stock_movements', 'INSERT') and not has_table_privilege('authenticated', 'public.bills', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.audit_logs', 'INSERT'));

-- Behaviour, not just catalog: a visitor's write is refused by privileges before RLS is even consulted.
select t.as_user(null);
select t.ok('visitor cannot insert into the hospital directory', t.fails($q$insert into public.telangana_healthcare_directory default values$q$, 'permission denied'));
select t.ok('visitor cannot read orders', t.fails($q$select 1 from public.orders$q$, 'permission denied'));
select t.ok('visitor cannot call is_business_member', t.fails($q$select public.is_business_member(gen_random_uuid())$q$, 'permission denied'));
reset role;
