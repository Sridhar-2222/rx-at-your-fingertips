-- Signed-out visitors see the public directory but not internal account ids or editor notes (20261107030000).
select t.ok('visitors cannot read care_profiles.owner_id', not has_column_privilege('anon', 'public.care_profiles', 'owner_id', 'SELECT'));
select t.ok('visitors can read public profile fields incl. phone',
  has_column_privilege('anon', 'public.care_profiles', 'name', 'SELECT') and has_column_privilege('anon', 'public.care_profiles', 'phone', 'SELECT')
  and has_column_privilege('anon', 'public.care_profiles', 'verification_status', 'SELECT'));
select t.ok('visitors cannot read listing editor ids or note',
  not has_column_privilege('anon', 'public.care_listings', 'created_by', 'SELECT')
  and not has_column_privilege('anon', 'public.care_listings', 'verified_by', 'SELECT')
  and not has_column_privilege('anon', 'public.care_listings', 'verified_note', 'SELECT'));
select t.ok('visitors can read public listing fields incl. phone',
  has_column_privilege('anon', 'public.care_listings', 'phone', 'SELECT') and has_column_privilege('anon', 'public.care_listings', 'verified_at', 'SELECT'));
select t.ok('signed-in users keep owner_id (own profile editor)', has_column_privilege('authenticated', 'public.care_profiles', 'owner_id', 'SELECT'));
-- The exact column lists the app uses for visitors still work.
set role anon;
select t.ok('public doctors query works for visitors',
  t.rows('select id, kind, name, specialty, town, district, phone, timings, about, emergency, insurance_desk, lab_pickup, published, verification_status, updated_at from public.care_profiles where published') >= 0);
select t.ok('public listings query works for visitors',
  t.rows('select id, kind, name, district, town, address, phone, open_24x7, home_collection, services, timings, verification_status, verified_at, active from public.care_listings') >= 0);
select t.ok('visitors selecting owner_id are refused', t.fails('select owner_id from public.care_profiles'));
reset role;
