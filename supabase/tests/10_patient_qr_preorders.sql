-- Access tests for patient QR join + pre-orders. Synthetic users only; runs on a throwaway local DB.
-- O = chemist A owner, S = chemist A staff, O2 = chemist B owner, DO = distributor owner,
-- P / P2 = patients.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner-a@example.test'),
  ('00000000-0000-0000-0000-0000000000a2', 'staff-a@example.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'owner-b@example.test'),
  ('00000000-0000-0000-0000-0000000000d1', 'dist@example.test'),
  ('00000000-0000-0000-0000-0000000000c1', 'patient1@example.test'),
  ('00000000-0000-0000-0000-0000000000c2', 'patient2@example.test');
update public.profiles set full_name = 'Test Patient One', phone = '+910000000001' where user_id = '00000000-0000-0000-0000-0000000000c1';
insert into public.businesses(id, kind, legal_name) values
  ('10000000-0000-0000-0000-00000000000a', 'chemist', 'ZZ Test Chemist A'),
  ('10000000-0000-0000-0000-00000000000b', 'chemist', 'ZZ Test Chemist B'),
  ('10000000-0000-0000-0000-00000000000d', 'distributor', 'ZZ Test Distributor');
insert into public.business_members(business_id, user_id, role) values
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'owner'),
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'staff'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'owner'),
  ('10000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000000d1', 'owner');

create temp table v(k text primary key, val text);
grant all on v to anon, authenticated;

-- Join codes
select t.as_user('00000000-0000-0000-0000-0000000000a2');
select t.ok('staff cannot create join code', t.fails($$select public.shop_join_code('10000000-0000-0000-0000-00000000000a')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000000a1');
insert into v values ('code', public.shop_join_code('10000000-0000-0000-0000-00000000000a'));
select t.ok('owner gets an 8-letter code', (select val ~ '^[A-HJ-NP-Z2-9]{8}$' from v where k = 'code'));
select t.ok('second call returns the same code', public.shop_join_code('10000000-0000-0000-0000-00000000000a') = (select val from v where k = 'code'));
select t.as_user('00000000-0000-0000-0000-0000000000d1');
-- Universal customer vault (7 Nov 2026): every business kind may now have a customer join code.
select t.ok('distributor can now have a customer join code', public.shop_join_code('10000000-0000-0000-0000-00000000000d') ~ '^[A-HJ-NP-Z2-9]{8}$');
select t.as_user('00000000-0000-0000-0000-0000000000b1');
select t.ok('other shop owner cannot read shop A code', t.fails($$select public.shop_join_code('10000000-0000-0000-0000-00000000000a')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000000c1');
select t.ok('patient cannot read join codes table', t.fails('select * from public.shop_join_codes'));

-- Preview + join
select t.as_user(null);
select t.ok('anonymous preview shows shop name for valid code',
  (select shop_name from public.preview_join_code((select val from v where k = 'code'))) = 'ZZ Test Chemist A');
select t.ok('anonymous preview of unknown code is empty', t.rows($$select * from public.preview_join_code('ZZZZZZZZ')$$) = 0);
select t.ok('anonymous cannot join', t.fails(format('select public.join_shop(%L, true)', (select val from v where k = 'code'))));
select t.ok('anonymous cannot read pre-orders', t.fails('select * from public.patient_preorders'));
select t.as_user('00000000-0000-0000-0000-0000000000c1');
select t.ok('join without consent rejected', t.fails(format('select public.join_shop(%L, false)', (select val from v where k = 'code')), 'consent_required'));
select t.ok('join with wrong code rejected', t.fails($$select public.join_shop('ABCDEFGH', true)$$, 'bad_code'));
select t.ok('patient joins with lower-case code and spaces',
  public.join_shop('  ' || lower((select val from v where k = 'code')) || ' ', true) = '10000000-0000-0000-0000-00000000000a');
select t.ok('patient sees joined shop name', (select shop_name from public.list_my_shops()) = 'ZZ Test Chemist A');
select t.ok('patient still cannot read businesses table rows', t.rows('select * from public.businesses') = 0);
select t.ok('patient cannot write links directly', t.fails($$insert into public.patient_shop_links(patient_id, business_id, consent_at) values ('00000000-0000-0000-0000-0000000000c1', '10000000-0000-0000-0000-00000000000b', now())$$));
select t.as_user('00000000-0000-0000-0000-0000000000c2');
select t.ok('other patient sees no shops', t.rows('select * from public.list_my_shops()') = 0);
select t.ok('other patient sees no links', t.rows('select * from public.patient_shop_links') = 0);

-- Pre-orders
select t.as_user('00000000-0000-0000-0000-0000000000c1');
insert into v values ('o1', public.submit_preorder('10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', 'Evening pickup',
  '[{"name":"TEST Dolo 650","qty":2},{"name":"TEST Pan 40","qty":1}]'));
select t.ok('patient submits pre-order with 2 items', t.rows(format('select * from public.patient_preorder_items where preorder_id = %L', (select val from v where k = 'o1'))) = 2);
select t.ok('same request id returns the same pre-order (no duplicate)',
  public.submit_preorder('10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-000000000001', null, '[{"name":"x","qty":1}]')::text = (select val from v where k = 'o1'));
select t.ok('cannot pre-order from a shop not joined', t.fails($$select public.submit_preorder('10000000-0000-0000-0000-00000000000b', gen_random_uuid(), null, '[{"name":"x","qty":1}]')$$, 'not_joined'));
select t.ok('empty item list rejected', t.fails($$select public.submit_preorder('10000000-0000-0000-0000-00000000000a', gen_random_uuid(), null, '[]')$$, 'bad_items'));
select t.ok('zero quantity rejected', t.fails($$select public.submit_preorder('10000000-0000-0000-0000-00000000000a', gen_random_uuid(), null, '[{"name":"x","qty":0}]')$$, 'bad_items'));
select t.ok('fractional quantity rejected', t.fails($$select public.submit_preorder('10000000-0000-0000-0000-00000000000a', gen_random_uuid(), null, '[{"name":"x","qty":1.5}]')$$, 'bad_items'));
select t.ok('non-number quantity rejected', t.fails($$select public.submit_preorder('10000000-0000-0000-0000-00000000000a', gen_random_uuid(), null, '[{"name":"x","qty":"two"}]')$$, 'bad_items'));
select t.ok('blank medicine name rejected', t.fails($$select public.submit_preorder('10000000-0000-0000-0000-00000000000a', gen_random_uuid(), null, '[{"name":"  ","qty":1}]')$$, 'bad_items'));
select t.ok('more than 20 items rejected', t.fails(format('select public.submit_preorder(%L, gen_random_uuid(), null, %L)', '10000000-0000-0000-0000-00000000000a',
  (select jsonb_agg(jsonb_build_object('name', 'm' || g, 'qty', 1)) from generate_series(1, 21) g)), 'bad_items'));
select t.ok('rejected submits left no partial pre-order', t.rows('select * from public.patient_preorders') = 1);
select public.submit_preorder('10000000-0000-0000-0000-00000000000a', gen_random_uuid(), null, '[{"name":"TEST Azee","qty":1}]') from generate_series(1, 4);
select t.ok('sixth open pre-order to one shop rejected', t.fails($$select public.submit_preorder('10000000-0000-0000-0000-00000000000a', gen_random_uuid(), null, '[{"name":"x","qty":1}]')$$, 'too_many_open'));
select t.ok('patient cannot change pre-order status directly', t.fails(format('update public.patient_preorders set status = %L where id = %L', 'collected', (select val from v where k = 'o1'))));
select t.ok('patient cannot delete pre-order directly', t.fails(format('delete from public.patient_preorders where id = %L', (select val from v where k = 'o1'))));
select t.ok('patient cannot mark own pre-order ready', t.fails(format('select public.respond_preorder(%L, %L, null)', (select val from v where k = 'o1'), 'ready'), 'not_allowed'));
select t.ok('patient sees own pre-orders with shop name', (select count(*) = 5 and bool_and(shop_name = 'ZZ Test Chemist A') from public.list_my_preorders()));

select t.as_user('00000000-0000-0000-0000-0000000000c2');
select t.ok('other patient sees no pre-orders', t.rows('select * from public.patient_preorders') = 0 and t.rows('select * from public.list_my_preorders()') = 0);
select t.ok('other patient sees no pre-order items', t.rows('select * from public.patient_preorder_items') = 0);
select t.ok('other patient cannot cancel', t.fails(format('select public.cancel_preorder(%L)', (select val from v where k = 'o1')), 'not_allowed'));
select t.ok('other patient cannot list shop pre-orders', t.fails($$select * from public.list_shop_preorders('10000000-0000-0000-0000-00000000000a')$$, 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000000b1');
select t.ok('other shop sees no pre-orders of shop A', t.rows('select * from public.patient_preorders') = 0 and t.rows('select * from public.patient_preorder_items') = 0);
select t.ok('other shop cannot list shop A pre-orders', t.fails($$select * from public.list_shop_preorders('10000000-0000-0000-0000-00000000000a')$$, 'not_allowed'));
select t.ok('other shop cannot respond', t.fails(format('select public.respond_preorder(%L, %L, null)', (select val from v where k = 'o1'), 'ready'), 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000000a2');
select t.ok('shop staff lists pre-orders with patient name, phone and items',
  (select patient_name = 'Test Patient One' and patient_phone = '+910000000001' and items->0->>'name' = 'TEST Dolo 650'
   from public.list_shop_preorders('10000000-0000-0000-0000-00000000000a') where id::text = (select val from v where k = 'o1')));
select t.ok('requested cannot jump to collected', t.fails(format('select public.respond_preorder(%L, %L, null)', (select val from v where k = 'o1'), 'collected'), 'bad_status'));
select t.ok('unknown status rejected', t.fails(format('select public.respond_preorder(%L, %L, null)', (select val from v where k = 'o1'), 'lost'), 'bad_status'));
select public.respond_preorder((select val from v where k = 'o1')::uuid, 'ready', 'Ready after 6 pm');
select public.respond_preorder((select val from v where k = 'o1')::uuid, 'collected', null);
select t.ok('staff marks ready then collected; reply kept',
  (select status = 'collected' and shop_reply = 'Ready after 6 pm' from public.patient_preorders where id::text = (select val from v where k = 'o1')));
select t.ok('collected cannot change again', t.fails(format('select public.respond_preorder(%L, %L, null)', (select val from v where k = 'o1'), 'unavailable'), 'bad_status'));

select t.as_user('00000000-0000-0000-0000-0000000000c1');
select t.ok('patient cannot cancel a collected pre-order', t.fails(format('select public.cancel_preorder(%L)', (select val from v where k = 'o1')), 'not_allowed'));
select public.cancel_preorder((select id from public.patient_preorders where status = 'requested' order by created_at limit 1));
select t.ok('patient cancels an open pre-order', t.rows($$select * from public.patient_preorders where status = 'cancelled'$$) = 1);

-- Rotate code
select t.as_user('00000000-0000-0000-0000-0000000000a2');
select t.ok('staff cannot rotate code', t.fails($$select public.rotate_shop_join_code('10000000-0000-0000-0000-00000000000a')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000000a1');
insert into v values ('code2', public.rotate_shop_join_code('10000000-0000-0000-0000-00000000000a'));
select t.ok('rotation gives a new code', (select val from v where k = 'code2') <> (select val from v where k = 'code'));
select t.as_user('00000000-0000-0000-0000-0000000000c2');
select t.ok('old code no longer works', t.fails(format('select public.join_shop(%L, true)', (select val from v where k = 'code')), 'bad_code'));
select t.ok('new code works', public.join_shop((select val from v where k = 'code2'), true) = '10000000-0000-0000-0000-00000000000a');
select t.as_user('00000000-0000-0000-0000-0000000000c1');
select t.ok('existing patient stays joined after rotation', (select status from public.list_my_shops()) = 'active');

-- Leave
select public.leave_shop('10000000-0000-0000-0000-00000000000a');
select t.ok('leaving cancels open pre-orders', t.rows($$select * from public.patient_preorders where status in ('requested','ready')$$) = 0);
select t.ok('cannot pre-order after leaving', t.fails($$select public.submit_preorder('10000000-0000-0000-0000-00000000000a', gen_random_uuid(), null, '[{"name":"x","qty":1}]')$$, 'not_joined'));
select t.ok('leaving twice is rejected', t.fails($$select public.leave_shop('10000000-0000-0000-0000-00000000000a')$$, 'not_joined'));
select t.as_user('00000000-0000-0000-0000-0000000000a2');
select t.ok('shop no longer sees name/phone of a patient who left',
  (select bool_and(patient_name is null and patient_phone is null) from public.list_shop_preorders('10000000-0000-0000-0000-00000000000a')));

-- Audit
reset role;
select t.ok('audit log records joins, pre-orders and responses',
  (select count(*) from public.audit_logs where entity_type in ('patient_preorder', 'patient_shop_link', 'shop_join_code')) >= 12);
select t.ok('audit log contains no medicine names or notes',
  not exists (select 1 from public.audit_logs where details::text ilike any (array['%dolo%', '%pan 40%', '%azee%', '%evening%', '%6 pm%'])));
