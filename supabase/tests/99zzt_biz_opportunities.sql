-- వ్యాపార అవకాశాలు (20261212220000_biz_opportunities). Synthetic numbers only.
reset role;
select t.as_user(null);
select t.ok('bo: visitors cannot read posts', t.fails($$select * from public.bo_posts$$));
select t.ok('bo: visitors cannot list', t.fails($$select public.bo_list_svc('919000008001')$$));
select t.as_user('00000000-0000-0000-0000-0000000f9101');
select t.ok('bo: signed-in cannot read interests', t.fails($$select * from public.bo_interests$$));
select t.ok('bo: signed-in cannot post', t.fails($$select public.bo_start_svc('919000008001', 'offer', 'X')$$));

reset role;
set role service_role;
select t.ok('bo: start a draft', (select public.bo_start_svc('919000008001', 'offer', 'Ravi')->>'ok') = 'true');
select t.ok('bo: draft kind remembered', (select public.bo_draft_svc('919000008001')->>'kind') = 'offer');
select t.ok('bo: phone number refused', (select public.bo_publish_svc('919000008001', 'Call 98765 43210 for seeds', null)->>'reason') = 'phone');
select t.ok('bo: medicine refused', (select public.bo_publish_svc('919000008001', 'Dolo tablet stock for sale', null)->>'reason') = 'medicine');
select t.ok('bo: link refused', (select public.bo_publish_svc('919000008001', 'see https://x.example', null)->>'reason') = 'link');
select t.ok('bo: publish', (select public.bo_publish_svc('919000008001', 'Cotton seeds 10 quintals, Karimnagar', 'Karimnagar')->>'ok') = 'true');
select t.ok('bo: no draft after publish', (select public.bo_draft_svc('919000008001')) = '{}'::jsonb);
select t.ok('bo: lasts 30 days', (select expires_at between now() + interval '29 days' and now() + interval '31 days' from public.bo_posts where phone = '919000008001' and status = 'open'));
select t.ok('bo: others see it', (select jsonb_array_length(public.bo_list_svc('919000008002'))) = 1);
select t.ok('bo: own post not in own list', (select jsonb_array_length(public.bo_list_svc('919000008001'))) = 0);
select t.ok('bo: list has no numbers', (select public.bo_list_svc('919000008002')::text !~ '9190000080'));
select t.ok('bo: mine shows it', (select jsonb_array_length(public.bo_mine_svc('919000008001'))) = 1);
create temp table bo_p as select id from public.bo_posts where phone = '919000008001' and status = 'open';
select t.ok('bo: view has name, no number', (select public.bo_view_svc((select id from bo_p))->>'name') = 'Ravi'
  and (select public.bo_view_svc((select id from bo_p))::text !~ '9190000080'));
select t.ok('bo: own interest refused', (select public.bo_interest_svc((select id from bo_p), '919000008001', 'Ravi')->>'reason') = 'own');
create temp table bo_i as select public.bo_interest_svc((select id from bo_p), '919000008002', 'Sita') j;
select t.ok('bo: interest returns the poster for the bot', (select j->>'owner' from bo_i) = '919000008001');
select t.ok('bo: interest twice = one row', (select public.bo_interest_svc((select id from bo_p), '919000008002', 'Sita')->>'interest') = (select j->>'interest' from bo_i));
select t.ok('bo: only the poster can share', (select public.bo_share_svc((select (j->>'interest')::uuid from bo_i), '919000008003')->>'ok') = 'false');
select t.ok('bo: poster shares numbers', (select public.bo_share_svc((select (j->>'interest')::uuid from bo_i), '919000008001')->>'other') = '919000008002');
select public.bo_start_svc('919000008001', 'need', 'Ravi'); select public.bo_publish_svc('919000008001', 'Need 50 litres milk daily, Karimnagar', 'Karimnagar');
select public.bo_start_svc('919000008001', 'need', 'Ravi'); select public.bo_publish_svc('919000008001', 'Need a tractor for 2 days', null);
select t.ok('bo: fourth open post refused', (select public.bo_start_svc('919000008001', 'offer', 'Ravi')->>'reason') = 'too_many');
select t.ok('bo: others cannot close', (select public.bo_close_svc((select id from bo_p), '919000008002')->>'ok') = 'false');
select t.ok('bo: poster closes', (select public.bo_close_svc((select id from bo_p), '919000008001')->>'ok') = 'true');
select t.ok('bo: closed post not viewable', (select public.bo_view_svc((select id from bo_p))->>'ok') = 'false');
reset role;
