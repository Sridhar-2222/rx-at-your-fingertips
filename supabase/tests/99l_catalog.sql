-- Business vault Catalog (20261128170630). Synthetic data only.
-- O = owner of business A, S = staff of A, C = customer joined to A, D = customer who left A, Z = stranger, X = owner of B.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000ca001', 'ct-owner@example.test'),
  ('00000000-0000-0000-0000-0000000ca002', 'ct-staff@example.test'),
  ('00000000-0000-0000-0000-0000000ca003', 'ct-customer@example.test'),
  ('00000000-0000-0000-0000-0000000ca004', 'ct-left@example.test'),
  ('00000000-0000-0000-0000-0000000ca005', 'ct-stranger@example.test'),
  ('00000000-0000-0000-0000-0000000ca006', 'ct-other-owner@example.test');
create temp table ct(k text primary key, v text);
grant all on ct to authenticated, anon;

select t.as_user('00000000-0000-0000-0000-0000000ca001');
insert into ct values ('a', customer_vault.create_business('ZZ Lakshmi Tiffins', null)::text);
insert into ct values ('code', customer_vault.business_join_code((select v::uuid from ct where k = 'a')));
select t.as_user('00000000-0000-0000-0000-0000000ca006');
insert into ct values ('b', customer_vault.create_business('ZZ Other Stall', null)::text);
reset role;
insert into customer_vault.business_members(business_id, user_id, role) values ((select v::uuid from ct where k = 'a'), '00000000-0000-0000-0000-0000000ca002', 'staff');
insert into ct values ('photo', (select v from ct where k = 'a') || '/11111111-1111-1111-1111-111111111111.jpg');
insert into ct values ('video', (select v from ct where k = 'a') || '/22222222-2222-2222-2222-222222222222.mp4');
insert into ct values ('bphoto', (select v from ct where k = 'b') || '/33333333-3333-3333-3333-333333333333.jpg');
select t.as_user('00000000-0000-0000-0000-0000000ca003');
select customer_vault.link_business((select v from ct where k = 'code'), true);
select t.as_user('00000000-0000-0000-0000-0000000ca004');
select customer_vault.link_business((select v from ct where k = 'code'), true);
select customer_vault.unlink_business((select v::uuid from ct where k = 'a'));

-- Files: members upload into their own business folder only; the new bucket takes videos.
reset role;
select t.ok('ct: the catalog bucket takes photos and videos, 20 MB, private', (select not public and file_size_limit = 20971520 and 'video/mp4' = any(allowed_mime_types) and 'image/jpeg' = any(allowed_mime_types) from storage.buckets where id = 'catalog-media'));
select t.as_user('00000000-0000-0000-0000-0000000ca002');
select t.ok('ct: staff uploads a photo and a video into A''s folder', not t.fails($$insert into storage.objects(bucket_id, name, owner) values ('catalog-media', (select v from ct where k = 'photo'), auth.uid()), ('catalog-media', (select v from ct where k = 'video'), auth.uid())$$));
select t.ok('ct: staff cannot upload into B''s folder', t.fails($$insert into storage.objects(bucket_id, name) values ('catalog-media', (select v from ct where k = 'bphoto'))$$));
select t.ok('ct: a program or page cannot be uploaded', t.fails($$insert into storage.objects(bucket_id, name) values ('catalog-media', (select v from ct where k = 'a') || '/44444444-4444-4444-4444-444444444444.html')$$));
select t.ok('ct: a name outside the business folder is refused', t.fails($$insert into storage.objects(bucket_id, name) values ('catalog-media', 'x/' || (select v from ct where k = 'photo'))$$));
select t.as_user('00000000-0000-0000-0000-0000000ca003');
select t.ok('ct: a customer cannot upload into the catalog', t.fails($$insert into storage.objects(bucket_id, name) values ('catalog-media', (select v from ct where k = 'a') || '/55555555-5555-5555-5555-555555555555.jpg')$$));

-- Items: members add and change; customers and others cannot.
select t.as_user('00000000-0000-0000-0000-0000000ca002');
insert into ct values ('i1', customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), null, ' Idli plate ', 4000, 'plate', '4 idlis with chutney',
  (select v from ct where k = 'photo'), (select v from ct where k = 'video'), null, true)::text);
select t.ok('ct: staff adds an item (name trimmed, photo and video kept)', (select name = 'Idli plate' and price_paise = 4000 and unit = 'plate' and photo_path is not null and video_path is not null from customer_vault.catalog_items where id = (select v::uuid from ct where k = 'i1')));
insert into ct values ('i2', customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), null, 'Dosa', null, null, null, null, null, 'https://www.youtube.com/watch?v=abc', true)::text);
select t.ok('ct: an item with no price and a YouTube link', (select price_paise is null and video_url = 'https://www.youtube.com/watch?v=abc' from customer_vault.catalog_items where id = (select v::uuid from ct where k = 'i2')));
select t.ok('ct: a photo from another business''s folder is refused', t.fails($$select customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), null, 'X', 1, null, null, (select v from ct where k = 'bphoto'), null, null, true)$$));
select t.ok('ct: a negative price is refused', t.fails($$select customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), null, 'X', -1, null, null, null, null, null, true)$$, 'bad_price'));
select t.ok('ct: an empty name is refused', t.fails($$select customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), null, '  ', 1, null, null, null, null, null, true)$$, 'bad_name'));
select t.ok('ct: a non-https video link is refused', t.fails($$select customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), null, 'X', 1, null, null, null, null, 'javascript:alert(1)', true)$$, 'bad_link'));
select t.ok('ct: staff marks Dosa out of stock', not t.fails($$select customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), (select v::uuid from ct where k = 'i2'), 'Dosa', 5000, null, null, null, null, 'https://www.youtube.com/watch?v=abc', false)$$));
select t.ok('ct: the change is kept', (select not in_stock and price_paise = 5000 from customer_vault.catalog_items where id = (select v::uuid from ct where k = 'i2')));
select t.ok('ct: staff cannot delete (owner or admin only)', t.fails($$select customer_vault.delete_catalog_item((select v::uuid from ct where k = 'i2'))$$, 'not_allowed'));
select t.as_user('00000000-0000-0000-0000-0000000ca003');
select t.ok('ct: a customer cannot add items', t.fails($$select customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), null, 'X', 1, null, null, null, null, null, true)$$, 'not_allowed'));
select t.ok('ct: a customer cannot write the table directly', t.fails($$insert into customer_vault.catalog_items(business_id, name, created_by) values ((select v::uuid from ct where k = 'a'), 'X', auth.uid())$$));
select t.as_user('00000000-0000-0000-0000-0000000ca006');
select t.ok('ct: another business cannot change A''s item', t.fails($$select customer_vault.save_catalog_item((select v::uuid from ct where k = 'a'), (select v::uuid from ct where k = 'i1'), 'Hacked', 1, null, null, null, null, null, true)$$, 'not_allowed'));
select t.ok('ct: another business cannot change A''s item through its own business', t.fails($$select customer_vault.save_catalog_item((select v::uuid from ct where k = 'b'), (select v::uuid from ct where k = 'i1'), 'Hacked', 1, null, null, null, null, null, true)$$, 'not_found'));

-- Who sees what.
select t.as_user('00000000-0000-0000-0000-0000000ca003');
select t.ok('ct: a joined customer sees the catalog', (select count(*) = 2 from customer_vault.catalog_items));
select t.ok('ct: a joined customer can read the photo and video (signed links)', t.rows($$select * from storage.objects where bucket_id = 'catalog-media'$$) = 2);
delete from storage.objects where bucket_id = 'catalog-media';
select t.ok('ct: a joined customer cannot delete the files', t.rows($$select * from storage.objects where bucket_id = 'catalog-media'$$) = 2);
select t.as_user('00000000-0000-0000-0000-0000000ca004');
select t.ok('ct: a customer who left sees nothing', (select count(*) = 0 from customer_vault.catalog_items) and t.rows($$select * from storage.objects where bucket_id = 'catalog-media'$$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000ca005');
select t.ok('ct: a stranger sees nothing', (select count(*) = 0 from customer_vault.catalog_items) and t.rows($$select * from storage.objects where bucket_id = 'catalog-media'$$) = 0);
select t.as_user('00000000-0000-0000-0000-0000000ca006');
select t.ok('ct: another business sees nothing of A', (select count(*) = 0 from customer_vault.catalog_items) and t.rows($$select * from storage.objects where bucket_id = 'catalog-media'$$) = 0);
select t.as_user(null);
select t.ok('ct: visitors are refused', t.fails($$select count(*) from customer_vault.catalog_items$$));

-- Owner deletes; the file names come back for removal; members can remove the files.
select t.as_user('00000000-0000-0000-0000-0000000ca001');
select t.ok('ct: owner deletes and gets both file names back', (select array_length(customer_vault.delete_catalog_item((select v::uuid from ct where k = 'i1')), 1) = 2));
delete from storage.objects where bucket_id = 'catalog-media';
select t.ok('ct: owner removes the files', t.rows($$select * from storage.objects where bucket_id = 'catalog-media'$$) = 0);
select t.ok('ct: one item left', (select count(*) = 1 from customer_vault.catalog_items));
reset role;
