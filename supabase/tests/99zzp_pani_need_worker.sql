-- పనివారు కావాలి (20261212170000_pani_need_worker). Synthetic numbers only.
reset role;
select t.as_user(null);
select t.ok('need: visitors cannot read requests', t.fails($$select * from public.pn_requests$$));
select t.ok('need: visitors cannot call pn_need_save_svc', t.fails($$select public.pn_need_save_svc('919000007001', '{"skill":"plumb"}')$$));
select t.as_user('00000000-0000-0000-0000-0000000f9001');
select t.ok('need: signed-in cannot read offers', t.fails($$select * from public.pn_offers$$));
select t.ok('need: signed-in cannot read the board', t.fails($$select public.pn_board_svc('919000007002')$$));
select t.ok('need: signed-in cannot offer', t.fails($$select public.pn_offer_svc(gen_random_uuid(), '919000007002')$$));

reset role;
set role service_role;
insert into public.pn_workers(phone, name, work, village, avail, skills) values
  ('919000007002', 'Plumber A', 'other', 'Karimnagar', 'daily', '{plumb}'),
  ('919000007003', 'Plumber far', 'plumb', 'Warangal', 'daily', '{}'),
  ('919000007004', 'Any worker', 'any', 'karimnagar', 'daily', '{}'),
  ('919000007005', 'Painter', 'paint', 'Karimnagar', 'daily', '{}');
select t.ok('need: skills saved', (select public.pn_skill_svc('919000007005', '{paint,welder}')->>'ok') = 'true');
select t.ok('need: more than 3 skills refused', (select public.pn_skill_svc('919000007005', '{a_a,b_b,c_c,d_d}')->>'reason') = 'bad_value');
select t.ok('need: skill only = still a draft', (select public.pn_need_save_svc('919000007001', '{"skill":"plumb","name":"Suresh"}')->>'opened') = 'false');
select t.ok('need: skill + place without when = still a draft', (select public.pn_need_save_svc('919000007001', '{"village":"Karimnagar"}')->>'opened') = 'false');
select t.ok('need: draft visible while waiting', (select public.pn_need_get_svc('919000007001')->>'skill') = 'plumb');
create temp table opened as select public.pn_need_save_svc('919000007001', '{"urgency":"now"}') j;
select t.ok('need: when opens it', (select j->>'opened' from opened) = 'true');
select t.ok('need: now lasts 3 hours', (select expires_at between now() + interval '170 minutes' and now() + interval '190 minutes' from public.pn_requests where id = (select (j->>'id')::uuid from opened)));
select t.ok('need: worker board shows the alert', (select public.pn_board_svc('919000007002')->0->>'id') = (select j->>'id' from opened));
select t.ok('need: board has no phone numbers', (select public.pn_board_svc('919000007002')::text !~ '9190000070'));
select t.ok('need: far worker board empty', (select jsonb_array_length(public.pn_board_svc('919000007003'))) = 0);
select t.ok('need: view shows the asker name, no number', (select public.pn_view_svc((select (j->>'id')::uuid from opened))->>'name') = 'Suresh'
  and (select public.pn_view_svc((select (j->>'id')::uuid from opened))::text !~ '9190000070'));
select t.ok('need: plumber in the same village matched', (select j->'workers' ? '919000007002' from opened));
select t.ok('need: any-work worker matched (village case ignored)', (select j->'workers' ? '919000007004' from opened));
select t.ok('need: far plumber not matched', not (select j->'workers' ? '919000007003' from opened));
select t.ok('need: painter not matched', not (select j->'workers' ? '919000007005' from opened));
select t.ok('need: no draft after opening', (select public.pn_need_get_svc('919000007001')->>'id') is null);
create temp table off as select public.pn_offer_svc((select (j->>'id')::uuid from opened), '919000007002') j;
select t.ok('need: worker offer returns the asker', (select j->>'asker' from off) = '919000007001');
select t.ok('need: asker cannot offer on own request', (select public.pn_offer_svc((select (j->>'id')::uuid from opened), '919000007001')->>'reason') = 'own');
select t.ok('need: someone else cannot take the numbers', (select public.pn_share_svc((select (j->>'offer')::uuid from off), '919000007009')->>'reason') = 'not_yours');
select t.ok('need: asker gets both numbers', (select public.pn_share_svc((select (j->>'offer')::uuid from off), '919000007001')->>'worker') = '919000007002');
create temp table enq as select public.pn_need_save_svc('919000007001', '{"skill":"paint","urgency":"enquiry"}') j;
select t.ok('need: place remembered (asked once)', (select j->>'opened' from enq) = 'true' and (select j->>'place' from enq) = 'Karimnagar');
select t.ok('need: enquiry is not pushed', (select jsonb_array_length(j->'workers') from enq) = 0);
select t.ok('need: enquiry lasts 7 days', (select expires_at > now() + interval '6 days' from public.pn_requests where id = (select (j->>'id')::uuid from enq)));
select public.pn_need_save_svc('919000007001', '{"skill":"farm","urgency":"today"}');
select t.ok('need: a fourth open request is refused', (select public.pn_need_save_svc('919000007001', '{"skill":"cook","urgency":"today"}')->>'reason') = 'too_many');
select t.ok('need: unknown urgency refused', (select public.pn_need_save_svc('919000007011', '{"urgency":"later"}')->>'reason') = 'bad_value');
reset role;
update public.pn_requests set expires_at = now() - interval '1 minute' where phone = '919000007001';
set role service_role;
select t.ok('need: expired request takes no offers', (select public.pn_offer_svc((select (j->>'id')::uuid from opened), '919000007004')->>'reason') = 'closed');
reset role;
