-- Distributor stock sharing and order allocation safety. Synthetic rows only.
-- DO = distributor owner, DS = distributor staff, C1/C2 = linked chemist owners, X = unlinked chemist.
INSERT INTO auth.users(id, email) VALUES
  ('00000000-0000-0000-0000-000000000851', 'stock-dist-owner@example.test'),
  ('00000000-0000-0000-0000-000000000852', 'stock-dist-staff@example.test'),
  ('00000000-0000-0000-0000-000000000861', 'stock-chemist-one@example.test'),
  ('00000000-0000-0000-0000-000000000862', 'stock-chemist-two@example.test'),
  ('00000000-0000-0000-0000-000000000863', 'stock-other-chemist@example.test'),
  ('00000000-0000-0000-0000-000000000864', 'stock-chemist-staff@example.test');
INSERT INTO public.businesses(id, kind, legal_name) VALUES
  ('85000000-0000-0000-0000-00000000000d', 'distributor', 'ZZ Stock Distributor'),
  ('85000000-0000-0000-0000-00000000000c', 'chemist', 'ZZ Stock Chemist One'),
  ('85000000-0000-0000-0000-00000000000e', 'chemist', 'ZZ Stock Chemist Two'),
  ('85000000-0000-0000-0000-00000000000f', 'chemist', 'ZZ Stock Other Chemist');
INSERT INTO public.business_members(business_id, user_id, role) VALUES
  ('85000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-000000000851', 'owner'),
  ('85000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-000000000852', 'staff'),
  ('85000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000861', 'owner'),
  ('85000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-000000000864', 'staff'),
  ('85000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-000000000862', 'owner'),
  ('85000000-0000-0000-0000-00000000000f', '00000000-0000-0000-0000-000000000863', 'owner');
INSERT INTO public.distributor_chemist_links(distributor_id, chemist_id, status) VALUES
  ('85000000-0000-0000-0000-00000000000d', '85000000-0000-0000-0000-00000000000c', 'active'),
  ('85000000-0000-0000-0000-00000000000d', '85000000-0000-0000-0000-00000000000e', 'active');
CREATE TEMP TABLE ds(k text PRIMARY KEY, val text);
GRANT ALL ON ds TO anon, authenticated;

SELECT t.as_user('00000000-0000-0000-0000-000000000861');
SELECT public.save_chemist_capture('85000000-0000-0000-0000-0000000000dd',
  '85000000-0000-0000-0000-00000000000c', 'product', '[]'::jsonb, '{}'::jsonb);
SELECT t.ok('chemist can read its own capture draft',
  (SELECT count(*) = 1 FROM public.chemist_capture_drafts WHERE id='85000000-0000-0000-0000-0000000000dd'));
SELECT t.as_user('00000000-0000-0000-0000-000000000864');
SELECT t.ok('same-shop staff cannot read another member capture draft',
  (SELECT count(*) = 0 FROM public.chemist_capture_drafts WHERE id='85000000-0000-0000-0000-0000000000dd'));
SELECT t.as_user('00000000-0000-0000-0000-000000000862');
SELECT t.ok('another chemist cannot read the capture draft',
  (SELECT count(*) = 0 FROM public.chemist_capture_drafts WHERE id='85000000-0000-0000-0000-0000000000dd'));

SELECT t.as_user('00000000-0000-0000-0000-000000000851');
SELECT t.ok('distributor imports a published stock snapshot through the audited RPC',
  public.import_distributor_stock('85000000-0000-0000-0000-00000000000d', 'stock.csv', repeat('a', 64),
    '[{"name":"TEST Paracetamol 500","qty":5,"batch":"B1","mrp":30,"rate":20,"gst":12,"expiry":"2027-12-31"},
      {"name":"TEST Paracetamol 500","qty":3,"batch":"B2","mrp":30,"rate":20,"gst":12,"expiry":"2028-06-30"}]') IS NOT NULL);
SELECT t.ok('duplicate import hash is rejected without creating another upload',
  t.fails($q$SELECT public.import_distributor_stock('85000000-0000-0000-0000-00000000000d', 'copy.csv', repeat('a',64), '[{"name":"TEST Paracetamol 500","qty":8}]')$q$, 'duplicate_file')
  AND (SELECT count(*) = 1 FROM public.stock_uploads WHERE distributor_id='85000000-0000-0000-0000-00000000000d' AND file_sha256=repeat('a',64)));
SELECT t.ok('invalid negative quantity import is rejected without a published upload',
  t.fails($q$SELECT public.import_distributor_stock('85000000-0000-0000-0000-00000000000d', 'bad.csv', repeat('c',64), '[{"name":"TEST Bad","qty":-1}]')$q$, 'bad_row_1')
  AND (SELECT count(*) = 0 FROM public.stock_uploads WHERE file_sha256=repeat('c',64)));
RESET ROLE;
SELECT t.ok('failed invalid import leaves the current inventory active and unchanged',
  (SELECT on_hand = 8 AND is_active FROM public.distributor_inventory WHERE distributor_id='85000000-0000-0000-0000-00000000000d'));
INSERT INTO ds VALUES
  ('link1', (SELECT id::text FROM public.distributor_chemist_links WHERE chemist_id = '85000000-0000-0000-0000-00000000000c')),
  ('link2', (SELECT id::text FROM public.distributor_chemist_links WHERE chemist_id = '85000000-0000-0000-0000-00000000000e')),
  ('inventory', (SELECT id::text FROM public.distributor_inventory WHERE distributor_id = '85000000-0000-0000-0000-00000000000d'));

SELECT t.as_user('00000000-0000-0000-0000-000000000852');
SELECT t.ok('distributor staff cannot change per-chemist visibility',
  t.fails(format($q$SELECT public.set_distributor_stock_visibility(%L, 'exact')$q$, (SELECT val FROM ds WHERE k='link1')), 'not_allowed'));
SELECT t.as_user('00000000-0000-0000-0000-000000000851');
SELECT t.ok('owner sees both active chemists hidden by default',
  (SELECT count(*) = 2 AND bool_and(visibility_mode = 'hidden')
   FROM public.list_distributor_stock_sharing('85000000-0000-0000-0000-00000000000d')));
SELECT t.as_user('00000000-0000-0000-0000-000000000861');
SELECT t.ok('default-hidden stock returns no product names',
  (SELECT count(*) = 0 FROM public.list_distributor_stock_for_chemist('85000000-0000-0000-0000-00000000000c',
     '85000000-0000-0000-0000-00000000000d', 'Paracetamol')));
SELECT t.as_user('00000000-0000-0000-0000-000000000851');
SELECT t.ok('distributor owner enables availability-only sharing for chemist one',
  public.set_distributor_stock_visibility((SELECT val::uuid FROM ds WHERE k='link1'), 'availability') = 'ok');
SELECT t.ok('distributor owner separately enables exact-quantity sharing for chemist two',
  public.set_distributor_stock_visibility((SELECT val::uuid FROM ds WHERE k='link2'), 'exact') = 'ok');

SELECT t.as_user('00000000-0000-0000-0000-000000000861');
SELECT t.ok('chemist cannot directly read raw imports, inventory, reservations or settings',
  t.fails($q$SELECT 1 FROM public.distributor_stock$q$, 'permission denied')
  AND t.fails($q$SELECT 1 FROM public.distributor_inventory$q$, 'permission denied')
  AND t.fails($q$SELECT 1 FROM public.distributor_stock_reservations$q$, 'permission denied')
  AND t.fails($q$SELECT 1 FROM public.distributor_stock_sharing$q$, 'permission denied'));
SELECT t.ok('availability-only mode returns a badge but no exact count or commercial prices',
  (SELECT count(*) = 1 AND bool_and(has_stock AND available_qty IS NULL AND visibility_mode = 'availability'
      AND reported_at IS NOT NULL AND NOT (to_jsonb(s) ? 'mrp') AND NOT (to_jsonb(s) ? 'distributor_rate'))
   FROM public.list_distributor_stock_for_chemist('85000000-0000-0000-0000-00000000000c',
     '85000000-0000-0000-0000-00000000000d', 'Paracetamol') s));
SELECT t.ok('chemist cannot directly insert/update/delete stock rows or upload metadata',
  t.fails($q$INSERT INTO public.distributor_stock(distributor_id, upload_id, source_product_name, quantity) VALUES (gen_random_uuid(), gen_random_uuid(), 'TEST bypass', 99)$q$, 'permission denied')
  AND t.fails($q$UPDATE public.distributor_stock SET quantity = 999$q$, 'permission denied')
  AND t.fails($q$DELETE FROM public.distributor_stock$q$, 'permission denied')
  AND t.fails($q$INSERT INTO public.stock_uploads(distributor_id, file_name, file_sha256, uploaded_by) VALUES (gen_random_uuid(), 'bypass.csv', repeat('b',64), auth.uid())$q$, 'permission denied'));
SELECT t.as_user('00000000-0000-0000-0000-000000000863');
SELECT t.ok('unlinked chemist cannot query a linked shop stock catalogue',
  t.fails($q$SELECT * FROM public.list_distributor_stock_for_chemist('85000000-0000-0000-0000-00000000000c', '85000000-0000-0000-0000-00000000000d', 'Paracetamol')$q$, 'not_allowed'));

SELECT t.as_user('00000000-0000-0000-0000-000000000862');
SELECT t.ok('exact mode returns aggregate stock and only the available quantity',
  (SELECT count(*) = 1 AND bool_and(available_qty = 8 AND has_stock AND visibility_mode = 'exact')
   FROM public.list_distributor_stock_for_chemist('85000000-0000-0000-0000-00000000000e',
     '85000000-0000-0000-0000-00000000000d', 'Paracetamol')));

SELECT t.as_user('00000000-0000-0000-0000-000000000861');
SELECT t.ok('duplicate catalogue inventory lines are rejected before an order persists',
  t.fails(format($q$SELECT public.submit_order(%L,%L,%L,'',%L)$q$,
    '85000000-0000-0000-0000-00000000000c', '85000000-0000-0000-0000-00000000000d',
    '00000000-0000-0000-0000-000000000855',
    jsonb_build_array(
      jsonb_build_object('product_name','TEST Paracetamol 500','inventory_id',(SELECT val FROM ds WHERE k='inventory'),'qty',1),
      jsonb_build_object('product_name','TEST Paracetamol 500','inventory_id',(SELECT val FROM ds WHERE k='inventory'),'qty',1))), 'duplicate_stock_line')
  AND NOT EXISTS (SELECT 1 FROM public.orders WHERE client_request_id='00000000-0000-0000-0000-000000000855'));

-- Both chemists can submit requests against an unreserved snapshot; final confirmations serialize and reserve.
SELECT t.as_user('00000000-0000-0000-0000-000000000861');
INSERT INTO ds VALUES ('o1', public.submit_order('85000000-0000-0000-0000-00000000000c', '85000000-0000-0000-0000-00000000000d',
  '00000000-0000-0000-0000-000000000851', '', jsonb_build_array(jsonb_build_object('product_name', 'client-tamper', 'inventory_id', (SELECT val FROM ds WHERE k='inventory'), 'qty', 6)))::text);
SELECT t.as_user('00000000-0000-0000-0000-000000000862');
INSERT INTO ds VALUES ('o2', public.submit_order('85000000-0000-0000-0000-00000000000e', '85000000-0000-0000-0000-00000000000d',
  '00000000-0000-0000-0000-000000000852', '', jsonb_build_array(jsonb_build_object('product_name', 'TEST Paracetamol 500', 'inventory_id', (SELECT val FROM ds WHERE k='inventory'), 'qty', 4)))::text);
RESET ROLE;
INSERT INTO ds VALUES
  ('i1', (SELECT id::text FROM public.order_items WHERE order_id=(SELECT val::uuid FROM ds WHERE k='o1'))),
  ('i2', (SELECT id::text FROM public.order_items WHERE order_id=(SELECT val::uuid FROM ds WHERE k='o2')));
SELECT t.as_user('00000000-0000-0000-0000-000000000851');
SELECT t.ok('distributor confirms six units and database creates an atomic reservation',
  public.respond_order((SELECT val::uuid FROM ds WHERE k='o1'), false,
    jsonb_build_array(jsonb_build_object('id', (SELECT val FROM ds WHERE k='i1'), 'confirmed_qty', 6))) = 'accepted');
SELECT t.ok('a second confirmation cannot oversell and leaves its order pending',
  t.fails(format($q$SELECT public.respond_order(%L, false, %L)$q$, (SELECT val FROM ds WHERE k='o2'),
    jsonb_build_array(jsonb_build_object('id', (SELECT val FROM ds WHERE k='i2'), 'confirmed_qty', 4)))::text, 'insufficient_stock')
  AND (SELECT status = 'submitted' FROM public.orders WHERE id=(SELECT val::uuid FROM ds WHERE k='o2')));
SELECT t.as_user('00000000-0000-0000-0000-000000000862');
SELECT t.ok('chemist can cancel its pending order', public.cancel_order((SELECT val::uuid FROM ds WHERE k='o2')) = 'cancelled');
SELECT t.as_user('00000000-0000-0000-0000-000000000861');
SELECT t.ok('chemist can cancel an unbilled confirmed order', public.cancel_order((SELECT val::uuid FROM ds WHERE k='o1')) = 'cancelled');
RESET ROLE;
SELECT t.ok('cancellation releases the confirmed reservation',
  (SELECT status = 'released' AND released_qty = 6 FROM public.distributor_stock_reservations WHERE order_item_id=(SELECT val::uuid FROM ds WHERE k='i1')));
SELECT t.as_user('00000000-0000-0000-0000-000000000862');
SELECT t.ok('cancel restored the full exact availability',
  (SELECT available_qty = 8 FROM public.list_distributor_stock_for_chemist('85000000-0000-0000-0000-00000000000e',
    '85000000-0000-0000-0000-00000000000d', 'Paracetamol')));

SELECT t.as_user('00000000-0000-0000-0000-000000000861');
INSERT INTO ds VALUES ('o3', public.submit_order('85000000-0000-0000-0000-00000000000c', '85000000-0000-0000-0000-00000000000d',
  '00000000-0000-0000-0000-000000000853', '', jsonb_build_array(jsonb_build_object('product_name', 'TEST Paracetamol 500', 'qty', 6)))::text);
SELECT t.ok('repeating a client request id returns the existing order without duplicating lines',
  public.submit_order('85000000-0000-0000-0000-00000000000c', '85000000-0000-0000-0000-00000000000d',
    '00000000-0000-0000-0000-000000000853', '', jsonb_build_array(jsonb_build_object('product_name', 'ignored retry payload', 'qty', 1)))
    = (SELECT val::uuid FROM ds WHERE k='o3')
  AND (SELECT count(order_id) = 1 FROM public.order_items WHERE order_id=(SELECT val::uuid FROM ds WHERE k='o3')));
RESET ROLE;
INSERT INTO ds VALUES ('i3', (SELECT id::text FROM public.order_items WHERE order_id=(SELECT val::uuid FROM ds WHERE k='o3')));
SELECT t.ok('free-text shortage line binds only an exact-name shared inventory item',
  (SELECT inventory_id = (SELECT val::uuid FROM ds WHERE k='inventory')
   FROM public.order_items WHERE id=(SELECT val::uuid FROM ds WHERE k='i3')));
SELECT t.as_user('00000000-0000-0000-0000-000000000851');
SELECT t.ok('new confirmed request reserves stock',
  public.respond_order((SELECT val::uuid FROM ds WHERE k='o3'), false,
    jsonb_build_array(jsonb_build_object('id', (SELECT val FROM ds WHERE k='i3'), 'confirmed_qty', 6))) = 'accepted');
SELECT t.ok('import conflicting with a reservation is rejected',
  t.fails($q$SELECT public.import_distributor_stock('85000000-0000-0000-0000-00000000000d', 'too-low.csv', repeat('b',64), '[{"name":"TEST Paracetamol 500","qty":5}]')$q$, 'import_conflicts_with_reservations'));
RESET ROLE;
SELECT t.ok('failed import is atomic and preserves the current inventory and published upload',
  (SELECT on_hand = 8 AND is_active FROM public.distributor_inventory WHERE id=(SELECT val::uuid FROM ds WHERE k='inventory'))
  AND (SELECT count(*) = 1 FROM public.stock_uploads WHERE file_name IN ('stock.csv','too-low.csv')));

-- Receipt consumes only what arrived and releases the confirmed remainder.
INSERT INTO storage.buckets(id, name) SELECT 'bill-files', 'bill-files' WHERE NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id='bill-files');
INSERT INTO storage.objects(bucket_id, name)
VALUES ('bill-files', '85000000-0000-0000-0000-00000000000d/' || (SELECT val FROM ds WHERE k='o3') || '/bill.pdf');
SELECT t.as_user('00000000-0000-0000-0000-000000000851');
SELECT public.set_order_item_rates((SELECT val::uuid FROM ds WHERE k='o3'),
  jsonb_build_array(jsonb_build_object('id', (SELECT val FROM ds WHERE k='i3'), 'rate', 10, 'gst_percent', 0, 'batch', 'SAFE-B1', 'expiry_date', '2028-03-31')));
SELECT t.as_user('00000000-0000-0000-0000-000000000864');
SELECT t.ok('chemist retains pre-bill order-item columns and totals through the existing party access',
  (SELECT confirmed_rate = 10 AND gst_percent = 0 AND batch = 'SAFE-B1' AND expiry_date = '2028-03-31'
   FROM public.order_items WHERE id=(SELECT val::uuid FROM ds WHERE k='i3'))
  AND (SELECT confirmed_rate = 10 AND gst_percent = 0 AND batch = 'SAFE-B1' AND expiry_date = '2028-03-31'
       FROM public.list_order_items_for_party('85000000-0000-0000-0000-00000000000c', ARRAY[(SELECT val::uuid FROM ds WHERE k='o3')])
       WHERE id=(SELECT val::uuid FROM ds WHERE k='i3'))
  AND (SELECT subtotal = 60 AND grand_total = 60 FROM public.order_bill_totals((SELECT val::uuid FROM ds WHERE k='o3'))));
SELECT t.as_user('00000000-0000-0000-0000-000000000862');
SELECT t.ok('another chemist remains unable to read this order line directly or through the party RPC',
  (SELECT count(*) = 0 FROM public.order_items WHERE id=(SELECT val::uuid FROM ds WHERE k='i3'))
  AND (SELECT count(*) = 0 FROM public.list_order_items_for_party('85000000-0000-0000-0000-00000000000e', ARRAY[(SELECT val::uuid FROM ds WHERE k='o3')])));
SELECT t.as_user('00000000-0000-0000-0000-000000000864');
SELECT t.as_user('00000000-0000-0000-0000-000000000851');
SELECT public.record_bill_from_order((SELECT val::uuid FROM ds WHERE k='o3'), 'STOCK-SAFETY-1',
  '85000000-0000-0000-0000-00000000000d/' || (SELECT val FROM ds WHERE k='o3') || '/bill.pdf');
SELECT t.as_user('00000000-0000-0000-0000-000000000864');
SELECT t.ok('after a bill exists, chemist can still read billed rate/GST/batch/expiry and total',
  (SELECT confirmed_rate = 10 AND gst_percent = 0 AND batch = 'SAFE-B1' AND expiry_date = '2028-03-31'
   FROM public.list_order_items_for_party('85000000-0000-0000-0000-00000000000c', ARRAY[(SELECT val::uuid FROM ds WHERE k='o3')])
   WHERE id=(SELECT val::uuid FROM ds WHERE k='i3'))
  AND (SELECT subtotal = 60 AND grand_total = 60 FROM public.order_bill_totals((SELECT val::uuid FROM ds WHERE k='o3'))));
SELECT t.ok('chemist receives five units from the confirmed six',
  public.receive_order((SELECT val::uuid FROM ds WHERE k='o3'),
    jsonb_build_array(jsonb_build_object('item_id', (SELECT val FROM ds WHERE k='i3'), 'qty', 5)), null) = 1);
RESET ROLE;
SELECT t.ok('receipt consumes five units and releases the one-unit remainder',
  (SELECT on_hand = 3 FROM public.distributor_inventory WHERE id=(SELECT val::uuid FROM ds WHERE k='inventory'))
  AND (SELECT status='consumed' AND consumed_qty=5 AND released_qty=1
       FROM public.distributor_stock_reservations WHERE order_item_id=(SELECT val::uuid FROM ds WHERE k='i3')));
SELECT t.as_user('00000000-0000-0000-0000-000000000862');
SELECT t.ok('exact availability reflects received stock and prior reservations',
  (SELECT available_qty = 3 FROM public.list_distributor_stock_for_chemist('85000000-0000-0000-0000-00000000000e',
    '85000000-0000-0000-0000-00000000000d', 'Paracetamol')));
SELECT t.as_user(null);
SELECT t.ok('anonymous cannot read stock rows or call the signed-in catalogue RPC',
  t.fails($q$SELECT * FROM public.distributor_stock$q$, 'permission denied')
  AND t.fails($q$SELECT * FROM public.list_distributor_stock_for_chemist(gen_random_uuid(), gen_random_uuid(), 'TEST')$q$, 'permission denied'));
RESET ROLE;
SELECT t.ok('stock sharing, import, order, reservation, cancellation and receipt actions are audited',
  (SELECT count(*) >= 9 FROM public.audit_logs WHERE business_id IN
    ('85000000-0000-0000-0000-00000000000c','85000000-0000-0000-0000-00000000000d','85000000-0000-0000-0000-00000000000e')));
