-- Universal Business & Customer apps, step 1 (20261109142001). Synthetic data only.
-- O = owner of business A, S = staff of A, C = customer who joins A, Z = stranger, X = owner of business B.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000bf001', 'bp-owner@example.test'),
  ('00000000-0000-0000-0000-0000000bf002', 'bp-staff@example.test'),
  ('00000000-0000-0000-0000-0000000bf003', 'bp-customer@example.test'),
  ('00000000-0000-0000-0000-0000000bf004', 'bp-stranger@example.test'),
  ('00000000-0000-0000-0000-0000000bf005', 'bp-other@example.test');

-- O creates business A (existing function) and gets its join code.
select t.as_user('00000000-0000-0000-0000-0000000bf001');
create temp table bp_ids(k text primary key, v text);
grant all on bp_ids to authenticated, anon;
insert into bp_ids values ('a', customer_vault.create_business('ZZ Sai Kirana', null)::text);
insert into bp_ids values ('code', customer_vault.business_join_code((select v::uuid from bp_ids where k = 'a')));
select t.ok('bp: owner sets profile with tags, logo, phone, area', not t.fails($$select customer_vault.set_business_profile(
  (select v::uuid from bp_ids where k = 'a'), 'Sai Kirana Stores', array['Kirana', ' kirana ', 'Vegetables', ''],
  'data:image/png;base64,iVBORw0KGgo=', '+91 98765 43210', 'Mukarampura, Karimnagar')$$));
select t.ok('bp: tags trimmed, repeats removed ignoring case', (select tags = array['Kirana', 'Vegetables'] from customer_vault.businesses where id = (select v::uuid from bp_ids where k = 'a')));
select t.ok('bp: name, phone, area saved', (select name = 'Sai Kirana Stores' and phone = '+91 98765 43210' and area = 'Mukarampura, Karimnagar' from customer_vault.businesses where id = (select v::uuid from bp_ids where k = 'a')));
select t.ok('bp: a logo that is not a small image is refused', t.fails($$select customer_vault.set_business_profile((select v::uuid from bp_ids where k = 'a'), 'Sai Kirana Stores', '{}', 'https://evil.example/logo.png', null, null)$$));
select t.ok('bp: a huge logo is refused', t.fails($$select customer_vault.set_business_profile((select v::uuid from bp_ids where k = 'a'), 'Sai Kirana Stores', '{}', 'data:image/png;base64,' || repeat('A', 9000), null, null)$$));
select t.ok('bp: more than 8 tags refused', t.fails($$select customer_vault.set_business_profile((select v::uuid from bp_ids where k = 'a'), 'Sai Kirana Stores', array['a','b','c','d','e','f','g','h','i'], null, null, null)$$, 'too_many_tags'));
select t.ok('bp: empty name refused', t.fails($$select customer_vault.set_business_profile((select v::uuid from bp_ids where k = 'a'), ' ', '{}', null, null, null)$$, 'bad_name'));

-- Staff cannot change the profile.
reset role;
insert into customer_vault.business_members(business_id, user_id, role) values ((select v::uuid from bp_ids where k = 'a'), '00000000-0000-0000-0000-0000000bf002', 'staff');
select t.as_user('00000000-0000-0000-0000-0000000bf002');
select t.ok('bp: staff cannot change the profile', t.fails($$select customer_vault.set_business_profile((select v::uuid from bp_ids where k = 'a'), 'Hacked', '{}', null, null, null)$$, 'not_allowed'));

-- Another business owner cannot change A, nor list A's customers.
select t.as_user('00000000-0000-0000-0000-0000000bf005');
select t.ok('bp: another owner cannot change A', t.fails($$select customer_vault.set_business_profile((select v::uuid from bp_ids where k = 'a'), 'Hacked', '{}', null, null, null)$$, 'not_allowed'));
select t.ok('bp: another owner cannot list A''s customers', t.fails($$select * from customer_vault.business_customers((select v::uuid from bp_ids where k = 'a'))$$, 'not_allowed'));

-- Visitors see nothing; a signed-in person previews by code before agreeing.
select t.as_user(null);
select t.ok('bp: visitors cannot preview', t.fails($$select * from customer_vault.preview_business('X')$$));
select t.as_user('00000000-0000-0000-0000-0000000bf003');
select t.ok('bp: customer previews name, logo, tags by code', (select business_name = 'Sai Kirana Stores' and tags = array['Kirana', 'Vegetables'] and logo like 'data:image/png%' from customer_vault.preview_business((select v from bp_ids where k = 'code'))));
select t.ok('bp: wrong code previews nothing', t.rows($$select * from customer_vault.preview_business('NOPE99')$$) = 0);
select t.ok('bp: customer saves own name card', not t.fails($$select customer_vault.set_my_customer_profile('Meena Rao', '98765 11111')$$));
select t.ok('bp: customer sees own card', (select display_name = 'Meena Rao' from customer_vault.customer_profiles where user_id = '00000000-0000-0000-0000-0000000bf003'));

-- Before joining, the business cannot see the customer's card.
select t.as_user('00000000-0000-0000-0000-0000000bf001');
select t.ok('bp: business cannot see a non-customer''s card', (select count(*) = 0 from customer_vault.customer_profiles where user_id = '00000000-0000-0000-0000-0000000bf003'));
select t.ok('bp: customer list empty before anyone joins', t.rows($$select * from customer_vault.business_customers((select v::uuid from bp_ids where k = 'a'))$$) = 0);

-- Customer joins with consent (existing function); now the business sees the card.
select t.as_user('00000000-0000-0000-0000-0000000bf003');
select t.ok('bp: joining without consent refused', t.fails($$select customer_vault.link_business((select v from bp_ids where k = 'code'), false)$$, 'consent_required'));
select t.ok('bp: customer joins with consent', not t.fails($$select customer_vault.link_business((select v from bp_ids where k = 'code'), true)$$));
select t.ok('bp: customer sees the business they joined (with logo)', (select count(*) = 1 from customer_vault.businesses where id = (select v::uuid from bp_ids where k = 'a') and logo is not null));
select t.as_user('00000000-0000-0000-0000-0000000bf001');
select t.ok('bp: owner lists the customer with name and phone', (select display_name = 'Meena Rao' and phone = '98765 11111' from customer_vault.business_customers((select v::uuid from bp_ids where k = 'a'))));
select t.as_user('00000000-0000-0000-0000-0000000bf002');
select t.ok('bp: staff can see the customer list', t.rows($$select * from customer_vault.business_customers((select v::uuid from bp_ids where k = 'a'))$$) = 1);

-- A stranger and another business never see the customer's card.
select t.as_user('00000000-0000-0000-0000-0000000bf004');
select t.ok('bp: stranger cannot see the customer card', (select count(*) = 0 from customer_vault.customer_profiles where user_id = '00000000-0000-0000-0000-0000000bf003'));
select t.as_user('00000000-0000-0000-0000-0000000bf005');
select t.ok('bp: other business cannot see the customer card', (select count(*) = 0 from customer_vault.customer_profiles where user_id = '00000000-0000-0000-0000-0000000bf003'));

-- Customer leaves: the business loses the card and the list entry at once.
select t.as_user('00000000-0000-0000-0000-0000000bf003');
select t.ok('bp: customer leaves the business', not t.fails($$select customer_vault.unlink_business((select v::uuid from bp_ids where k = 'a'))$$));
select t.as_user('00000000-0000-0000-0000-0000000bf001');
select t.ok('bp: after leaving, the card is hidden', (select count(*) = 0 from customer_vault.customer_profiles where user_id = '00000000-0000-0000-0000-0000000bf003'));
select t.ok('bp: after leaving, not in the customer list', t.rows($$select * from customer_vault.business_customers((select v::uuid from bp_ids where k = 'a'))$$) = 0);

-- Nobody writes the tables directly.
select t.ok('bp: no direct writes to customer cards', t.fails($$insert into customer_vault.customer_profiles(user_id, display_name) values ('00000000-0000-0000-0000-0000000bf001', 'x')$$));
select t.ok('bp: no direct writes to business tags', t.fails($$update customer_vault.businesses set tags = array['x'] where id = (select v::uuid from bp_ids where k = 'a')$$));
reset role;
