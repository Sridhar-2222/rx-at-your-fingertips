-- Jobs on the app page (owner, 6 Dec 2026: "our major function shifts to app. Why do we need to do all these 1 to 4
-- formalities?" → "go ahead with the app page jobs"). The WhatsApp bot only hands out a one-time signed-in link
-- (/go/<code>, wa_go_create) to /work/me (job seeker) or /work/hire (employer); the work happens on the page.
-- The page knows the person by the WhatsApp number linked to the signed-in account (wa_links), never by a number typed in.
-- Same tables as the bot (hj_wa_profiles / hj_wa_jobs / hj_wa_applications), so chat and page see one set of data.
-- Additive: functions only, no table change. Rules mirrored in src/lib/hj-web.ts (bun test). Rollback at the bottom.

-- The signed-in person's WhatsApp number, or null (an email-only account is not linked to WhatsApp).
create or replace function public.hj_my_number() returns text
language sql stable security definer set search_path = public as $$
  select l.wa_number from public.wa_links l where l.user_id = auth.uid() limit 1;
$$;

-- Ten known resume fields, cleaned like the resume edit page (hj_edit_save): short, no web addresses, no phone numbers.
create or replace function public.hj_clean_profile(p_profile jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare k text; v text; clean jsonb := '{}'::jsonb; yrs integer;
  maxlen jsonb := '{"name":60,"title":80,"qualification":120,"past_work":600,"skills":300,"town":60,"expected_salary":60,"shift":60,"languages":100}';
begin
  if p_profile is null or jsonb_typeof(p_profile) <> 'object' then raise exception 'bad_profile'; end if;
  for k in select jsonb_object_keys(maxlen) loop
    if p_profile ? k then
      v := btrim(coalesce(p_profile ->> k, ''));
      if char_length(v) > (maxlen ->> k)::integer then raise exception 'too_long'; end if;
      if v ~* '(https?:|www\.|\.com|\.in/|@)' or regexp_replace(v, '[\s\-]', '', 'g') ~ '\d{10}' then raise exception 'no_links_or_numbers'; end if;
      clean := clean || jsonb_build_object(k, v);
    end if;
  end loop;
  if p_profile ? 'experience_years' then
    if jsonb_typeof(p_profile -> 'experience_years') = 'null' then clean := clean || '{"experience_years":null}'::jsonb;
    else
      begin yrs := (p_profile ->> 'experience_years')::integer; exception when others then raise exception 'bad_years'; end;
      if yrs not between 0 and 60 then raise exception 'bad_years'; end if;
      clean := clean || jsonb_build_object('experience_years', yrs);
    end if;
  end if;
  return clean;
end $$;

-- Short free text for job posts: same checks (no links, no phone numbers: contact goes only through the shortlist).
create or replace function public.hj_clean_text(p_text text, p_min integer, p_max integer) returns text
language plpgsql immutable set search_path = public as $$
declare v text := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
begin
  if char_length(v) < p_min then raise exception 'too_short'; end if;
  if char_length(v) > p_max then raise exception 'too_long'; end if;
  if v ~* '(https?:|www\.|\.com|\.in/|@)' or regexp_replace(v, '[\s\-]', '', 'g') ~ '\d{10}' then raise exception 'no_links_or_numbers'; end if;
  return v;
end $$;

-- Everything one page needs: my resume, open jobs, my applications, my posted jobs with applicant counts.
create or replace function public.hj_web_me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare n text := public.hj_my_number();
begin
  if n is null then return jsonb_build_object('linked', false); end if;
  return jsonb_build_object(
    'linked', true,
    'profile', (select jsonb_build_object('code', p.code, 'status', p.status, 'profile', p.profile, 'has_proof', cardinality(p.proof_paths) > 0)
                from public.hj_wa_profiles p where p.wa_number = n),
    'jobs', coalesce((select jsonb_agg(jsonb_build_object('code', j.code, 'title', j.title, 'place', j.place, 'pay', j.pay, 'note', j.note,
                'mine', j.employer_number = n,
                'applied', exists (select 1 from public.hj_wa_applications a where a.job_id = j.id and a.seeker_number = n))
                order by j.created_at desc)
              from (select * from public.hj_wa_jobs where status = 'open' and closes_at > now() order by created_at desc limit 100) j), '[]'::jsonb),
    'applications', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'code', j.code, 'title', j.title, 'place', j.place, 'pay', j.pay,
                'status', a.status, 'open', j.status = 'open' and j.closes_at > now()) order by a.created_at desc)
              from public.hj_wa_applications a join public.hj_wa_jobs j on j.id = a.job_id where a.seeker_number = n), '[]'::jsonb),
    'posted', coalesce((select jsonb_agg(jsonb_build_object('code', j.code, 'title', j.title, 'place', j.place, 'pay', j.pay, 'note', j.note,
                'open', j.status = 'open' and j.closes_at > now(),
                'applicants', (select count(*) from public.hj_wa_applications a where a.job_id = j.id)) order by j.created_at desc)
              from public.hj_wa_jobs j where j.employer_number = n), '[]'::jsonb));
end $$;

-- Save my resume (new or changed). A new one needs a name and the job wanted. Returns the HJ code.
create or replace function public.hj_web_save_profile(p_profile jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare n text := public.hj_my_number(); clean jsonb := public.hj_clean_profile(p_profile); c text;
begin
  if n is null then raise exception 'not_linked'; end if;
  if exists (select 1 from public.hj_wa_profiles where wa_number = n) then
    update public.hj_wa_profiles set profile = profile || clean, updated_at = now() where wa_number = n returning code into c;
  else
    if coalesce(clean ->> 'name', '') = '' or coalesce(clean ->> 'title', '') = '' then raise exception 'name_and_job_needed'; end if;
    insert into public.hj_wa_profiles (wa_number, profile) values (n, clean) returning code into c;
  end if;
  return c;
end $$;

-- Apply to an open job with my saved resume. The employer sees my resume, never my number, until I agree.
create or replace function public.hj_web_apply(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare n text := public.hj_my_number(); j public.hj_wa_jobs;
begin
  if n is null then return 'not_linked'; end if;
  select * into j from public.hj_wa_jobs where code = upper(btrim(coalesce(p_code, '')));
  if j.id is null or j.status <> 'open' or j.closes_at <= now() then return 'closed'; end if;
  if j.employer_number = n then return 'own'; end if;
  if not exists (select 1 from public.hj_wa_profiles where wa_number = n) then return 'no_profile'; end if;
  if (select count(*) from public.hj_wa_applications where seeker_number = n and created_at > now() - interval '1 day') >= 30 then return 'too_many'; end if;
  insert into public.hj_wa_applications (job_id, seeker_number) values (j.id, n) on conflict (job_id, seeker_number) do nothing;
  if not found then return 'again'; end if;
  return 'ok';
end $$;

-- Seeker answers a shortlist: share my number with that employer (shared) or not (declined).
create or replace function public.hj_web_answer(p_application uuid, p_share boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare n text := public.hj_my_number();
begin
  if n is null then raise exception 'not_linked'; end if;
  update public.hj_wa_applications set status = case when p_share then 'shared' else 'declined' end, updated_at = now()
    where id = p_application and seeker_number = n and status = 'shortlisted';
  return found;
end $$;

-- Employer: post a job (at most 10 open at once, like the bot).
create or replace function public.hj_web_post_job(p_title text, p_place text, p_pay text, p_note text) returns text
language plpgsql security definer set search_path = public as $$
declare n text := public.hj_my_number(); c text;
begin
  if n is null then raise exception 'not_linked'; end if;
  if (select count(*) from public.hj_wa_jobs where employer_number = n and status = 'open' and closes_at > now()) >= 10 then raise exception 'too_many'; end if;
  insert into public.hj_wa_jobs (employer_number, title, place, pay, note)
    values (n, public.hj_clean_text(p_title, 2, 60), public.hj_clean_text(p_place, 2, 40),
            public.hj_clean_text(p_pay, 0, 30), public.hj_clean_text(p_note, 0, 300))
    returning code into c;
  return c;
end $$;

-- Employer: close my job.
create or replace function public.hj_web_close_job(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare n text := public.hj_my_number();
begin
  if n is null then raise exception 'not_linked'; end if;
  update public.hj_wa_jobs set status = 'closed' where code = upper(btrim(coalesce(p_code, ''))) and employer_number = n and status = 'open';
  return found;
end $$;

-- Employer: who applied to my job. Resume fields and HJ code; the phone number only after the seeker said yes (shared).
create or replace function public.hj_web_applicants(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare n text := public.hj_my_number(); j public.hj_wa_jobs;
begin
  if n is null then raise exception 'not_linked'; end if;
  select * into j from public.hj_wa_jobs where code = upper(btrim(coalesce(p_code, ''))) and employer_number = n;
  if j.id is null then raise exception 'not_your_job'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'status', a.status, 'code', p.code, 'verified', p.status = 'verified',
      'profile', p.profile - 'past_work', 'phone', case when a.status = 'shared' then '+' || a.seeker_number end) order by a.created_at)
    from public.hj_wa_applications a left join public.hj_wa_profiles p on p.wa_number = a.seeker_number where a.job_id = j.id), '[]'::jsonb);
end $$;

-- Employer: shortlist an applicant (the seeker is then asked on their page whether to share their number).
create or replace function public.hj_web_shortlist(p_application uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare n text := public.hj_my_number();
begin
  if n is null then raise exception 'not_linked'; end if;
  update public.hj_wa_applications a set status = 'shortlisted', updated_at = now()
    from public.hj_wa_jobs j
    where a.id = p_application and a.job_id = j.id and j.employer_number = n and a.status = 'applied';
  return found;
end $$;

revoke all on function public.hj_my_number(), public.hj_clean_profile(jsonb), public.hj_clean_text(text, integer, integer),
  public.hj_web_me(), public.hj_web_save_profile(jsonb), public.hj_web_apply(text), public.hj_web_answer(uuid, boolean),
  public.hj_web_post_job(text, text, text, text), public.hj_web_close_job(text), public.hj_web_applicants(text),
  public.hj_web_shortlist(uuid) from public, anon, authenticated;
grant execute on function public.hj_web_me(), public.hj_web_save_profile(jsonb), public.hj_web_apply(text), public.hj_web_answer(uuid, boolean),
  public.hj_web_post_job(text, text, text, text), public.hj_web_close_job(text), public.hj_web_applicants(text),
  public.hj_web_shortlist(uuid) to authenticated;

-- The bot may hand out signed-in links to the two job pages.
create or replace function public.wa_go_path_ok(p_path text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(p_path, '') in (
    '/pharmacy', '/purchase-invoice', '/sales-bill', '/business-app', '/gst-books', '/gst-purchase',
    '/stock-book', '/today', '/orders', '/shortages', '/photo-pilot',
    '/my-health', '/my-records', '/my-day', '/medicine-times', '/appointments',
    '/vault', '/vault/saved', '/vault/documents', '/vault/shops', '/p',
    '/chemist', '/doctor', '/hospital', '/hospital-desk', '/patient-register', '/patient-orders', '/my-shops',
    '/transport', '/customer-app', '/gst-invoice', '/sanatana-drive', '/rx-desk',
    '/work/me', '/work/hire'
  )
  or coalesce(p_path, '') ~ '^/vault/r/(chemist|hospital|doctor|patient|driver|passenger|owner|customer)$';
$$;
revoke all on function public.wa_go_path_ok(text) from public, anon, authenticated;
grant execute on function public.wa_go_path_ok(text) to service_role;

-- Rollback (by hand, if ever needed):
--   drop function public.hj_web_me(), public.hj_web_save_profile(jsonb), public.hj_web_apply(text), public.hj_web_answer(uuid, boolean),
--     public.hj_web_post_job(text, text, text, text), public.hj_web_close_job(text), public.hj_web_applicants(text),
--     public.hj_web_shortlist(uuid), public.hj_clean_text(text, integer, integer), public.hj_clean_profile(jsonb), public.hj_my_number();
--   then re-run supabase/migrations/20261205110000_wa_go_rx_desk.sql for wa_go_path_ok.


create temp table _r(step text, val text) on commit drop;
grant all on _r to authenticated;
insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at) values
 ('00000000-0000-4000-8000-0000000000a1','00000000-0000-0000-0000-000000000000','authenticated','authenticated','hjtest-a@wa.rxfingertip.invalid', now(), now()),
 ('00000000-0000-4000-8000-0000000000b2','00000000-0000-0000-0000-000000000000','authenticated','authenticated','hjtest-b@wa.rxfingertip.invalid', now(), now()),
 ('00000000-0000-4000-8000-0000000000c3','00000000-0000-0000-0000-000000000000','authenticated','authenticated','hjtest-c@wa.rxfingertip.invalid', now(), now());
insert into public.wa_links(user_id, wa_number) values
 ('00000000-0000-4000-8000-0000000000a1','919999900001'), ('00000000-0000-4000-8000-0000000000b2','919999900002');
-- employer B posts
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b2","role":"authenticated"}', true);
insert into _r select 'b_post', public.hj_web_post_job('Lorry driver','Karimnagar','15000','Day shift');
insert into _r select 'b_post_phone', (select case when true then 'x' end);
do $$ begin perform public.hj_web_post_job('Driver','KNR','','call 9848012345'); insert into _r values('b_post_phone_refused','NO'); exception when others then insert into _r values('b_post_phone_refused', sqlerrm); end $$;
-- seeker A
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
insert into _r select 'a_apply_noprofile', public.hj_web_apply((select val from _r where step='b_post'));
do $$ begin perform public.hj_web_save_profile('{"name":"Test"}'); insert into _r values('a_new_needs_job','NO'); exception when others then insert into _r values('a_new_needs_job', sqlerrm); end $$;
insert into _r select 'a_save', public.hj_web_save_profile('{"name":"Test Seeker","title":"Lorry driver","town":"Maddelapalli","expected_salary":"15000","experience_years":3,"qualification":"10th class"}');
insert into _r select 'a_apply', public.hj_web_apply((select val from _r where step='b_post'));
insert into _r select 'a_apply_again', public.hj_web_apply((select val from _r where step='b_post'));
insert into _r select 'a_me_jobs_applied', (public.hj_web_me()->'jobs'->0->>'applied');
insert into _r select 'a_cannot_see_applicants', (select 'x');
do $$ begin perform public.hj_web_applicants((select val from _r where step='b_post')); insert into _r values('a_applicants_refused','NO'); exception when others then insert into _r values('a_applicants_refused', sqlerrm); end $$;
-- employer B sees applicant without phone, shortlists
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b2","role":"authenticated"}', true);
insert into _r select 'b_applicants_phone_before', coalesce(public.hj_web_applicants((select val from _r where step='b_post'))->0->>'phone','(none)');
insert into _r select 'b_applicant_name', public.hj_web_applicants((select val from _r where step='b_post'))->0->'profile'->>'name';
insert into _r select 'b_shortlist', public.hj_web_shortlist((public.hj_web_applicants((select val from _r where step='b_post'))->0->>'id')::uuid)::text;
insert into _r select 'b_own_apply', public.hj_web_apply((select val from _r where step='b_post'));
-- seeker A shares number
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
insert into _r select 'a_status', public.hj_web_me()->'applications'->0->>'status';
insert into _r select 'a_share', public.hj_web_answer((public.hj_web_me()->'applications'->0->>'id')::uuid, true)::text;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000b2","role":"authenticated"}', true);
insert into _r select 'b_phone_after', public.hj_web_applicants((select val from _r where step='b_post'))->0->>'phone';
insert into _r select 'b_close', public.hj_web_close_job((select val from _r where step='b_post'))::text;
-- unlinked account C
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000c3","role":"authenticated"}', true);
insert into _r select 'c_linked', public.hj_web_me()->>'linked';
insert into _r select 'c_apply', public.hj_web_apply('JB-1');
reset role;
insert into _r select 'anon_can_me', has_function_privilege('anon','public.hj_web_me()','execute')::text;
insert into _r select 'auth_can_mynumber', has_function_privilege('authenticated','public.hj_my_number()','execute')::text;
insert into _r select 'path_ok', public.wa_go_path_ok('/work/me')::text || ',' || public.wa_go_path_ok('/work/hire')::text || ',' || public.wa_go_path_ok('/work/x')::text || ',' || public.wa_go_path_ok('/rx-desk')::text;

do $$ begin raise exception 'DRYRUN_RESULT %', (select json_agg(json_build_object(step,val)) from _r); end $$;
