-- End-to-end chemist <-> distributor flow (issue #11 acceptance): chemist orders 10, distributor confirms 7,
-- prices it, bills it; chemist receives it. Bill, stock and ledger must all reflect 7. Synthetic data only.
-- CO = chemist owner, CS = chemist staff, DO = distributor owner, XO = other chemist owner, XD = other distributor.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000006c1', 'e2e-chem-owner@example.test'),
  ('00000000-0000-0000-0000-0000000006c2', 'e2e-chem-staff@example.test'),
  ('00000000-0000-0000-0000-0000000006d1', 'e2e-dist-owner@example.test'),
  ('00000000-0000-0000-0000-0000000006e1', 'e2e-other-chem@example.test'),
  ('00000000-0000-0000-0000-0000000006f1', 'e2e-other-dist@example.test'),
  ('00000000-0000-0000-0000-0000000006a1', 'e2e-device-pilot@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('60000000-0000-0000-0000-00000000000c', 'chemist', 'ZZ E2E Chemist'),
  ('60000000-0000-0000-0000-00000000000d', 'distributor', 'ZZ E2E Distributor'),
  ('60000000-0000-0000-0000-00000000000e', 'chemist', 'ZZ E2E Other Chemist'),
  ('60000000-0000-0000-0000-00000000000f', 'distributor', 'ZZ E2E Other Distributor');
insert into public.business_members(business_id, user_id, role) values
  ('60000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000006c1', 'owner'),
  ('60000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000006c2', 'staff'),
  ('60000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000006d1', 'owner'),
  ('60000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-0000000006e1', 'owner'),
  ('60000000-0000-0000-0000-00000000000f', '00000000-0000-0000-0000-0000000006f1', 'owner');
insert into public.distributor_chemist_links(distributor_id, chemist_id, status) values
  ('60000000-0000-0000-0000-00000000000d', '60000000-0000-0000-0000-00000000000c', 'active');
insert into storage.buckets(id, name) select 'bill-files', 'bill-files' where not exists (select 1 from storage.buckets where id = 'bill-files');

create temp table e2e(k text primary key, val text);
grant all on e2e to anon, authenticated;

-- Chemist already stocks 3 strips of Dolo; the order adds to that row.
select t.as_user('00000000-0000-0000-0000-0000000006c1');
with n as (insert into public.shop_stock_entries(business_id, product_name, quantity)
  values ('60000000-0000-0000-0000-00000000000c', 'TEST Dolo 650', 3) returning id)
insert into e2e select 'dolo', id::text from n;

-- 1. Chemist staff orders 10 Dolo + 4 Azee.
select t.as_user('00000000-0000-0000-0000-0000000006a1');
select t.ok('authenticated device-only pilot without membership cannot read tenant stock or orders',
  t.rows($q$select 1 from public.shop_stock_entries$q$) = 0
  and t.rows($q$select 1 from public.orders$q$) = 0
  and t.rows($q$select 1 from public.order_items$q$) = 0);
select t.ok('authenticated device-only pilot cannot request access to another shop',
  t.fails($q$select public.request_trade_link('60000000-0000-0000-0000-00000000000c', '60000000-0000-0000-0000-00000000000d')$q$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000006c2');
select t.ok('direct order inserts are denied; submit_order is the write path',
  t.fails($q$insert into public.orders(chemist_id, distributor_id, client_request_id, status)
    values ('60000000-0000-0000-0000-00000000000c', '60000000-0000-0000-0000-00000000000d', gen_random_uuid(), 'submitted')$q$, 'permission denied'));
insert into e2e values ('order', public.submit_order('60000000-0000-0000-0000-00000000000c', '60000000-0000-0000-0000-00000000000d',
  '6e2e0000-0000-0000-0000-000000000001', 'E2E', '[{"product_name":"TEST Dolo 650","qty":10},{"product_name":"TEST Azee 500","qty":4}]'));
select t.ok('direct order-item inserts are denied; submit_order owns line creation',
  t.fails(format($q$insert into public.order_items(order_id, product_name, requested_qty)
    values (%L, 'TEST bypass', 1)$q$, (select val from e2e where k='order')), 'permission denied'));
select t.as_user('00000000-0000-0000-0000-0000000006d1');
select t.ok('direct trade-link inserts are denied; link RPCs own relationship changes',
  t.fails($q$insert into public.distributor_chemist_links(distributor_id, chemist_id, status)
    values ('60000000-0000-0000-0000-00000000000d', '60000000-0000-0000-0000-00000000000e', 'active')$q$, 'permission denied'));
insert into e2e select 'i_dolo', id from public.order_items where order_id = (select val::uuid from e2e where k='order') and product_name = 'TEST Dolo 650';
insert into e2e select 'i_azee', id from public.order_items where order_id = (select val::uuid from e2e where k='order') and product_name = 'TEST Azee 500';

-- 2. Distributor confirms 7 Dolo (short supply) and all 4 Azee.
select t.ok('distributor confirms 7 of 10: order is part_fulfilled',
  public.respond_order((select val::uuid from e2e where k='order'), false,
    jsonb_build_array(jsonb_build_object('id', (select val from e2e where k='i_dolo'), 'confirmed_qty', 7),
                      jsonb_build_object('id', (select val from e2e where k='i_azee'), 'confirmed_qty', 4))) = 'part_fulfilled');

-- 3. Pricing. Only the distributor; only valid GST slabs; billing waits for prices.
select t.as_user('00000000-0000-0000-0000-0000000006c1');
select t.ok('chemist cannot set the rates', t.fails(format($q$select public.set_order_item_rates(%L, '[]')$q$, (select val from e2e where k='order')), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000006f1');
select t.ok('another distributor cannot set the rates', t.fails(format($q$select public.set_order_item_rates(%L, '[]')$q$, (select val from e2e where k='order')), 'not_allowed'));
select t.ok('another distributor cannot see the totals', t.fails(format('select * from public.order_bill_totals(%L)', (select val from e2e where k='order')), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000006d1');
select t.ok('GST must be a valid slab', t.fails(format($q$select public.set_order_item_rates(%L, %L)$q$, (select val from e2e where k='order'),
  jsonb_build_array(jsonb_build_object('id', (select val from e2e where k='i_dolo'), 'rate', 25, 'gst_percent', 7)))::text, 'bad_gst'));
select t.ok('bill refused while a confirmed line has no rate', t.fails(format($q$select public.record_bill_from_order(%L, 'E2E-1', 'x')$q$, (select val from e2e where k='order')), 'lines_not_priced'));
select public.set_order_item_rates((select val::uuid from e2e where k='order'),
  jsonb_build_array(jsonb_build_object('id', (select val from e2e where k='i_dolo'), 'rate', 25.50, 'gst_percent', 12, 'batch', 'B7', 'expiry_date', '2028-03-31'),
                    jsonb_build_object('id', (select val from e2e where k='i_azee'), 'rate', 80, 'gst_percent', 12)));
-- 7 x 25.50 = 178.50; 4 x 80 = 320.00; subtotal 498.50; GST 12% = 21.42 + 38.40 = 59.82; total 558.32
select t.ok('totals come from confirmed qty x rate: 498.50 + 59.82 GST = 558.32',
  (select (subtotal, tax, grand_total, unpriced_lines) = (498.50::numeric, 59.82::numeric, 558.32::numeric, 0)
   from public.order_bill_totals((select val::uuid from e2e where k='order'))));

-- 4. Bill (file must exist in the distributor's folder for this order, as record_bill already requires).
insert into storage.objects(bucket_id, name)
  values ('bill-files', '60000000-0000-0000-0000-00000000000d/' || (select val from e2e where k='order') || '/bill.pdf');
select t.as_user('00000000-0000-0000-0000-0000000006c1');
select t.ok('chemist cannot bill', t.fails(format($q$select public.record_bill_from_order(%L, 'E2E-1', %L)$q$, (select val from e2e where k='order'),
  '60000000-0000-0000-0000-00000000000d/' || (select val from e2e where k='order') || '/bill.pdf'), 'not_allowed'));
select t.ok('chemist cannot receive before the bill', t.fails(format($q$select public.receive_order(%L, '[]', null)$q$, (select val from e2e where k='order')), 'order_not_billed'));
select t.as_user('00000000-0000-0000-0000-0000000006d1');
insert into e2e values ('bill', public.record_bill_from_order((select val::uuid from e2e where k='order'), 'E2E-1',
  '60000000-0000-0000-0000-00000000000d/' || (select val from e2e where k='order') || '/bill.pdf'));
select t.ok('bill total equals the computed total (558.32) and the order is billed',
  (select grand_total = 558.32 and subtotal = 498.50 and tax_total = 59.82 from public.bills where id = (select val::uuid from e2e where k='bill'))
  and (select status = 'billed' from public.orders where id = (select val::uuid from e2e where k='order')));
select t.ok('prices cannot change after billing', t.fails(format($q$select public.set_order_item_rates(%L, %L)$q$, (select val from e2e where k='order'),
  jsonb_build_array(jsonb_build_object('id', (select val from e2e where k='i_dolo'), 'rate', 1)))::text, 'order_not_ready'));

-- 5. Chemist receives: 7 Dolo into the existing row, 4 Azee as a new row needing review.
select t.as_user('00000000-0000-0000-0000-0000000006e1');
select t.ok('another chemist cannot receive this order', t.fails(format($q$select public.receive_order(%L, '[]', null)$q$, (select val from e2e where k='order')), 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000006c2');
select t.ok('cannot receive more than was confirmed (8 > 7)', t.fails(format($q$select public.receive_order(%L, %L, null)$q$, (select val from e2e where k='order'),
  jsonb_build_array(jsonb_build_object('item_id', (select val from e2e where k='i_dolo'), 'qty', 8, 'entry_id', (select val from e2e where k='dolo')),
                    jsonb_build_object('item_id', (select val from e2e where k='i_azee'), 'qty', 4)))::text, 'bad_qty'));
select t.ok('every confirmed line must be answered', t.fails(format($q$select public.receive_order(%L, %L, null)$q$, (select val from e2e where k='order'),
  jsonb_build_array(jsonb_build_object('item_id', (select val from e2e where k='i_dolo'), 'qty', 7)))::text, 'missing_items'));
select t.ok('cannot add the goods to another shop''s stock row', t.fails(format($q$select public.receive_order(%L, %L, null)$q$, (select val from e2e where k='order'),
  jsonb_build_array(jsonb_build_object('item_id', (select val from e2e where k='i_dolo'), 'qty', 7, 'entry_id', gen_random_uuid()),
                    jsonb_build_object('item_id', (select val from e2e where k='i_azee'), 'qty', 4)))::text, 'bad_entry'));
select t.ok('nothing was written by the refused attempts',
  (select quantity = 3 from public.shop_stock_entries where id = (select val::uuid from e2e where k='dolo'))
  and t.rows($q$select 1 from public.order_receipts where order_id = (select val::uuid from e2e where k='order')$q$) = 0);
select t.ok('staff receives the order: 2 lines',
  public.receive_order((select val::uuid from e2e where k='order'),
    jsonb_build_array(jsonb_build_object('item_id', (select val from e2e where k='i_dolo'), 'qty', 7, 'entry_id', (select val from e2e where k='dolo')),
                      jsonb_build_object('item_id', (select val from e2e where k='i_azee'), 'qty', 4)), 'All good') = 2);
select t.ok('stock reflects 7: existing Dolo row went 3 -> 10',
  (select quantity = 10 from public.shop_stock_entries where id = (select val::uuid from e2e where k='dolo')));
select t.ok('new Azee row has 4, batch-less, needs review (never auto-verified)',
  (select quantity = 4 and review_status = 'needs_review' from public.shop_stock_entries
   where business_id = '60000000-0000-0000-0000-00000000000c' and product_name = 'TEST Azee 500'));
select t.ok('stock movement for Dolo is a purchase of 7 at 25.50 against bill E2E-1 from the distributor',
  (select count(*) = 1 and bool_and(kind = 'purchase' and qty = 7 and rate = 25.50 and invoice_ref = 'E2E-1' and party = 'ZZ E2E Distributor' and qty_after = 10)
   from public.stock_movements where entry_id = (select val::uuid from e2e where k='dolo')));
select t.ok('receipt line records 7 for Dolo', (select received_qty = 7 from public.order_receipt_lines where order_item_id = (select val::uuid from e2e where k='i_dolo')));
select t.ok('cannot receive the same order twice', t.fails(format($q$select public.receive_order(%L, '[]', null)$q$, (select val from e2e where k='order')), 'already_received'));
select t.ok('receipt rows cannot be written directly', t.fails(format($q$insert into public.order_receipts(order_id, chemist_id, distributor_id, received_by) values (gen_random_uuid(), %L, %L, auth.uid())$q$,
  '60000000-0000-0000-0000-00000000000c', '60000000-0000-0000-0000-00000000000d'), 'permission denied'));

-- 6. Delivery confirmation is visible to the distributor, not to other shops.
select t.as_user('00000000-0000-0000-0000-0000000006d1');
select t.ok('distributor sees the delivery confirmation and received quantities',
  t.rows($q$select 1 from public.order_receipts$q$) >= 1 and t.rows($q$select 1 from public.order_receipt_lines where received_qty = 7$q$) = 1);
select t.as_user('00000000-0000-0000-0000-0000000006e1');
select t.ok('other chemist sees no receipts', t.rows($q$select 1 from public.order_receipts$q$) = 0 and t.rows($q$select 1 from public.order_receipt_lines$q$) = 0);

-- 7. Ledger: billed 558.32, distributor records a 300 payment, outstanding 258.32 for both parties.
select t.as_user('00000000-0000-0000-0000-0000000006d1');
select public.record_payment('60000000-0000-0000-0000-00000000000d', '60000000-0000-0000-0000-00000000000c', 300, current_date, 'upi', 'E2E-UPI', null);
select t.ok('ledger (distributor view): billed 558.32, paid 300, outstanding 258.32',
  (select (billed, paid, outstanding) = (558.32::numeric, 300::numeric, 258.32::numeric)
   from public.party_ledger_summary('60000000-0000-0000-0000-00000000000d', '60000000-0000-0000-0000-00000000000c')));
select t.as_user('00000000-0000-0000-0000-0000000006c2');
select t.ok('ledger (chemist view) matches', (select outstanding = 258.32 from public.party_ledger_summary('60000000-0000-0000-0000-00000000000d', '60000000-0000-0000-0000-00000000000c')));
select t.as_user('00000000-0000-0000-0000-0000000006e1');
select t.ok('outsider cannot read the ledger', t.fails($q$select * from public.party_ledger_summary('60000000-0000-0000-0000-00000000000d', '60000000-0000-0000-0000-00000000000c')$q$, 'not_allowed'));
select t.as_user(null);
select t.ok('visitor cannot call fulfilment RPCs', t.fails($q$select * from public.party_ledger_summary(gen_random_uuid(), gen_random_uuid())$q$, 'permission denied')
  and t.fails($q$select public.receive_order(gen_random_uuid(), '[]', null)$q$, 'permission denied'));
reset role;
select t.ok('every step was audited (submit, respond, set_rates, bill, 2 purchases, receive, payment)',
  (select count(*) >= 8 from public.audit_logs where business_id in ('60000000-0000-0000-0000-00000000000c', '60000000-0000-0000-0000-00000000000d')));
