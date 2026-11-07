-- Hide internal account ids and editor notes from signed-out visitors (Lovable security scan, 7 Nov 2026).
-- The public directory itself (names, towns, phone numbers people call, timings, verification badge) stays public.
-- care_profiles: visitors no longer see owner_id (the doctor's/hospital's login account id).
-- care_listings: visitors no longer see created_by / verified_by (directory editor account ids) or verified_note.
-- Signed-in users and RLS policies are unchanged. No rows change.
revoke select on public.care_profiles from anon;
grant select (id, kind, name, specialty, town, district, phone, timings, about, emergency, insurance_desk,
              lab_pickup, published, verification_status, created_at, updated_at)
  on public.care_profiles to anon;

revoke select on public.care_listings from anon;
grant select (id, kind, name, district, town, address, phone, open_24x7, home_collection, services, timings,
              verification_status, verified_at, active, created_at, updated_at)
  on public.care_listings to anon;
