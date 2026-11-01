-- Read-only privilege audit. Safe to run on production (one SELECT, changes nothing).
-- Same rules as tests/50_core_grants.sql; each row is one rule with the objects that break it.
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
), safe_order_item_columns as (
  select unnest(array['id','order_id','product_name','requested_qty','confirmed_qty','inventory_id']) as column_name
)
select rule, coalesce(string_agg(distinct obj, ', '), '') as violations, count(obj) = 0 as ok from (
  select 'anon: SELECT only, on public-read tables only' rule, g.table_name || ':' || g.privilege_type obj from g
    where g.grantee = 'anon' and not (g.privilege_type = 'SELECT' and g.table_name in ('care_listings','care_profiles','edu_videos','telangana_healthcare_directory'))
  union all select 'no TRUNCATE/REFERENCES/TRIGGER for API roles', g.grantee || ':' || g.table_name || ':' || g.privilege_type from g
    where g.privilege_type in ('TRUNCATE','REFERENCES','TRIGGER')
  union all select 'every grant backed by an RLS policy', g.grantee || ':' || g.table_name || ':' || g.privilege_type from g
    where g.privilege_type in ('SELECT','INSERT','UPDATE','DELETE')
      and not exists (select 1 from policy_cmds pc where pc.tbl = g.table_name and pc.cmd = g.privilege_type and pc.role in (g.grantee, 'public'))
  union all select 'anon executes only preview_join_code, am_directory_editor', f.proname from f
    where has_function_privilege('anon', f.oid, 'EXECUTE') and f.proname not in ('preview_join_code','am_directory_editor')
  union all select 'no trigger function executable by API roles', f.proname from f
    where f.prorettype = 'trigger'::regtype and (has_function_privilege('anon', f.oid, 'EXECUTE') or has_function_privilege('authenticated', f.oid, 'EXECUTE'))
  union all select 'order_items: only safe direct column reads', 'anon/' || s.column_name from safe_order_item_columns s
    where has_column_privilege('anon', 'public.order_items', s.column_name, 'SELECT')
  union all select 'order_items: only safe direct column reads', 'authenticated/' || c.column_name
    from information_schema.column_privileges c
    where c.table_schema = 'public' and c.table_name = 'order_items' and c.grantee = 'authenticated'
      and not (c.privilege_type = 'SELECT' and c.column_name in ('id','order_id','product_name','requested_qty','confirmed_qty','inventory_id'))
  union all select 'order_items: safe read columns granted', s.column_name from safe_order_item_columns s
    where not has_column_privilege('authenticated', 'public.order_items', s.column_name, 'SELECT')
  union all select 'order_items: sensitive direct columns denied', c.column_name
    from unnest(array['confirmed_rate','gst_percent','batch','expiry_date']) c(column_name)
    where has_column_privilege('authenticated', 'public.order_items', c.column_name, 'SELECT')
  union all select 'stock/order read RPCs exist and are SECURITY DEFINER', required.proname
    from unnest(array['list_distributor_stock_for_chemist','list_order_items_for_party','order_bill_totals']) required(proname)
    where not exists (select 1 from f where f.proname = required.proname and f.prosecdef)
  union all select 'all public tables have RLS on', c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  union all select r, null from unnest(array['anon: SELECT only, on public-read tables only','no TRUNCATE/REFERENCES/TRIGGER for API roles',
    'every grant backed by an RLS policy','anon executes only preview_join_code, am_directory_editor',
    'no trigger function executable by API roles','all public tables have RLS on',
    'order_items: only safe direct column reads','order_items: safe read columns granted','order_items: sensitive direct columns denied',
    'stock/order read RPCs exist and are SECURITY DEFINER']) r
) x group by rule order by rule;
