-- Read-only privilege audit. Safe to run on production (one SELECT, changes nothing).
-- Same rules as tests/50_core_grants.sql; each row is one rule with the objects that break it.
-- mx_page and mx_posts_open (Match pages) are anon-readable on purpose: a shared page link shows open jobs with no phone numbers.
-- request_pilot_access is allowed for anon on purpose: the sign-in page's access-request form is used before an
-- account exists. It only inserts into pilot_access_requests (CHECK-limited, rate-limited) and returns a boolean.
with policy_cmds as (
  select p.tablename::text tbl, r.role, c.cmd
  from pg_policies p
  cross join lateral unnest(p.roles) r(role)
  cross join lateral unnest(case p.cmd when 'ALL' then array['SELECT','INSERT','UPDATE','DELETE'] else array[p.cmd] end) c(cmd)
  where p.schemaname = 'public'
), g as (
  select table_name, grantee, privilege_type from information_schema.role_table_grants
  where table_schema = 'public' and grantee in ('anon','authenticated')
), f as (
  select p.oid, p.proname, p.prorettype, p.prosecdef from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'
)
select rule, coalesce(string_agg(distinct obj, ', '), '') as violations, count(obj) = 0 as ok from (
  select 'anon: SELECT only, on public-read tables only' rule, g.table_name || ':' || g.privilege_type obj from g
    where g.grantee = 'anon' and not (g.privilege_type = 'SELECT' and g.table_name in ('care_listings','care_profiles','edu_videos','telangana_healthcare_directory','bs_shops','bs_products'))
  union all select 'no TRUNCATE/REFERENCES/TRIGGER for API roles', g.grantee || ':' || g.table_name || ':' || g.privilege_type from g
    where g.privilege_type in ('TRUNCATE','REFERENCES','TRIGGER')
  union all select 'every grant backed by an RLS policy', g.grantee || ':' || g.table_name || ':' || g.privilege_type from g
    where g.privilege_type in ('SELECT','INSERT','UPDATE','DELETE')
      and not exists (select 1 from policy_cmds pc where pc.tbl = g.table_name and pc.cmd = g.privilege_type and pc.role in (g.grantee, 'public'))
      and not exists (select 1 from pg_class vc join pg_namespace vn on vn.oid = vc.relnamespace where vn.nspname = 'public' and vc.relname = g.table_name and vc.relkind = 'v' and 'security_invoker=true' = any(coalesce(vc.reloptions, '{}'))) -- security_invoker views apply the base table's RLS
  union all select 'anon executes only explicitly allowed RPCs', f.proname from f
    where has_function_privilege('anon', f.oid, 'EXECUTE') and f.proname not in ('preview_join_code','am_directory_editor','request_pilot_access','mx_page','mx_posts_open',
        -- hj_claim_login: WhatsApp-code sign-in for job pages, anon on purpose (20261127191553; owner OK 30 Nov 2026).
        'hj_claim_login','hj_edit_get','hj_edit_save',
        -- lt_browse: Learn & Teach public announcements, no phones or learner names (20261130094117).
        'lt_browse',
        -- temple_web_*: Temple Doorway screen (20261130141821). Browse/temple/event are public (no phone numbers); every other
        -- one needs the device key from a one-time WhatsApp code (only hashes stored) and checks it inside.
        'temple_web_claim','temple_web_signout','temple_web_browse','temple_web_temple','temple_web_event','temple_web_me',
        'temple_web_profile','temple_web_join','temple_web_act','temple_web_save_temple','temple_web_create_event','temple_web_set_event',
        'temple_web_decor','temple_web_save_decor','temple_web_pj','temple_web_pj_do',
        -- AI for Sanatani (20261205120000, issue #593): temple_web_roles_do checks the device key inside like temple_web_pj_do;
        -- sanatana_lib_search returns only scholar-released passages with their sources (public library, no personal data).
        'temple_web_roles_do','sanatana_lib_search',
        -- central help queue (20261206120000): temple_central_help checks the device key and temple_space_editors inside.
        'temple_central_help',
        'sc_public','sc_browse','sc_do','sc_ai_context','sc_editor', -- Sanatani Consultations (20261206130000): public pages without phones; sc_do/sc_ai_context/sc_editor check the device key inside
        -- temple_space_*: Sanatana AI Temple Space (20261202170000; owner OK 3 Dec 2026). public/image are read-only public content
        -- (no phone numbers); temple_space_do checks the Temple Doorway device key inside before any write (same pattern as temple_web_*).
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
      -- The no-login transport migration grants these exact signatures. Keep helpers and overloads private.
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
        where to_regprocedure(transport.signature) = f.oid
      )
  union all select 'no trigger function executable by API roles', f.proname from f
    where f.prorettype = 'trigger'::regtype and (has_function_privilege('anon', f.oid, 'EXECUTE') or has_function_privilege('authenticated', f.oid, 'EXECUTE'))
  union all select 'order_items: party reads retained with RLS; anon and writes denied', 'anon SELECT'
    where has_table_privilege('anon', 'public.order_items', 'SELECT')
  union all select 'order_items: party reads retained with RLS; anon and writes denied', 'authenticated SELECT missing'
    where not has_table_privilege('authenticated', 'public.order_items', 'SELECT')
  union all select 'order_items: party reads retained with RLS; anon and writes denied', 'authenticated sensitive columns missing'
    where not (has_column_privilege('authenticated', 'public.order_items', 'confirmed_rate', 'SELECT')
      and has_column_privilege('authenticated', 'public.order_items', 'gst_percent', 'SELECT')
      and has_column_privilege('authenticated', 'public.order_items', 'batch', 'SELECT')
      and has_column_privilege('authenticated', 'public.order_items', 'expiry_date', 'SELECT'))
  union all select 'order_items: party reads retained with RLS; anon and writes denied', 'authenticated direct write'
    where has_table_privilege('authenticated', 'public.order_items', 'INSERT')
      or has_table_privilege('authenticated', 'public.order_items', 'UPDATE')
      or has_table_privilege('authenticated', 'public.order_items', 'DELETE')
  union all select 'order_items: party reads retained with RLS; anon and writes denied', 'party RLS policy missing'
    where not exists (select 1 from pg_policies p where p.schemaname='public' and p.tablename='order_items'
      and p.policyname='order_items_read_parties' and p.cmd='SELECT' and 'authenticated'=any(p.roles))
  union all select 'stock/order read RPCs exist and are SECURITY DEFINER', required.proname
    from unnest(array['list_distributor_stock_for_chemist','list_order_items_for_party','order_bill_totals']) required(proname)
    where not exists (select 1 from f where f.proname = required.proname and f.prosecdef)
  union all select 'all public tables have RLS on', c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  union all select r, null from unnest(array['anon: SELECT only, on public-read tables only','no TRUNCATE/REFERENCES/TRIGGER for API roles',
    'every grant backed by an RLS policy','anon executes only explicitly allowed RPCs',
    'no trigger function executable by API roles','all public tables have RLS on',
    'order_items: party reads retained with RLS; anon and writes denied',
    'stock/order read RPCs exist and are SECURITY DEFINER']) r
) x group by rule order by rule;
