-- Patient Connect answers (20261207122342_preorder_responses). Synthetic data only.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000e5a01', 'pc-owner@example.test'),
  ('00000000-0000-0000-0000-0000000e5a02', 'pc-other-shop@example.test'),
  ('00000000-0000-0000-0000-0000000e5a03', 'pc-patient@example.test'),
  ('00000000-0000-0000-0000-0000000e5a04', 'pc-patient2@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('0000000e-0000-0000-0000-0000000005b1', 'chemist', 'PC Test Shop'),
  ('0000000e-0000-0000-0000-0000000005b2', 'chemist', 'PC Other Shop');
insert into public.business_members(business_id, user_id, role) values
  ('0000000e-0000-0000-0000-0000000005b1', '00000000-0000-0000-0000-0000000e5a01', 'owner'),
  ('0000000e-0000-0000-0000-0000000005b2', '00000000-0000-0000-0000-0000000e5a02', 'owner');
insert into public.patient_shop_links(patient_id, business_id, status, consent_at) values
  ('00000000-0000-0000-0000-0000000e5a03', '0000000e-0000-0000-0000-0000000005b1', 'active', now());
create temp table pcx(k text primary key, val text);
grant all on pcx to anon, authenticated;

select t.as_user('00000000-0000-0000-0000-0000000e5a03');
insert into pcx values ('o1', public.submit_preorder('0000000e-0000-0000-0000-0000000005b1', gen_random_uuid(), null, '[{"name":"Tab A 500","qty":2}]'::jsonb)::text);
insert into pcx values ('o2', public.submit_preorder('0000000e-0000-0000-0000-0000000005b1', gen_random_uuid(), null, '[{"name":"Syrup B","qty":1}]'::jsonb)::text);
select t.ok('pc: patient cannot answer own request', t.fails(format('select public.respond_preorder(%L, %L, null)', (select val from pcx where k = 'o1'), 'arranging'), 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000e5a02');
select t.ok('pc: another shop cannot answer', t.fails(format('select public.respond_preorder(%L, %L, null)', (select val from pcx where k = 'o1'), 'arranging'), 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000e5a01');
select t.ok('pc: price must be sane', t.fails(format('select public.respond_preorder(%L, %L, null, -5)', (select val from pcx where k = 'o1'), 'arranging'), 'bad_price'));
select t.ok('pc: collect time within 14 days', t.fails(format('select public.respond_preorder(%L, %L, null, null, %L)', (select val from pcx where k = 'o1'), 'arranging', now() + interval '30 days'), 'bad_time'));
select public.respond_preorder((select val from pcx where k = 'o1')::uuid, 'arranging', 'By tomorrow evening', 18500, now() + interval '1 day');
select t.ok('pc: Can arrange saved with price and time', (select p.status = 'arranging' and p.price_paise = 18500 and p.collect_by is not null and p.answered_at is not null
  from public.patient_preorders p where p.id = (select val from pcx where k = 'o1')::uuid));
select t.ok('pc: shop list shows price and time', (select o.price_paise = 18500 and o.collect_by is not null
  from public.list_shop_preorders('0000000e-0000-0000-0000-0000000005b1') o where o.id = (select val from pcx where k = 'o1')::uuid));
select public.respond_preorder((select val from pcx where k = 'o1')::uuid, 'ready', null);
select t.ok('pc: arranging -> ready keeps price and time', (select status = 'ready' and price_paise = 18500 and collect_by is not null from public.patient_preorders where id = (select val from pcx where k = 'o1')::uuid));
select public.respond_preorder((select val from pcx where k = 'o1')::uuid, 'ready', null, 17000);
select t.ok('pc: ready can update its price', (select price_paise = 17000 from public.patient_preorders where id = (select val from pcx where k = 'o1')::uuid));
select t.ok('pc: ready cannot go back to arranging', t.fails(format('select public.respond_preorder(%L, %L, null)', (select val from pcx where k = 'o1'), 'arranging'), 'bad_status'));
select public.respond_preorder((select val from pcx where k = 'o2')::uuid, 'unavailable', 'Not stocked');
select t.ok('pc: Not available clears the collect time', (select status = 'unavailable' and collect_by is null from public.patient_preorders where id = (select val from pcx where k = 'o2')::uuid));
select public.respond_preorder((select val from pcx where k = 'o1')::uuid, 'collected', null);
select t.ok('pc: the old three-argument call still works (collected)', (select status = 'collected' and price_paise = 17000 from public.patient_preorders where id = (select val from pcx where k = 'o1')::uuid));

select t.as_user('00000000-0000-0000-0000-0000000e5a03');
select t.ok('pc: patient sees price and time on own list', (select price_paise = 17000 from public.list_my_preorders() where id = (select val from pcx where k = 'o1')::uuid));
insert into pcx values ('o3', public.submit_preorder('0000000e-0000-0000-0000-0000000005b1', gen_random_uuid(), null, '[{"name":"Tab C","qty":1}]'::jsonb)::text);
select t.as_user('00000000-0000-0000-0000-0000000e5a01');
select public.respond_preorder((select val from pcx where k = 'o3')::uuid, 'arranging', null);
select t.as_user('00000000-0000-0000-0000-0000000e5a03');
select public.cancel_preorder((select val from pcx where k = 'o3')::uuid);
select t.ok('pc: patient can cancel while the shop is arranging', (select status = 'cancelled' from public.patient_preorders where id = (select val from pcx where k = 'o3')::uuid));

select t.as_user('00000000-0000-0000-0000-0000000e5a04');
select t.ok('pc: another patient sees none of it', (select count(*) = 0 from public.list_my_preorders()));
select t.as_user(null);
select t.ok('pc: visitors cannot answer or list', not has_function_privilege('anon', 'public.respond_preorder(uuid,text,text,integer,timestamp with time zone)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.list_shop_preorders(uuid)', 'EXECUTE') and not has_function_privilege('anon', 'public.list_my_preorders()', 'EXECUTE'));
reset role;
