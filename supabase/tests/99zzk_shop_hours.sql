-- Shop open / closed status (20261208120000_shop_hours). Synthetic users and shops only.
-- SO = shop owner, SS = shop staff, OO = other shop's owner, PC = joined customer, PL = customer who left, PX = stranger.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000005a001', 'sh-owner@example.test'),
  ('00000000-0000-0000-0000-00000005a002', 'sh-staff@example.test'),
  ('00000000-0000-0000-0000-00000005a003', 'sh-other@example.test'),
  ('00000000-0000-0000-0000-00000005a004', 'sh-cust@example.test'),
  ('00000000-0000-0000-0000-00000005a005', 'sh-left@example.test'),
  ('00000000-0000-0000-0000-00000005a006', 'sh-stranger@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('10000000-0000-0000-0000-0000005a000a', 'chemist', 'ZZ Hours Chemist'),
  ('10000000-0000-0000-0000-0000005a000b', 'chemist', 'ZZ Hours Other'),
  ('10000000-0000-0000-0000-0000005a000d', 'distributor', 'ZZ Hours Distributor');
insert into public.business_members(business_id, user_id, role) values
  ('10000000-0000-0000-0000-0000005a000a', '00000000-0000-0000-0000-00000005a001', 'owner'),
  ('10000000-0000-0000-0000-0000005a000a', '00000000-0000-0000-0000-00000005a002', 'staff'),
  ('10000000-0000-0000-0000-0000005a000b', '00000000-0000-0000-0000-00000005a003', 'owner'),
  ('10000000-0000-0000-0000-0000005a000d', '00000000-0000-0000-0000-00000005a003', 'owner');
insert into public.patient_shop_links(patient_id, business_id, status, consent_at) values
  ('00000000-0000-0000-0000-00000005a004', '10000000-0000-0000-0000-0000005a000a', 'active', now()),
  ('00000000-0000-0000-0000-00000005a005', '10000000-0000-0000-0000-0000005a000a', 'left', now());

-- Nobody reads or writes the table directly.
select t.as_user(null);
select t.ok('sh: visitors cannot read the table', t.fails('select * from public.shop_hours'));
select t.ok('sh: visitors cannot read hours', t.fails($$select * from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')$$));
select t.ok('sh: visitors cannot list hours', t.fails('select * from public.my_shops_hours()'));
select t.as_user('00000000-0000-0000-0000-00000005a001');
select t.ok('sh: owner cannot read the table directly', t.fails('select * from public.shop_hours'));
select t.ok('sh: owner cannot write the table directly',
  t.fails($$insert into public.shop_hours(business_id, open_24x7) values ('10000000-0000-0000-0000-0000005a000a', true)$$));

-- Owner sets hours; checks.
select t.ok('sh: equal open and close refused',
  t.fails($$select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', false, '09:00', '09:00', '{}')$$, 'bad_hours'));
select t.ok('sh: missing close refused',
  t.fails($$select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', false, '09:00', null, '{}')$$, 'bad_hours'));
select t.ok('sh: bad day refused',
  t.fails($$select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', false, '09:00', '22:00', '{7}')$$, 'bad_days'));
select t.ok('sh: closed every day refused',
  t.fails($$select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', false, '09:00', '22:00', '{0,1,2,3,4,5,6}')$$, 'bad_days'));
select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', false, '09:00', '22:30', '{0,0}');
select t.ok('sh: owner saved hours, repeated day kept once',
  (select opens = '09:00' and closes = '22:30' and closed_days = '{0}' and not open_24x7
     from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')));
select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', false, '20:00', '02:00', '{}');
select t.ok('sh: overnight hours allowed', (select closes = '02:00' from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')));
select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', true, '09:00', '22:00', '{}');
select t.ok('sh: 24x7 clears times',
  (select open_24x7 and opens is null and closes is null from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')));
select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', false, '09:00', '22:00', '{0}');

-- Who may set what.
select t.as_user('00000000-0000-0000-0000-00000005a002');
select t.ok('sh: staff cannot change regular hours',
  t.fails($$select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', true, null, null, '{}')$$, 'not_allowed'));
select public.set_shop_now('10000000-0000-0000-0000-0000005a000a', 'closed', 60);
select t.ok('sh: staff can mark closed now',
  (select now_state = 'closed' and now_until > now() + interval '55 minutes' from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')));
select t.ok('sh: too short a mark refused',
  t.fails($$select public.set_shop_now('10000000-0000-0000-0000-0000005a000a', 'closed', 5)$$, 'bad_minutes'));
select t.ok('sh: too long a mark refused',
  t.fails($$select public.set_shop_now('10000000-0000-0000-0000-0000005a000a', 'open', 2000)$$, 'bad_minutes'));
select t.ok('sh: unknown state refused',
  t.fails($$select public.set_shop_now('10000000-0000-0000-0000-0000005a000a', 'busy', 60)$$, 'bad_state'));
select t.as_user('00000000-0000-0000-0000-00000005a003');
select t.ok('sh: other shop owner cannot set hours',
  t.fails($$select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', true, null, null, '{}')$$, 'not_allowed'));
select t.ok('sh: other shop owner cannot mark',
  t.fails($$select public.set_shop_now('10000000-0000-0000-0000-0000005a000a', 'open', 60)$$, 'not_allowed'));
select t.ok('sh: other shop owner cannot read',
  t.fails($$select * from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')$$, 'not_allowed'));
select t.ok('sh: a distributor cannot have shop hours',
  t.fails($$select public.set_shop_hours('10000000-0000-0000-0000-0000005a000d', true, null, null, '{}')$$, 'not_chemist'));

-- Customers.
select t.as_user('00000000-0000-0000-0000-00000005a004');
select t.ok('sh: joined customer reads the shop hours',
  (select count(*) = 1 from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')));
select t.ok('sh: joined customer sees it in my shops',
  (select count(*) = 1 and min(now_state) = 'closed' from public.my_shops_hours()));
select t.ok('sh: customer cannot set hours',
  t.fails($$select public.set_shop_hours('10000000-0000-0000-0000-0000005a000a', true, null, null, '{}')$$, 'not_allowed'));
select t.ok('sh: customer cannot mark',
  t.fails($$select public.set_shop_now('10000000-0000-0000-0000-0000005a000a', 'open', 60)$$, 'not_allowed'));
select t.ok('sh: customer cannot read a shop they did not join',
  t.fails($$select * from public.get_shop_hours('10000000-0000-0000-0000-0000005a000b')$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-00000005a005');
select t.ok('sh: customer who left cannot read',
  t.fails($$select * from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')$$, 'not_allowed'));
select t.ok('sh: customer who left sees nothing in my shops', (select count(*) = 0 from public.my_shops_hours()));
select t.as_user('00000000-0000-0000-0000-00000005a006');
select t.ok('sh: stranger cannot read', t.fails($$select * from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')$$, 'not_allowed'));

-- A past mark reads as none; clearing works.
reset role;
update public.shop_hours set now_until = now() - interval '1 minute' where business_id = '10000000-0000-0000-0000-0000005a000a';
select t.as_user('00000000-0000-0000-0000-00000005a004');
select t.ok('sh: an old mark is not shown', (select now_state is null and now_until is null from public.my_shops_hours()));
select t.as_user('00000000-0000-0000-0000-00000005a002');
select public.set_shop_now('10000000-0000-0000-0000-0000005a000a', 'open', 30);
select public.set_shop_now('10000000-0000-0000-0000-0000005a000a', null, null);
select t.ok('sh: staff can clear the mark',
  (select now_state is null from public.get_shop_hours('10000000-0000-0000-0000-0000005a000a')));
reset role;
