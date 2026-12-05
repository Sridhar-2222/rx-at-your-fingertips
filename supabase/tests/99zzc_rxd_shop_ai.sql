-- Rx Desk AI (20261205100000_rxd_shop_ai). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000d1e01', 'rxa-owner@example.test'),
  ('00000000-0000-0000-0000-0000000d1e02', 'rxa-pharm@example.test'),
  ('00000000-0000-0000-0000-0000000d1e03', 'rxa-staff@example.test'),
  ('00000000-0000-0000-0000-0000000d1e04', 'rxa-other@example.test'),
  ('00000000-0000-0000-0000-0000000d1e05', 'rxa-platform@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-0000000d1e05') on conflict do nothing;
insert into public.businesses(id, kind, legal_name) values
  ('0000000d-0000-0000-0000-0000000001b1', 'chemist', 'Rxa Test Shop'),
  ('0000000d-0000-0000-0000-0000000001b2', 'chemist', 'Rxa Other Shop');
insert into public.business_members(business_id, user_id, role) values
  ('0000000d-0000-0000-0000-0000000001b1', '00000000-0000-0000-0000-0000000d1e01', 'owner'),
  ('0000000d-0000-0000-0000-0000000001b1', '00000000-0000-0000-0000-0000000d1e02', 'staff'),
  ('0000000d-0000-0000-0000-0000000001b1', '00000000-0000-0000-0000-0000000d1e03', 'staff'),
  ('0000000d-0000-0000-0000-0000000001b2', '00000000-0000-0000-0000-0000000d1e04', 'owner');
insert into public.patient_register(id, business_id, name, consent_at, consent_by, created_by) values
  ('0000000d-0000-0000-0000-0000000001c1', '0000000d-0000-0000-0000-0000000001b1', 'Test Patient', now(), '00000000-0000-0000-0000-0000000d1e01', '00000000-0000-0000-0000-0000000d1e01');
create temporary table rxax(k text primary key, v text);
grant all on rxax to authenticated, anon;

select t.ok('rxa: RLS on every new table', (select bool_and(relrowsecurity) from pg_class where oid in
  ('public.rxd_products'::regclass, 'public.rxd_composition_library'::regclass, 'public.rxd_owner_rules'::regclass, 'public.rxd_patient_purchases'::regclass,
   'public.rxd_questions'::regclass, 'public.rxd_feature_requests'::regclass, 'public.rxd_features'::regclass, 'public.rxd_feature_groups'::regclass, 'public.rxd_feature_grants'::regclass)));
select t.ok('rxa: visitors read nothing', not has_table_privilege('anon', 'public.rxd_products', 'SELECT') and not has_table_privilege('anon', 'public.rxd_patient_purchases', 'SELECT')
  and not has_table_privilege('anon', 'public.rxd_composition_library', 'SELECT') and not has_table_privilege('anon', 'public.rxd_feature_requests', 'SELECT'));
select t.ok('rxa: no direct writes for signed-in people', not has_table_privilege('authenticated', 'public.rxd_products', 'INSERT')
  and not has_table_privilege('authenticated', 'public.rxd_patient_purchases', 'INSERT') and not has_table_privilege('authenticated', 'public.rxd_owner_rules', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.rxd_composition_library', 'INSERT') and not has_table_privilege('authenticated', 'public.rxd_features', 'UPDATE'));
select t.ok('rxa: visitors cannot call the functions', not has_function_privilege('anon', 'public.rxd_save_product(uuid, uuid, jsonb)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.rxd_my_features(uuid)', 'EXECUTE'));
select t.ok('rxa: audit helper not callable by signed-in people', not has_function_privilege('authenticated', 'public.rxd_ai_log(uuid, text, uuid, text, jsonb)', 'EXECUTE'));

-- pure rules (same cases as rxd-ai.test.ts)
select t.ok('ingredients: good list accepted', public.rxd_ingredients_ok('[{"name":"paracetamol","strength":650,"unit":"mg"}]'));
select t.ok('ingredients: unit without strength refused', not public.rxd_ingredients_ok('[{"name":"paracetamol","unit":"mg"}]'));
select t.ok('ingredients: unknown unit refused', not public.rxd_ingredients_ok('[{"name":"paracetamol","strength":650,"unit":"tabs"}]'));
select t.ok('ingredients: capital letters refused (stored lower case)', not public.rxd_ingredients_ok('[{"name":"Paracetamol"}]'));
select t.ok('ingredients: extra key refused', not public.rxd_ingredients_ok('[{"name":"paracetamol","brand":"x"}]'));
select t.ok('composition key: sorted, 650 stays 650', public.rxd_composition_key('[{"name":"paracetamol","strength":650,"unit":"mg"},{"name":"caffeine","strength":50,"unit":"mg"}]') = 'caffeine 50 mg + paracetamol 650 mg');
select t.ok('composition key: 2.50 shown as 2.5', public.rxd_composition_key('[{"name":"x","strength":2.50,"unit":"mg"}]') = 'x 2.5 mg');
select t.ok('rule params: purchase limit', public.rxd_rule_params_ok('purchase_limit', '{"rupees":5000}') and not public.rxd_rule_params_ok('purchase_limit', '{"rupees":0}'));
select t.ok('rule params: weekly check needs weekday 0-6', public.rxd_rule_params_ok('weekly_check', '{"weekday":6,"what":"expiry"}') and not public.rxd_rule_params_ok('weekly_check', '{"weekday":7,"what":"expiry"}'));
select t.ok('rule params: note takes no params', not public.rxd_rule_params_ok('note', '{"x":1}'));

-- products: staff saves, composition is verified only by owner or pharmacist
select t.as_user('00000000-0000-0000-0000-0000000d1e01');
select t.ok('owner marks a qualified pharmacist', not t.fails($$select public.rxd_set_staff('0000000d-0000-0000-0000-0000000001b1', '00000000-0000-0000-0000-0000000d1e02', true)$$));
select t.as_user('00000000-0000-0000-0000-0000000d1e03');
insert into rxax values ('p1', public.rxd_save_product('0000000d-0000-0000-0000-0000000001b1', null,
  '{"product_name":"Dolo 650","manufacturer":"Micro Labs","form":"tablet","route":"oral","release":"ir","ingredients":[{"name":"paracetamol","strength":650,"unit":"mg"}],"mrp_paise":3200,"rack":"A3","source":"voice"}'));
insert into rxax values ('p2', public.rxd_save_product('0000000d-0000-0000-0000-0000000001b1', null,
  '{"product_name":"Calpol 650","form":"tablet","route":"oral","ingredients":[{"name":"paracetamol","strength":650,"unit":"mg"}],"rack":"B1"}'));
select t.ok('staff saves a product (unverified)', (select not composition_verified from public.rxd_products where id = (select v::uuid from rxax where k = 'p1')));
select t.ok('unknown field refused', t.fails($$select public.rxd_save_product('0000000d-0000-0000-0000-0000000001b1', null, '{"product_name":"X1","qty":5}')$$, 'bad_input'));
select t.ok('bad composition refused', t.fails($$select public.rxd_save_product('0000000d-0000-0000-0000-0000000001b1', null, '{"product_name":"X1","ingredients":[{"name":"para","unit":"mg"}]}')$$));
select t.ok('staff (not pharmacist) cannot verify', t.fails(format($$select public.rxd_verify_product(%L, true)$$, (select v from rxax where k = 'p1')), 'not_allowed'));
select t.ok('staff cannot save into another shop', t.fails($$select public.rxd_save_product('0000000d-0000-0000-0000-0000000001b2', null, '{"product_name":"X1"}')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000d1e02');
select t.ok('verify needs the tick', t.fails(format($$select public.rxd_verify_product(%L, false)$$, (select v from rxax where k = 'p1')), 'confirm_needed'));
select t.ok('pharmacist verifies the composition', public.rxd_verify_product((select v::uuid from rxax where k = 'p1'), true) = 'ok');
select t.ok('verify teaches the shared library (brand + composition only)', (select count(*) = 1 from public.rxd_composition_library where brand_key = 'dolo 650' and composition_key = 'paracetamol 650 mg'));
select t.ok('library has no shop or price columns', not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'rxd_composition_library'
  and column_name in ('business_id','mrp_paise','purchase_price_paise','rack','created_by','verified_by')));
select t.as_user('00000000-0000-0000-0000-0000000d1e03');
select t.ok('staff changes the composition', not t.fails(format($$select public.rxd_save_product('0000000d-0000-0000-0000-0000000001b1', %L, '{"ingredients":[{"name":"paracetamol","strength":500,"unit":"mg"}]}')$$, (select v from rxax where k = 'p1'))));
select t.ok('changing the composition clears the verified tick', (select not composition_verified and verified_at is null from public.rxd_products where id = (select v::uuid from rxax where k = 'p1')));
select t.ok('staff changes the rack', not t.fails(format($$select public.rxd_save_product('0000000d-0000-0000-0000-0000000001b1', %L, '{"rack":"A4"}')$$, (select v from rxax where k = 'p2'))));
select t.ok('changing the rack keeps other fields', (select rack = 'A4' and composition_key = 'paracetamol 650 mg' from public.rxd_products where id = (select v::uuid from rxax where k = 'p2')));
select t.as_user('00000000-0000-0000-0000-0000000d1e04');
select t.ok('another shop sees none of these products', (select count(*) = 0 from public.rxd_products));
select t.ok('another shop can read the shared library', (select count(*) >= 1 from public.rxd_composition_library where brand_key = 'dolo 650'));
select t.ok('another shop cannot change our product', t.fails(format($$select public.rxd_save_product('0000000d-0000-0000-0000-0000000001b2', %L, '{"rack":"Z"}')$$, (select v from rxax where k = 'p2')), 'not_allowed'));

-- owner rules
select t.as_user('00000000-0000-0000-0000-0000000d1e01');
insert into rxax values ('r1', public.rxd_save_rule('0000000d-0000-0000-0000-0000000001b1', null, 'purchase_limit', 'Tell me before buying more than 5000', '{"rupees":5000}'));
insert into rxax values ('r2', public.rxd_save_rule('0000000d-0000-0000-0000-0000000001b1', null, 'weekly_check', 'Check expiry every Saturday', '{"weekday":6,"what":"expiry"}'));
select t.ok('bad rule refused', t.fails($$select public.rxd_save_rule('0000000d-0000-0000-0000-0000000001b1', null, 'purchase_limit', 'xx limit', '{"rupees":"a"}')$$, 'bad_rule'));
select t.ok('owner changes a rule', not t.fails(format($$select public.rxd_save_rule('0000000d-0000-0000-0000-0000000001b1', %L, 'purchase_limit', 'Tell me above 8000', '{"rupees":8000}')$$, (select v from rxax where k = 'r1'))));
select t.as_user('00000000-0000-0000-0000-0000000d1e03');
select t.ok('staff can read the rules', (select count(*) = 2 from public.rxd_owner_rules));
select t.ok('staff cannot add rules', t.fails($$select public.rxd_save_rule('0000000d-0000-0000-0000-0000000001b1', null, 'note', 'Staff rule', '{}')$$, 'not_allowed'));
select t.ok('staff cannot revoke', t.fails(format($$select public.rxd_revoke_rule(%L)$$, (select v from rxax where k = 'r2')), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000d1e01');
select t.ok('owner revokes', public.rxd_revoke_rule((select v::uuid from rxax where k = 'r2')) = 'ok');
select t.ok('a revoked rule is kept as history', (select not active and revoked_at is not null from public.rxd_owner_rules where id = (select v::uuid from rxax where k = 'r2')));
select t.ok('a revoked rule cannot be edited', t.fails(format($$select public.rxd_save_rule('0000000d-0000-0000-0000-0000000001b1', %L, 'note', 'Back again', '{}')$$, (select v from rxax where k = 'r2')), 'not_allowed'));

-- patient purchase memory
select t.as_user('00000000-0000-0000-0000-0000000d1e03');
insert into rxax values ('pp1', public.rxd_add_patient_purchase('0000000d-0000-0000-0000-0000000001b1', '0000000d-0000-0000-0000-0000000001c1', 'Dolo 650', 2, 'strip', current_date - 180, (select v::uuid from rxax where k = 'p2'), null, null));
select t.ok('future date refused', t.fails($$select public.rxd_add_patient_purchase('0000000d-0000-0000-0000-0000000001b1', '0000000d-0000-0000-0000-0000000001c1', 'Dolo 650', 1, null, current_date + 10, null, null, null)$$, 'bad_date'));
select t.ok('zero quantity refused', t.fails($$select public.rxd_add_patient_purchase('0000000d-0000-0000-0000-0000000001b1', '0000000d-0000-0000-0000-0000000001c1', 'Dolo 650', 0, null, current_date, null, null, null)$$));
select t.ok('staff sees what they recorded', (select count(*) = 1 from public.rxd_patient_purchases));
select t.as_user('00000000-0000-0000-0000-0000000d1e02');
select t.ok('pharmacist sees the shop''s patient purchases', (select count(*) = 1 from public.rxd_patient_purchases));
select t.as_user('00000000-0000-0000-0000-0000000d1e04');
select t.ok('another shop sees no patient purchases', (select count(*) = 0 from public.rxd_patient_purchases));
select t.ok('another shop cannot record against our patient', t.fails($$select public.rxd_add_patient_purchase('0000000d-0000-0000-0000-0000000001b2', '0000000d-0000-0000-0000-0000000001c1', 'Dolo 650', 1, null, current_date, null, null, null)$$, 'no_consent'));
select t.as_user('00000000-0000-0000-0000-0000000d1e03');
select t.ok('staff cannot delete a patient purchase', t.fails(format($$select public.rxd_delete_patient_purchase(%L)$$, (select v from rxax where k = 'pp1')), 'not_allowed'));

-- staff questions
insert into rxax values ('q1', public.rxd_ask_owner('0000000d-0000-0000-0000-0000000001b1', 'Customer wants credit, allowed?'));
select t.ok('staff cannot answer', t.fails(format($$select public.rxd_answer_question(%L, 'yes')$$, (select v from rxax where k = 'q1')), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000d1e02');
select t.ok('another staff member does not see the question', (select count(*) = 0 from public.rxd_questions));
select t.as_user('00000000-0000-0000-0000-0000000d1e01');
select t.ok('owner answers', public.rxd_answer_question((select v::uuid from rxax where k = 'q1'), 'Only regular customers') = 'ok');

-- feature requests
select t.as_user('00000000-0000-0000-0000-0000000d1e03');
insert into rxax values ('f1', public.rxd_request_feature('0000000d-0000-0000-0000-0000000001b1', 'I want a report of credit customers each Monday', 'en', array['khata']));
select t.ok('bad match id refused', t.fails($$select public.rxd_request_feature('0000000d-0000-0000-0000-0000000001b1', 'Something else please', 'en', array['DROP TABLE'])$$, 'bad_input'));
select t.ok('requester cannot move the pipeline', t.fails(format($$select public.rxd_feature_step(%L, 'active', null, null, null, null)$$, (select v from rxax where k = 'f1')), 'not_allowed'));
select t.ok('feedback only after a decision', t.fails(format($$select public.rxd_feature_feedback(%L, 5, null)$$, (select v from rxax where k = 'f1')), 'bad_state'));
select t.as_user('00000000-0000-0000-0000-0000000d1e04');
select t.ok('another shop cannot see the request', (select count(*) = 0 from public.rxd_feature_requests));
select t.as_user('00000000-0000-0000-0000-0000000d1e05');
select t.ok('platform owner sees it', (select count(*) >= 1 from public.rxd_feature_requests where id = (select v::uuid from rxax where k = 'f1')));
select t.ok('activating needs a known feature key', t.fails(format($$select public.rxd_feature_step(%L, 'active', null, null, null, 'nope_feature')$$, (select v from rxax where k = 'f1')), 'unknown_feature'));
select t.ok('platform owner adds a feature for selected shops only', public.rxd_set_feature('credit_report', 'Credit customers report', 'selected', true, null, false) = 1);
select t.ok('platform owner activates', public.rxd_feature_step((select v::uuid from rxax where k = 'f1'), 'active', 'Ready for you', null, 'spec', 'credit_report') = 'ok');
select t.ok('step recorded in history', (select jsonb_array_length(history) = 2 from public.rxd_feature_requests where id = (select v::uuid from rxax where k = 'f1')));
select t.ok('grant to the requesting shop only', public.rxd_grant_feature('credit_report', 'business', '0000000d-0000-0000-0000-0000000001b1', true, null) = 'ok');
select t.ok('new version keeps the previous for rollback', public.rxd_set_feature('credit_report', 'Credit customers report', 'selected', true, null, true) = 2
  and public.rxd_rollback_feature('credit_report') = 1);
select t.as_user('00000000-0000-0000-0000-0000000d1e03');
select t.ok('requester gives feedback', public.rxd_feature_feedback((select v::uuid from rxax where k = 'f1'), 5, 'Thank you') = 'ok');
select t.ok('requesting shop has the new feature', exists (select 1 from public.rxd_my_features('0000000d-0000-0000-0000-0000000001b1') where key = 'credit_report'));
select t.ok('universal features are on', (select count(*) >= 7 from public.rxd_my_features('0000000d-0000-0000-0000-0000000001b1') where key in ('shop_ai','drug_science','i_want','composition_finder','purchase_check','patient_memory','owner_rules')));
select t.ok('shops cannot read the flag tables directly', (select count(*) = 0 from public.rxd_features));
select t.ok('shops cannot change flags', t.fails($$select public.rxd_set_feature('credit_report', 'x', 'universal', true, null, false)$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000d1e04');
select t.ok('other shops do not get it', not exists (select 1 from public.rxd_my_features('0000000d-0000-0000-0000-0000000001b2') where key = 'credit_report'));
select t.ok('flags of a shop you are not in are empty', (select count(*) = 0 from public.rxd_my_features('0000000d-0000-0000-0000-0000000001b1')));
select t.as_user('00000000-0000-0000-0000-0000000d1e05');
select t.ok('a shop-level off switch hides a universal feature for that shop only', public.rxd_grant_feature('drug_science', 'business', '0000000d-0000-0000-0000-0000000001b2', false, null) = 'ok');
select t.as_user('00000000-0000-0000-0000-0000000d1e04');
select t.ok('... it is off there', not exists (select 1 from public.rxd_my_features('0000000d-0000-0000-0000-0000000001b2') where key = 'drug_science'));
select t.as_user('00000000-0000-0000-0000-0000000d1e01');
select t.ok('... and still on for the other shop', exists (select 1 from public.rxd_my_features('0000000d-0000-0000-0000-0000000001b1') where key = 'drug_science'));
select t.as_user('00000000-0000-0000-0000-0000000d1e05');
select t.ok('group grant reaches group members', public.rxd_set_feature('group_only', 'Group feature', 'selected', true, null, false) = 1
  and public.rxd_set_group('pilot', '0000000d-0000-0000-0000-0000000001b2', true) = 'ok' and public.rxd_grant_feature('group_only', 'group', 'pilot', true, null) = 'ok');
select t.as_user('00000000-0000-0000-0000-0000000d1e04');
select t.ok('... group member has it', exists (select 1 from public.rxd_my_features('0000000d-0000-0000-0000-0000000001b2') where key = 'group_only'));
select t.as_user('00000000-0000-0000-0000-0000000d1e01');
select t.ok('... non-member does not', not exists (select 1 from public.rxd_my_features('0000000d-0000-0000-0000-0000000001b1') where key = 'group_only'));
reset role;
