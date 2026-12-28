-- Local/staging only, synthetic numbers and profiles. Never execute against production.
reset role;
insert into auth.users (id, email) values
 ('00000000-0000-0000-0000-0000000f8521','hj852-employer@example.invalid'),
 ('00000000-0000-0000-0000-0000000f8522','hj852-seeker@example.invalid'),
 ('00000000-0000-0000-0000-0000000f8523','hj852-other@example.invalid');
insert into public.wa_links(user_id,wa_number) values
 ('00000000-0000-0000-0000-0000000f8521','919000085201'),
 ('00000000-0000-0000-0000-0000000f8522','919000085202'),
 ('00000000-0000-0000-0000-0000000f8523','919000085203');
insert into public.hj_wa_jobs(code,employer_number,title,place) values
 ('JB-PR852-A','919000085201','Test technician','Test town'),
 ('JB-PR852-B','919000085201','Test assistant','Test town');
insert into public.hj_wa_profiles(wa_number,code,profile) values
 ('919000085202','HJ-PR852-A','{"name":"Synthetic Candidate","title":"Technician","town":"Test town","experience_years":2,"past_work":"Private record","unexpected_contact":"hidden"}');
select t.as_user(null);
select t.ok('jobs privacy: anon cannot invoke applicants', t.fails($$select public.hj_web_applicants('JB-PR852-A')$$));
select t.as_user('00000000-0000-0000-0000-0000000f8522');
select t.ok('jobs privacy: apply with resume', public.hj_web_apply('JB-PR852-A') = 'ok');
select t.ok('jobs privacy: second application', public.hj_web_apply('JB-PR852-B') = 'ok');
select t.ok('jobs privacy: applicant cannot inspect employer applicants', t.fails($$select public.hj_web_applicants('JB-PR852-A')$$));
select t.as_user('00000000-0000-0000-0000-0000000f8523');
select t.ok('jobs privacy: unrelated linked account cannot read applicants', t.fails($$select public.hj_web_applicants('JB-PR852-A')$$));
select t.as_user('00000000-0000-0000-0000-0000000f8521');
select t.ok('jobs privacy: employer sees anonymous code and relevant role', public.hj_web_applicants('JB-PR852-A')->0->>'code' = 'HJ-PR852-A' and public.hj_web_applicants('JB-PR852-A')->0->'profile'->>'title' = 'Technician');
select t.ok('jobs privacy: before shortlist neither name nor phone returned', public.hj_web_applicants('JB-PR852-A')->0->'profile'->>'name' is null and public.hj_web_applicants('JB-PR852-A')->0->>'phone' is null);
select t.ok('jobs privacy: private and unknown fields excluded', not (public.hj_web_applicants('JB-PR852-A')->0->'profile' ? 'past_work') and not (public.hj_web_applicants('JB-PR852-A')->0->'profile' ? 'unexpected_contact'));
select t.ok('jobs privacy: employer shortlists A', public.hj_web_shortlist((public.hj_web_applicants('JB-PR852-A')->0->>'id')::uuid));
select t.ok('jobs privacy: employer shortlists B', public.hj_web_shortlist((public.hj_web_applicants('JB-PR852-B')->0->>'id')::uuid));
select t.ok('jobs privacy: shortlist alone is insufficient', public.hj_web_applicants('JB-PR852-A')->0->'profile'->>'name' is null and public.hj_web_applicants('JB-PR852-A')->0->>'phone' is null);
reset role;
create temp table hj_privacy_ids as select j.code, a.id from public.hj_wa_applications a join public.hj_wa_jobs j on j.id=a.job_id where j.code in ('JB-PR852-A','JB-PR852-B');
grant select on hj_privacy_ids to authenticated;
select t.as_user('00000000-0000-0000-0000-0000000f8522');
select t.ok('jobs privacy: seeker consents to A', public.hj_web_answer((select id from hj_privacy_ids where code='JB-PR852-A'), true));
select t.ok('jobs privacy: seeker declines B', public.hj_web_answer((select id from hj_privacy_ids where code='JB-PR852-B'), false));
select t.as_user('00000000-0000-0000-0000-0000000f8521');
select t.ok('jobs privacy: shared A discloses consented name and number', public.hj_web_applicants('JB-PR852-A')->0->'profile'->>'name' = 'Synthetic Candidate' and public.hj_web_applicants('JB-PR852-A')->0->>'phone' = '+919000085202');
select t.ok('jobs privacy: declined B is still anonymous', public.hj_web_applicants('JB-PR852-B')->0->'profile'->>'name' is null and public.hj_web_applicants('JB-PR852-B')->0->>'phone' is null);
reset role;
