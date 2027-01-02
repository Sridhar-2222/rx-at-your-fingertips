-- Trade circles (20261208120000_trade_circles). Synthetic data only.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000007c001', 'tc-platform@example.test'),
  ('00000000-0000-0000-0000-00000007c002', 'tc-chem1-owner@example.test'),
  ('00000000-0000-0000-0000-00000007c003', 'tc-chem1-staff@example.test'),
  ('00000000-0000-0000-0000-00000007c004', 'tc-chem2-owner@example.test'),
  ('00000000-0000-0000-0000-00000007c005', 'tc-dist1-owner@example.test'),
  ('00000000-0000-0000-0000-00000007c006', 'tc-dist2-owner@example.test'),
  ('00000000-0000-0000-0000-00000007c007', 'tc-hospital-owner@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-00000007c001') on conflict do nothing;
insert into public.businesses(id, kind, legal_name) values
  ('0000007c-0000-0000-0000-0000000000c1', 'chemist', 'TC Chemist One'),
  ('0000007c-0000-0000-0000-0000000000c2', 'chemist', 'TC Chemist Two'),
  ('0000007c-0000-0000-0000-0000000000d1', 'distributor', 'TC Distributor One'),
  ('0000007c-0000-0000-0000-0000000000d2', 'distributor', 'TC Distributor Two'),
  ('0000007c-0000-0000-0000-0000000000a1', 'hospital', 'TC Hospital');
insert into public.business_members(business_id, user_id, role) values
  ('0000007c-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000007c002', 'owner'),
  ('0000007c-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000007c003', 'staff'),
  ('0000007c-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000007c004', 'owner'),
  ('0000007c-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000007c005', 'owner'),
  ('0000007c-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-00000007c006', 'owner'),
  ('0000007c-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000007c007', 'owner');
create temp table tcx(k text primary key, val text);
grant all on tcx to anon, authenticated;

-- only the circle admin makes a circle
select t.as_user('00000000-0000-0000-0000-00000007c002');
select t.ok('tc: a shop owner cannot create a circle', t.fails($$select public.tc_create('Karimnagar Trade', 'Karimnagar')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000007c001');
select t.ok('tc: name must be 3 to 80 letters', t.fails($$select public.tc_create('ab', null)$$, 'bad_name'));
insert into tcx values ('c', public.tc_create('  Karimnagar Trade ', 'Karimnagar')::text);
select t.ok('tc: same name refused, any letter case', t.fails($$select public.tc_create('karimnagar trade', null)$$, 'name_taken'));

-- no table access for clients
select t.ok('tc: signed-in client cannot read circles table', t.fails('select 1 from public.trade_circles'));
select t.ok('tc: signed-in client cannot read members table', t.fails('select 1 from public.trade_circle_members'));
select t.as_user(null);
select t.ok('tc: visitor cannot list circles', t.fails('select * from public.tc_list()'));

-- asking to join
select t.as_user('00000000-0000-0000-0000-00000007c003');
select t.ok('tc: staff cannot ask to join', t.fails(format('select public.tc_request_join(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1', 'DL-20B-001'), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000007c007');
select t.ok('tc: a hospital cannot join', t.fails(format('select public.tc_request_join(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000a1', 'H-1234'), 'bad_kind'));
select t.as_user('00000000-0000-0000-0000-00000007c002');
select t.ok('tc: licence number is needed', t.fails(format('select public.tc_request_join(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1', ' '), 'bad_licence'));
select public.tc_request_join((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000c1', 'DL-20B-001');
select t.ok('tc: request waits as pending', (select status = 'pending' from public.tc_my('0000007c-0000-0000-0000-0000000000c1')));
select t.ok('tc: a pending shop sees no partners', t.rows(format('select * from public.tc_partners(%L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1')) = 0);
select t.ok('tc: a shop cannot approve itself', t.fails(format('select public.tc_decide(%L, %L, true)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1'), 'not_allowed'));
select t.ok('tc: a shop cannot see the member list with licences', t.rows(format('select * from public.tc_members(%L)', (select val from tcx where k = 'c'))) = 0);
select t.as_user('00000000-0000-0000-0000-00000007c005');
select public.tc_request_join((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000d1', 'DL-21B-777');
select t.as_user('00000000-0000-0000-0000-00000007c006');
select public.tc_request_join((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000d2', 'DL-21B-888');

-- approval
select t.as_user('00000000-0000-0000-0000-00000007c001');
select t.ok('tc: admin sees three requests with licences', t.rows(format('select * from public.tc_members(%L) where status = %L and licence_no like %L', (select val from tcx where k = 'c'), 'pending', 'DL-%')) = 3);
select public.tc_decide((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000c1', true);
select public.tc_decide((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000d1', true);
select t.ok('tc: deciding twice is refused', t.fails(format('select public.tc_decide(%L, %L, true)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000d1'), 'not_pending'));
select t.ok('tc: list shows 1 chemist and 1 distributor', (select chemists = 1 and distributors = 1 from public.tc_list() where circle_id = (select val from tcx where k = 'c')::uuid));

-- inside the circle: one-to-one
select t.as_user('00000000-0000-0000-0000-00000007c003');
select t.ok('tc: chemist staff sees only the approved distributor, not yet linked', (select count(*) = 1 and min(partner_name) = 'TC Distributor One' and min(link_status) = 'none'
  from public.tc_partners((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000c1')));
select t.ok('tc: no order before connecting', t.fails($$select public.submit_order('0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d1', gen_random_uuid(), null, '[{"product_name":"Test item","qty":2}]'::jsonb)$$, 'not_linked'));
select t.ok('tc: cannot connect to a shop still pending', t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d2'), 'not_member'));
select t.ok('tc: cannot connect to a shop outside the circle', t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000c2'), 'not_member'));
select public.tc_connect((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d1');
select t.ok('tc: connecting twice is harmless', public.tc_connect((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d1') = 'ok');
insert into tcx values ('o', public.submit_order('0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d1', gen_random_uuid(), null, '[{"product_name":"Test item","qty":2}]'::jsonb)::text);
select t.ok('tc: the ordinary order now goes through', (select val is not null from tcx where k = 'o'));
select t.ok('tc: partner now shows as linked', (select link_status = 'active' from public.tc_partners((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000c1')));

-- outsiders and the other chemist cannot use this pair
select t.as_user('00000000-0000-0000-0000-00000007c004');
select t.ok('tc: another chemist cannot connect for chemist one', t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d1'), 'not_allowed'));
select t.ok('tc: a non-member chemist cannot connect', t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c2', '0000007c-0000-0000-0000-0000000000d1'), 'not_member'));
select t.ok('tc: a non-member sees no partners', t.rows(format('select * from public.tc_partners(%L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c2')) = 0);
select t.ok('tc: cannot peek at another shop''s partners', t.rows(format('select * from public.tc_partners(%L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1')) = 0);

-- a link the distributor refused earlier is not reopened by the circle
reset role;
insert into public.distributor_chemist_links(distributor_id, chemist_id, status) values ('0000007c-0000-0000-0000-0000000000d2', '0000007c-0000-0000-0000-0000000000c1', 'revoked');
select t.as_user('00000000-0000-0000-0000-00000007c001');
select public.tc_decide((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000d2', true);
select t.as_user('00000000-0000-0000-0000-00000007c002');
select t.ok('tc: a refused pair stays blocked', t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d2'), 'blocked'));
select t.as_user('00000000-0000-0000-0000-00000007c005');
select t.ok('tc: two distributors cannot connect', t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000d1', '0000007c-0000-0000-0000-0000000000d2'), 'same_kind'));

-- paused circle, leaving
select t.as_user('00000000-0000-0000-0000-00000007c001');
select public.tc_set_status((select val from tcx where k = 'c')::uuid, 'paused');
select t.as_user('00000000-0000-0000-0000-00000007c002');
select t.ok('tc: a paused circle shows no partners', t.rows(format('select * from public.tc_partners(%L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1')) = 0);
select t.ok('tc: a paused circle opens no new pair', t.fails(format('select public.tc_connect(%L, %L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d1'), 'circle_not_found'));
select t.as_user('00000000-0000-0000-0000-00000007c001');
select public.tc_set_status((select val from tcx where k = 'c')::uuid, 'active');
select t.as_user('00000000-0000-0000-0000-00000007c003');
select t.ok('tc: staff cannot take the shop out', t.fails(format('select public.tc_remove(%L, %L)', (select val from tcx where k = 'c'), '0000007c-0000-0000-0000-0000000000c1'), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000007c002');
select public.tc_remove((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000c1');
select t.ok('tc: after leaving, the circle is gone from my list', t.rows($$select * from public.tc_my('0000007c-0000-0000-0000-0000000000c1')$$) = 0);
select t.ok('tc: the pair already opened keeps working', public.submit_order('0000007c-0000-0000-0000-0000000000c1', '0000007c-0000-0000-0000-0000000000d1', gen_random_uuid(), null, '[{"product_name":"Test item","qty":1}]'::jsonb) is not null);
select public.tc_request_join((select val from tcx where k = 'c')::uuid, '0000007c-0000-0000-0000-0000000000c1', 'DL-20B-001');
select t.ok('tc: asking again goes back to pending', (select status = 'pending' from public.tc_my('0000007c-0000-0000-0000-0000000000c1')));
reset role;
