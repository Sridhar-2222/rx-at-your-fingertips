-- Orders & Quotes (20261109161348). Synthetic data only.
-- O = owner of business A, S = staff of A, C = customer joined to A, D = customer who left A, Z = stranger, X = owner of B.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000e0001', 'oq-owner@example.test'),
  ('00000000-0000-0000-0000-0000000e0002', 'oq-staff@example.test'),
  ('00000000-0000-0000-0000-0000000e0003', 'oq-customer@example.test'),
  ('00000000-0000-0000-0000-0000000e0004', 'oq-left@example.test'),
  ('00000000-0000-0000-0000-0000000e0005', 'oq-stranger@example.test'),
  ('00000000-0000-0000-0000-0000000e0006', 'oq-other-owner@example.test');
create temp table oq(k text primary key, v text);
grant all on oq to authenticated, anon;

select t.as_user('00000000-0000-0000-0000-0000000e0001');
insert into oq values ('a', customer_vault.create_business('ZZ Ravi Hardware', null)::text);
insert into oq values ('code', customer_vault.business_join_code((select v::uuid from oq where k = 'a')));
select t.as_user('00000000-0000-0000-0000-0000000e0006');
insert into oq values ('b', customer_vault.create_business('ZZ Other Shop', null)::text);
reset role;
insert into customer_vault.business_members(business_id, user_id, role) values ((select v::uuid from oq where k = 'a'), '00000000-0000-0000-0000-0000000e0002', 'staff');
select t.as_user('00000000-0000-0000-0000-0000000e0003');
select customer_vault.link_business((select v from oq where k = 'code'), true);
select t.as_user('00000000-0000-0000-0000-0000000e0004');
select customer_vault.link_business((select v from oq where k = 'code'), true);
select customer_vault.unlink_business((select v::uuid from oq where k = 'a'));

-- Visitors and strangers cannot order; nobody writes the table directly.
select t.as_user(null);
select t.ok('oq: visitors cannot order', t.fails($$select customer_vault.place_order((select v::uuid from oq where k = 'a'), '[{"name":"Cement","qty":1}]')$$));
select t.as_user('00000000-0000-0000-0000-0000000e0005');
select t.ok('oq: a stranger (not joined) cannot order', t.fails($$select customer_vault.place_order((select v::uuid from oq where k = 'a'), '[{"name":"Cement","qty":1}]')$$, 'not_joined'));
select t.as_user('00000000-0000-0000-0000-0000000e0004');
select t.ok('oq: a customer who left cannot order', t.fails($$select customer_vault.place_order((select v::uuid from oq where k = 'a'), '[{"name":"Cement","qty":1}]')$$, 'not_joined'));

-- C orders. Items are checked; prices sent by a customer are dropped.
select t.as_user('00000000-0000-0000-0000-0000000e0003');
select t.ok('oq: customer cannot write the table directly', t.fails($$insert into customer_vault.biz_orders(business_id, customer_id, number, started_by, status, lines, created_by) values ((select v::uuid from oq where k = 'a'), auth.uid(), 99, 'customer', 'done', '[{"name":"x","qty":1}]', auth.uid())$$));
select t.ok('oq: an empty order is refused', t.fails($$select customer_vault.place_order((select v::uuid from oq where k = 'a'), '[]')$$, 'no_items'));
select t.ok('oq: zero quantity is refused', t.fails($$select customer_vault.place_order((select v::uuid from oq where k = 'a'), '[{"name":"Cement","qty":0}]')$$, 'bad_qty'));
select t.ok('oq: a blank item name is refused', t.fails($$select customer_vault.place_order((select v::uuid from oq where k = 'a'), '[{"name":"  ","qty":1}]')$$, 'bad_item'));
insert into oq values ('o1', customer_vault.place_order((select v::uuid from oq where k = 'a'), '[{"name":" Cement bag ","qty":10,"unit":"bag","price_paise":1}, {"name":"Sand","qty":1.5,"unit":"ton"}]', 'Deliver Monday')::text);
select t.ok('oq: order saved as requested, number 1, names trimmed, customer prices dropped',
  (select status = 'requested' and number = 1 and started_by = 'customer' and lines->0->>'name' = 'Cement bag' and not (lines->0 ? 'price_paise') and total_paise is null and note = 'Deliver Monday'
   from customer_vault.biz_orders where id = (select v::uuid from oq where k = 'o1')));
insert into oq values ('o2', customer_vault.place_order((select v::uuid from oq where k = 'a'), '[{"name":"Paint","qty":2}]')::text);
select t.ok('oq: next order is number 2', (select number = 2 from customer_vault.biz_orders where id = (select v::uuid from oq where k = 'o2')));
select t.ok('oq: customer cannot quote their own order', t.fails($$select customer_vault.quote_order((select v::uuid from oq where k = 'o1'), '[{"name":"Cement bag","qty":10,"price_paise":1}]')$$, 'not_allowed'));
select t.ok('oq: customer cannot mark done', t.fails($$select customer_vault.set_order_status((select v::uuid from oq where k = 'o1'), 'done')$$, 'not_allowed'));
select t.ok('oq: customer cannot accept before a quote', t.fails($$select customer_vault.answer_quote((select v::uuid from oq where k = 'o1'), true)$$, 'wrong_status'));

-- Others see nothing.
select t.as_user('00000000-0000-0000-0000-0000000e0005');
select t.ok('oq: a stranger sees no orders', (select count(*) = 0 from customer_vault.biz_orders));
select t.as_user('00000000-0000-0000-0000-0000000e0006');
select t.ok('oq: another business sees no orders of A', (select count(*) = 0 from customer_vault.biz_orders));
select t.ok('oq: another business cannot quote A''s order', t.fails($$select customer_vault.quote_order((select v::uuid from oq where k = 'o1'), '[{"name":"Cement bag","qty":10,"price_paise":1}]')$$, 'not_allowed'));

-- Staff of A prices it; the total is worked out by the database.
select t.as_user('00000000-0000-0000-0000-0000000e0002');
select t.ok('oq: staff sees both orders', (select count(*) = 2 from customer_vault.biz_orders));
select t.ok('oq: every line needs a price', t.fails($$select customer_vault.quote_order((select v::uuid from oq where k = 'o1'), '[{"name":"Cement bag","qty":10,"price_paise":42000},{"name":"Sand","qty":1.5}]')$$, 'price_needed'));
select t.ok('oq: a negative price is refused', t.fails($$select customer_vault.quote_order((select v::uuid from oq where k = 'o1'), '[{"name":"Cement bag","qty":10,"price_paise":-1}]')$$, 'bad_price'));
select t.ok('oq: a past "valid until" is refused', t.fails($$select customer_vault.quote_order((select v::uuid from oq where k = 'o1'), '[{"name":"Cement bag","qty":10,"price_paise":42000}]', null, current_date - 1)$$, 'bad_date'));
select t.ok('oq: quote total = 10 × 420 + 1.5 × 1800 = 6900 rupees',
  (select customer_vault.quote_order((select v::uuid from oq where k = 'o1'), '[{"name":"Cement bag","qty":10,"unit":"bag","price_paise":42000},{"name":"Sand","qty":1.5,"unit":"ton","price_paise":180000}]', 'Delivery free', current_date + 7) = 690000));
select t.ok('oq: order is quoted with the reply and date', (select status = 'quoted' and total_paise = 690000 and reply = 'Delivery free' and valid_until = current_date + 7 from customer_vault.biz_orders where id = (select v::uuid from oq where k = 'o1')));
select t.ok('oq: staff cannot mark a quote done before the customer accepts', t.fails($$select customer_vault.set_order_status((select v::uuid from oq where k = 'o1'), 'done')$$, 'wrong_status'));

-- C accepts; A marks ready and done.
select t.as_user('00000000-0000-0000-0000-0000000e0003');
select t.ok('oq: customer sees the quote', (select total_paise = 690000 from customer_vault.biz_orders where id = (select v::uuid from oq where k = 'o1')));
select t.ok('oq: customer accepts', (select customer_vault.answer_quote((select v::uuid from oq where k = 'o1'), true) = 'accepted'));
select t.ok('oq: customer cannot cancel after accepting', t.fails($$select customer_vault.set_order_status((select v::uuid from oq where k = 'o1'), 'cancelled')$$, 'wrong_status'));
select t.ok('oq: customer cancels the other (still requested) order', (select customer_vault.set_order_status((select v::uuid from oq where k = 'o2'), 'cancelled') = 'cancelled'));
select t.as_user('00000000-0000-0000-0000-0000000e0001');
select t.ok('oq: owner cannot re-quote an accepted order', t.fails($$select customer_vault.quote_order((select v::uuid from oq where k = 'o1'), '[{"name":"x","qty":1,"price_paise":1}]')$$, 'wrong_status'));
select t.ok('oq: owner marks ready, then done', (select customer_vault.set_order_status((select v::uuid from oq where k = 'o1'), 'ready') = 'ready' and customer_vault.set_order_status((select v::uuid from oq where k = 'o1'), 'done') = 'done'));
select t.ok('oq: a done order cannot be cancelled', t.fails($$select customer_vault.set_order_status((select v::uuid from oq where k = 'o1'), 'cancelled')$$, 'wrong_status'));
select t.ok('oq: an unknown status is refused', t.fails($$select customer_vault.set_order_status((select v::uuid from oq where k = 'o2'), 'paid')$$));
select t.ok('oq: cancelled by the customer is recorded', (select cancelled_by = 'customer' from customer_vault.biz_orders where id = (select v::uuid from oq where k = 'o2')));

-- A sends a quote straight to C; not to someone who left or never joined.
select t.ok('oq: quote straight to a joined customer', not t.fails($$insert into oq values ('q1', customer_vault.create_quote((select v::uuid from oq where k = 'a'), '00000000-0000-0000-0000-0000000e0003', '[{"name":"Tiles 2x2","qty":120,"unit":"box","price_paise":65000}]', null, null)::text)$$));
select t.ok('oq: that quote is number 3, started by the business', (select number = 3 and started_by = 'business' and status = 'quoted' and total_paise = 7800000 from customer_vault.biz_orders where id = (select v::uuid from oq where k = 'q1')));
select t.ok('oq: no quote to a customer who left', t.fails($$select customer_vault.create_quote((select v::uuid from oq where k = 'a'), '00000000-0000-0000-0000-0000000e0004', '[{"name":"x","qty":1,"price_paise":1}]')$$, 'not_joined'));
select t.ok('oq: no quote to a stranger', t.fails($$select customer_vault.create_quote((select v::uuid from oq where k = 'a'), '00000000-0000-0000-0000-0000000e0005', '[{"name":"x","qty":1,"price_paise":1}]')$$, 'not_joined'));
select t.as_user('00000000-0000-0000-0000-0000000e0006');
select t.ok('oq: another business cannot quote A''s customers in A''s name', t.fails($$select customer_vault.create_quote((select v::uuid from oq where k = 'a'), '00000000-0000-0000-0000-0000000e0003', '[{"name":"x","qty":1,"price_paise":1}]')$$, 'not_allowed'));

-- An expired quote cannot be accepted, but can be declined.
reset role;
update customer_vault.biz_orders set valid_until = current_date - 1 where id = (select v::uuid from oq where k = 'q1');
select t.as_user('00000000-0000-0000-0000-0000000e0003');
select t.ok('oq: an expired quote cannot be accepted', t.fails($$select customer_vault.answer_quote((select v::uuid from oq where k = 'q1'), true)$$, 'quote_expired'));
select t.ok('oq: an expired quote can be declined', (select customer_vault.answer_quote((select v::uuid from oq where k = 'q1'), false) = 'declined'));
select t.ok('oq: customer sees all three of their orders', (select count(*) = 3 from customer_vault.biz_orders));
select t.as_user('00000000-0000-0000-0000-0000000e0004');
select t.ok('oq: the customer who left sees none of C''s orders', (select count(*) = 0 from customer_vault.biz_orders));
reset role;
