-- Basic details (20261212210000_pani_details). Synthetic numbers only.
reset role;
select t.as_user('00000000-0000-0000-0000-0000000f9201');
select t.ok('details: signed-in cannot call pn_place', t.fails($$select public.pn_place('a', null, null, null, 'a', null, null, null)$$));
reset role;
set role service_role;
select t.ok('details: worker name, age, area saved', (select public.pn_save_svc('919000008201', '{"name":"Ramesh","age":32,"village":"Karimnagar","area":"Mankammathota","work":"plumb","avail":"daily"}')->>'ok') = 'true');
select t.ok('details: get shows age and area', (select public.pn_get_svc('919000008201')->>'age') = '32' and (select public.pn_get_svc('919000008201')->>'area') = 'Mankammathota');
select t.ok('details: age 5 refused', (select public.pn_save_svc('919000008201', '{"age":5}')->>'reason') = 'bad_value');
select public.pn_need_save_svc('919000008202', '{"skill":"plumb","urgency":"today","name":"Suresh","village":"Mankammathota","area":"Karimnagar"}');
select t.ok('details: area matches across village/area', (select jsonb_array_length(public.pn_board_svc('919000008201'))) = 1);
select t.ok('details: board row carries area', (select public.pn_board_svc('919000008201')->0->>'area') = 'Karimnagar');
select t.ok('details: offer tells age and area', (select public.pn_offer_svc((select (public.pn_board_svc('919000008201')->0->>'id')::uuid), '919000008201')->>'age') = '32');
reset role;
