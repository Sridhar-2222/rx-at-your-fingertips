-- Jobs split (20261212180000_pani_jobs). Synthetic numbers only.
reset role;
select t.as_user('00000000-0000-0000-0000-0000000f9101');
select t.ok('jobs: signed-in cannot call pn_save_svc', t.fails($$select public.pn_save_svc('919000008001', '{"category":"qualified"}')$$));
reset role;
set role service_role;
select t.ok('jobs: category + detail step saved', (select public.pn_save_svc('919000008001', '{"work":"other","category":"qualified","step":"detail"}')->>'ok') = 'true');
select t.ok('jobs: step detail visible', (select public.pn_get_svc('919000008001')->>'step') = 'detail');
select t.ok('jobs: detail saved', (select public.pn_save_svc('919000008001', '{"detail":"Degree, accounts job","step":null}')->>'ok') = 'true');
select t.ok('jobs: get shows category and detail', (select public.pn_get_svc('919000008001')->>'detail') = 'Degree, accounts job' and (select public.pn_get_svc('919000008001')->>'category') = 'qualified');
select t.ok('jobs: unknown category refused', (select public.pn_save_svc('919000008001', '{"category":"astrology"}')->>'reason') = 'bad_value');
select t.ok('jobs: old steps still allowed', (select public.pn_save_svc('919000008001', '{"step":"village_say"}')->>'ok') = 'true');
reset role;
