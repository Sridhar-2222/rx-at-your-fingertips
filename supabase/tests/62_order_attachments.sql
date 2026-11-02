-- Original order photo/PDF: only the two parties of an order can see it. Synthetic data only.
-- CO = chemist owner, DO = linked distributor owner, XO = unrelated chemist owner, XD = unrelated distributor owner.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000062c1', 'oa-chem@example.test'),
  ('00000000-0000-0000-0000-0000000062d1', 'oa-dist@example.test'),
  ('00000000-0000-0000-0000-0000000062e1', 'oa-other-chem@example.test'),
  ('00000000-0000-0000-0000-0000000062f1', 'oa-other-dist@example.test');
insert into public.businesses(id, kind, legal_name) values
  ('62000000-0000-0000-0000-00000000000c', 'chemist', 'ZZ OA Chemist'),
  ('62000000-0000-0000-0000-00000000000d', 'distributor', 'ZZ OA Distributor'),
  ('62000000-0000-0000-0000-00000000000e', 'chemist', 'ZZ OA Other Chemist'),
  ('62000000-0000-0000-0000-00000000000f', 'distributor', 'ZZ OA Other Distributor');
insert into public.business_members(business_id, user_id, role) values
  ('62000000-0000-0000-0000-00000000000c', '00000000-0000-0000-0000-0000000062c1', 'owner'),
  ('62000000-0000-0000-0000-00000000000d', '00000000-0000-0000-0000-0000000062d1', 'owner'),
  ('62000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-0000000062e1', 'owner'),
  ('62000000-0000-0000-0000-00000000000f', '00000000-0000-0000-0000-0000000062f1', 'owner');
insert into public.distributor_chemist_links(distributor_id, chemist_id, status) values
  ('62000000-0000-0000-0000-00000000000d', '62000000-0000-0000-0000-00000000000c', 'active');

create temp table oa(k text primary key, val text);
-- Rows changed by an update/delete (RLS hides rows silently instead of raising).
create function pg_temp.changed(q text) returns bigint language plpgsql as $$
declare n bigint; begin execute q; get diagnostics n = row_count; return n; end $$;
grant all on oa to anon, authenticated;

select t.as_user('00000000-0000-0000-0000-0000000062c1');
insert into oa select 'order', public.submit_order('62000000-0000-0000-0000-00000000000c', '62000000-0000-0000-0000-00000000000d',
  '62000000-0000-0000-0000-0000000000a1', null, '[{"product_name":"TEST Dolo 650","qty":10}]'::jsonb)::text;
insert into oa values ('id', '62000000-0000-0000-0000-0000000000f1'),
  ('path', '62000000-0000-0000-0000-00000000000c/' || (select val from oa where k='order') || '/62000000-0000-0000-0000-0000000000f1.jpg');

select t.ok('chemist member can upload the order photo into its own order folder',
  not t.fails(format($q$insert into storage.objects(bucket_id, name, metadata) values ('order-files', %L, '{"size":2048}')$q$, (select val from oa where k='path'))));
select t.ok('chemist cannot upload into another shop''s folder',
  t.fails(format($q$insert into storage.objects(bucket_id, name) values ('order-files', %L)$q$,
    '62000000-0000-0000-0000-00000000000e/' || (select val from oa where k='order') || '/x.jpg')));
select t.ok('attach refuses a path that does not match the attachment id',
  t.fails(format($q$select public.attach_order_file(%L, %L, %L, 'order.jpg', 'image/jpeg')$q$,
    '62000000-0000-0000-0000-0000000000f2', (select val from oa where k='order'), (select val from oa where k='path')), 'bad_file'));
select t.ok('attach refuses an unsupported file type',
  t.fails(format($q$select public.attach_order_file(%L, %L, %L, 'order.exe', 'application/x-msdownload')$q$,
    (select val from oa where k='id'), (select val from oa where k='order'), (select val from oa where k='path')), 'bad_file'));
select t.ok('chemist attaches the original order photo',
  (select public.attach_order_file((select val::uuid from oa where k='id'), (select val::uuid from oa where k='order'),
    (select val from oa where k='path'), 'order.jpg', 'image/jpeg'))::text = (select val from oa where k='id'));
select t.ok('retrying the same attachment does not duplicate it',
  (select public.attach_order_file((select val::uuid from oa where k='id'), (select val::uuid from oa where k='order'),
    (select val from oa where k='path'), 'order.jpg', 'image/jpeg'))::text = (select val from oa where k='id')
  and t.rows($q$select 1 from public.order_attachments$q$) = 1);
select t.ok('attachment does not change the order status',
  (select status from public.orders where id = (select val::uuid from oa where k='order')) = 'submitted');
select t.ok('direct inserts into order_attachments are denied',
  t.fails(format($q$insert into public.order_attachments(id, order_id, chemist_id, uploaded_by, file_path, file_name, mime_type, size_bytes)
    values (gen_random_uuid(), %L, '62000000-0000-0000-0000-00000000000c', auth.uid(), 'x', 'x', 'image/jpeg', 1)$q$, (select val from oa where k='order'))));
select t.ok('chemist cannot replace or delete the original file',
  pg_temp.changed(format($q$update storage.objects set metadata = '{}' where bucket_id = 'order-files' and name = %L$q$, (select val from oa where k='path'))) = 0
  and pg_temp.changed(format($q$delete from storage.objects where bucket_id = 'order-files' and name = %L$q$, (select val from oa where k='path'))) = 0);
select t.ok('audit log has no file name',
  not exists (select 1 from public.audit_logs where action = 'attach_file' and details::text like '%order.jpg%'));

select t.as_user('00000000-0000-0000-0000-0000000062d1');
select t.ok('linked distributor of this order sees the attachment and the file',
  t.rows($q$select 1 from public.order_attachments$q$) = 1
  and t.rows($q$select 1 from storage.objects where bucket_id = 'order-files'$q$) = 1);
select t.ok('distributor cannot attach files to the chemist''s order',
  t.fails(format($q$select public.attach_order_file(gen_random_uuid(), %L, 'x', 'x', 'image/jpeg')$q$, (select val from oa where k='order')), 'not_allowed'));

select t.as_user('00000000-0000-0000-0000-0000000062e1');
select t.ok('unrelated chemist sees neither the attachment nor the file',
  t.rows($q$select 1 from public.order_attachments$q$) = 0
  and t.rows($q$select 1 from storage.objects where bucket_id = 'order-files'$q$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000062f1');
select t.ok('unrelated distributor sees neither the attachment nor the file',
  t.rows($q$select 1 from public.order_attachments$q$) = 0
  and t.rows($q$select 1 from storage.objects where bucket_id = 'order-files'$q$) = 0);
select t.as_user(null);
select t.ok('anonymous users cannot read attachments or call the RPC',
  t.fails($q$select 1 from public.order_attachments$q$)
  and t.fails($q$select public.attach_order_file(gen_random_uuid(), gen_random_uuid(), 'x', 'x', 'image/jpeg')$q$));
reset role;
