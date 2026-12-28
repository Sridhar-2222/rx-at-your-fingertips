-- 28 Dec 2026, PR #852, DRAFT / NOT APPLIED.
-- Anonymous code until employer shortlist and seeker YES. The old RPC returned profile.name
-- for every application status. Preserve the existing RPC, caller ownership, and grants; explicitly
-- project only relevant job fields, and release name/number only after the existing shared status.
-- Rollback: restore the previous hj_web_applicants definition from 20261206183326_hj_web_jobs.sql
-- only with the owner's approval (would restore the pre-consent name leak).
create or replace function public.hj_web_applicants(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n text := public.hj_my_number(); j public.hj_wa_jobs;
begin
  if auth.uid() is null or n is null then raise exception 'not_linked'; end if;
  select * into j from public.hj_wa_jobs
    where code = upper(btrim(coalesce(p_code, ''))) and employer_number = n;
  if j.id is null then raise exception 'not_your_job'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id', a.id, 'status', a.status, 'code', p.code, 'verified', p.status = 'verified',
    'profile', case when p.profile is null then null else jsonb_strip_nulls(jsonb_build_object(
      'title', p.profile -> 'title',
      'town', p.profile -> 'town',
      'qualification', p.profile -> 'qualification',
      'experience_years', p.profile -> 'experience_years',
      'expected_salary', p.profile -> 'expected_salary',
      'shift', p.profile -> 'shift',
      'languages', p.profile -> 'languages',
      'skills', p.profile -> 'skills',
      'name', case when a.status = 'shared' then p.profile -> 'name' end
    )) end,
    'phone', case when a.status = 'shared' then '+' || a.seeker_number end
  ) order by a.created_at)
  from public.hj_wa_applications a left join public.hj_wa_profiles p on p.wa_number = a.seeker_number
  where a.job_id = j.id), '[]'::jsonb);
end $$;

revoke all on function public.hj_web_applicants(text) from public, anon, authenticated;
grant execute on function public.hj_web_applicants(text) to authenticated;
