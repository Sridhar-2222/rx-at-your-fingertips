-- Business menu in WhatsApp (20261207120000_wa_biz_bot, Dept 02). Synthetic data only.
-- O = owner of business A (linked 919000012001), S = staff of A (linked 919000012002), C = customer joined to A,
-- X = owner of business B (linked 919000012003). 919000012009 is not linked.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000f2001', 'wbb-owner@example.test'),
  ('00000000-0000-0000-0000-0000000f2002', 'wbb-staff@example.test'),
  ('00000000-0000-0000-0000-0000000f2003', 'wbb-other-owner@example.test'),
  ('00000000-0000-0000-0000-0000000f2004', 'wbb-customer@example.test');
insert into public.wa_links(user_id, wa_number) values
  ('00000000-0000-0000-0000-0000000f2001', '919000012001'),
  ('00000000-0000-0000-0000-0000000f2002', '919000012002'),
  ('00000000-0000-0000-0000-0000000f2003', '919000012003');
create temp table wb(k text primary key, v text);
grant all on wb to authenticated, anon, service_role;

select t.as_user('00000000-0000-0000-0000-0000000f2001');
insert into wb values ('a', customer_vault.create_business('ZZ Sai Kirana', null)::text);
insert into wb values ('code', customer_vault.business_join_code((select v::uuid from wb where k = 'a')));
select customer_vault.set_business_profile((select v::uuid from wb where k = 'a'), 'ZZ Sai Kirana', array['Kirana'], null, null, null);
select t.as_user('00000000-0000-0000-0000-0000000f2003');
insert into wb values ('b', customer_vault.create_business('ZZ Medical Hall', null)::text);
select customer_vault.set_business_profile((select v::uuid from wb where k = 'b'), 'ZZ Medical Hall', array['Pharmacy'], null, null, null);
reset role;
insert into customer_vault.business_members(business_id, user_id, role) values ((select v::uuid from wb where k = 'a'), '00000000-0000-0000-0000-0000000f2002', 'staff');
select t.as_user('00000000-0000-0000-0000-0000000f2004');
select customer_vault.link_business((select v from wb where k = 'code'), true);
insert into wb values ('o1', customer_vault.place_order((select v::uuid from wb where k = 'a'), '[{"name":"Toor dal","qty":2}]')::text);
insert into wb values ('o2', customer_vault.place_order((select v::uuid from wb where k = 'a'), '[{"name":"Oil","qty":1}]')::text);

-- Closed to the app and visitors.
select t.as_user(null);
select t.ok('wbb: visitors cannot call the bot functions', t.fails($$select public.wa_biz_mine('919000012001')$$)
  and t.fails($$select public.wa_biz_summary('919000012001', (select v::uuid from wb where k = 'a'))$$));
select t.as_user('00000000-0000-0000-0000-0000000f2001');
select t.ok('wbb: signed-in people cannot call them either', t.fails($$select public.wa_biz_mine('919000012001')$$)
  and t.fails($$select public.wa_biz_catalog_add('919000012001', (select v::uuid from wb where k = 'a'), 'Rice', 5000, null)$$));

-- The bot (service role) acts as the linked person.
select t.as_user(null);
set role service_role;
select t.ok('wbb: an unlinked number has no businesses', (select count(*) from public.wa_biz_mine('919000012009')) = 0);
select t.ok('wbb: owner sees their business, not marked health', (select count(*) from public.wa_biz_mine('919000012001') where name = 'ZZ Sai Kirana' and role = 'owner' and not health) = 1);
select t.ok('wbb: a pharmacy-tagged business is marked health', (select bool_and(health) from public.wa_biz_mine('919000012003')));
select t.ok('wbb: summary counts today''s orders, waiting and new customers',
  (public.wa_biz_summary('919000012001', (select v::uuid from wb where k = 'a'))->>'orders_today')::int = 2
  and (public.wa_biz_summary('919000012001', (select v::uuid from wb where k = 'a'))->>'waiting')::int = 2
  and (public.wa_biz_summary('919000012001', (select v::uuid from wb where k = 'a'))->>'new_customers')::int = 1);
select t.ok('wbb: owner gets the join code, staff does not',
  public.wa_biz_summary('919000012001', (select v::uuid from wb where k = 'a'))->>'join_code' = (select v from wb where k = 'code')
  and public.wa_biz_summary('919000012002', (select v::uuid from wb where k = 'a'))->>'join_code' is null);
select t.ok('wbb: another shop''s owner cannot read A', t.fails($$select public.wa_biz_summary('919000012003', (select v::uuid from wb where k = 'a'))$$, 'not_allowed'));
select t.ok('wbb: an unlinked number is refused', t.fails($$select public.wa_biz_summary('919000012009', (select v::uuid from wb where k = 'a'))$$, 'not_linked'));

-- Catalogue.
select t.ok('wbb: staff adds an item by name and price', public.wa_biz_catalog_add('919000012002', (select v::uuid from wb where k = 'a'), 'Toor dal 1 kg', 16000, null) is not null);
reset role;
select t.ok('wbb: the item is in A''s catalogue', (select count(*) from customer_vault.catalog_items where business_id = (select v::uuid from wb where k = 'a') and name = 'Toor dal 1 kg' and price_paise = 16000) = 1);
set role service_role;
select t.ok('wbb: a photo must be in A''s own folder', t.fails(format('select public.wa_biz_catalog_add(%L, %L, %L, 100, %L)', '919000012001', (select v from wb where k = 'a'), 'Rice', (select v from wb where k = 'b') || '/x.jpg'), 'bad_path')
  and t.fails(format('select public.wa_biz_catalog_add(%L, %L, %L, 100, %L)', '919000012001', (select v from wb where k = 'a'), 'Rice', (select v from wb where k = 'a') || '/../x.jpg'), 'bad_path'));
select t.ok('wbb: a non-member cannot add', t.fails(format('select public.wa_biz_catalog_add(%L, %L, %L, 100, null)', '919000012003', (select v from wb where k = 'a'), 'Rice'), 'not_allowed'));
select t.ok('wbb: the page''s name rule still applies', t.fails(format('select public.wa_biz_catalog_add(%L, %L, %L, 100, null)', '919000012001', (select v from wb where k = 'a'), '   '), 'bad_name'));

-- Orders: codes only, never a name or phone.
select t.ok('wbb: open orders list with a customer code', (select count(*) from public.wa_biz_orders('919000012001', (select v::uuid from wb where k = 'a')) where customer_code ~ '^CU-[0-9A-F]{4}$') = 2);
reset role;
select t.as_user('00000000-0000-0000-0000-0000000f2001');
select customer_vault.quote_order((select v::uuid from wb where k = 'o1'), '[{"name":"Toor dal","qty":2,"price_paise":16000}]', null, null);
select t.as_user('00000000-0000-0000-0000-0000000f2004');
select customer_vault.answer_quote((select v::uuid from wb where k = 'o1'), true);
select t.as_user(null);
set role service_role;
select t.ok('wbb: an accepted order can be marked ready from the bot', public.wa_biz_order_ready('919000012001', (select v::uuid from wb where k = 'a'), (select v::uuid from wb where k = 'o1')) is not null);
reset role;
select t.ok('wbb: the order is now ready', (select status from customer_vault.biz_orders where id = (select v::uuid from wb where k = 'o1')) = 'ready');
set role service_role;
select t.ok('wbb: an order of another business is not found', t.fails(format('select public.wa_biz_order_ready(%L, %L, %L)', '919000012003', (select v from wb where k = 'b'), (select v from wb where k = 'o2')), 'not_found'));
reset role;
