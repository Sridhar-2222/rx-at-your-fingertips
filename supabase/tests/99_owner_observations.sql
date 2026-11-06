-- Focused security checks for the private owner improvement register.
-- The local harness applies all migrations before loading this file.
select t.ok('owner_observations exists', to_regclass('public.owner_observations') is not null);
select t.ok('owner_observations has RLS enabled', c.relrowsecurity)
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname = 'owner_observations';

select t.ok('anon cannot read owner_observations', not has_table_privilege('anon', 'public.owner_observations', 'SELECT'));
select t.ok('anon cannot write owner_observations', not has_table_privilege('anon', 'public.owner_observations', 'INSERT'));
select t.ok('authenticated cannot delete owner_observations', not has_table_privilege('authenticated', 'public.owner_observations', 'DELETE'));
select t.ok('created_by is required', exists (
  select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'owner_observations'
    and column_name = 'created_by' and is_nullable = 'NO'
));
select t.ok('owner observation constraints exist', (
  select count(*) from pg_constraint c
  join pg_class r on r.oid = c.conrelid
  join pg_namespace n on n.oid = r.relnamespace
  where n.nspname = 'public' and r.relname = 'owner_observations'
) >= 8);
select t.ok('updated timestamp trigger exists', exists (
  select 1 from pg_trigger t
  join pg_class r on r.oid = t.tgrelid
  join pg_namespace n on n.oid = r.relnamespace
  where n.nspname = 'public' and r.relname = 'owner_observations'
    and t.tgname = 'owner_observations_touch'
));
select t.ok('author immutability trigger exists', exists (
  select 1 from pg_trigger t
  join pg_class r on r.oid = t.tgrelid
  join pg_namespace n on n.oid = r.relnamespace
  where n.nspname = 'public' and r.relname = 'owner_observations'
    and t.tgname = 'owner_observations_author_immutable'
));
select t.ok('author trigger is not directly executable by authenticated', not has_function_privilege('authenticated', 'public.prevent_owner_observation_author_change()', 'EXECUTE'));
select t.ok('owner observation policies exist', (
  select count(*) from pg_policies
  where schemaname = 'public' and tablename = 'owner_observations'
) = 3);
