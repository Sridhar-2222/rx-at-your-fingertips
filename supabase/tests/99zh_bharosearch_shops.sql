-- BharoSearch shops: admin creates, owner edits own only, public reads active, medicine refused per product.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000000ab01','bs-admin@test'),
  ('00000000-0000-0000-0000-00000000ab02','bs-owner@test'),
  ('00000000-0000-0000-0000-00000000ab03','bs-cust@test'),
  ('00000000-0000-0000-0000-00000000ab04','bs-other@test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-00000000ab01') on conflict do nothing;

select t.as_user('00000000-0000-0000-0000-00000000ab01');
insert into public.bs_shops(id, word, name, kind, owner_id) values
  ('00000000-0000-0000-0000-0000000bb001','LAKSHMI','Sri Lakshmi Matching Centre','matching','00000000-0000-0000-0000-00000000ab02'),
  ('00000000-0000-0000-0000-0000000bb002','OFFSHOP','Off shop','other',null);
update public.bs_shops set active = false where word = 'OFFSHOP';
select t.ok('bs admin creates shops', t.rows('select 1 from public.bs_shops where word in (''LAKSHMI'',''OFFSHOP'')') = 2);

select t.as_user('00000000-0000-0000-0000-00000000ab02');
insert into public.bs_products(shop_id, section, name, price_paise, colour) values
  ('00000000-0000-0000-0000-0000000bb001','Blouse pieces','Silk blouse piece', 35000, 'Red');
select t.ok('bs owner adds product', t.rows('select 1 from public.bs_products where name = ''Silk blouse piece''') = 1);
select t.ok('bs medicine refused', t.fails($$insert into public.bs_products(shop_id, section, name) values ('00000000-0000-0000-0000-0000000bb001','Health','Dolo 650 tablet')$$, 'medicine_not_allowed'));
select t.ok('bs telugu medicine refused', t.fails($$insert into public.bs_products(shop_id, section, name) values ('00000000-0000-0000-0000-0000000bb001','Health','జ్వరం మాత్ర')$$, 'medicine_not_allowed'));
select t.ok('bs owner cannot change active', t.fails($$update public.bs_shops set active = false where word = 'LAKSHMI'$$, 'admin_only'));
update public.bs_shops set area = 'Karimnagar' where word = 'LAKSHMI';
select t.ok('bs owner edits own shop', t.rows('select 1 from public.bs_shops where word = ''LAKSHMI'' and area = ''Karimnagar''') = 1);
select t.ok('bs owner cannot create shop', t.fails($$insert into public.bs_shops(word, name) values ('MINE','Mine')$$));

select t.as_user('00000000-0000-0000-0000-00000000ab04');
select t.ok('bs other cannot add product', t.fails($$insert into public.bs_products(shop_id, section, name) values ('00000000-0000-0000-0000-0000000bb001','X','Cotton fall')$$));
update public.bs_products set price_paise = 1 where name = 'Silk blouse piece';
select t.ok('bs other cannot edit product', t.rows('select 1 from public.bs_products where price_paise = 1') = 0);

select t.as_user(null);
select t.ok('bs visitor reads active shop', t.rows('select 1 from public.bs_shops where word = ''LAKSHMI''') = 1);
select t.ok('bs visitor hides off shop', t.rows('select 1 from public.bs_shops where word = ''OFFSHOP''') = 0);
select t.ok('bs visitor reads products', t.rows('select 1 from public.bs_products') = 1);
select t.ok('bs visitor cannot request', t.fails($$insert into public.bs_requests(shop_id, customer_id) values ('00000000-0000-0000-0000-0000000bb001','00000000-0000-0000-0000-00000000ab03')$$));

select t.as_user('00000000-0000-0000-0000-00000000ab03');
insert into public.bs_requests(shop_id, product_id, customer_name, phone)
  select '00000000-0000-0000-0000-0000000bb001', id, 'Cust', '9000000000' from public.bs_products where name = 'Silk blouse piece';
select t.ok('bs customer sends request', t.rows('select 1 from public.bs_requests') = 1);
select t.ok('bs customer cannot request off shop', t.fails($$insert into public.bs_requests(shop_id) values ('00000000-0000-0000-0000-0000000bb002')$$));

select t.as_user('00000000-0000-0000-0000-00000000ab04');
select t.ok('bs other cannot see request', t.rows('select 1 from public.bs_requests') = 0);
select t.as_user('00000000-0000-0000-0000-00000000ab02');
select t.ok('bs owner sees request', t.rows('select 1 from public.bs_requests') = 1);
update public.bs_requests set status = 'called';
select t.ok('bs owner updates request', t.rows('select 1 from public.bs_requests where status = ''called''') = 1);
select t.as_user(null);
select t.as_user('00000000-0000-0000-0000-00000000ab02');
select t.ok('bs owner cannot set owner', t.fails($$select public.bs_set_owner('00000000-0000-0000-0000-0000000bb001','bs-other@test')$$, 'admin_only'));
select t.as_user('00000000-0000-0000-0000-00000000ab01');
select t.ok('bs admin sets owner by email', public.bs_set_owner('00000000-0000-0000-0000-0000000bb002','bs-other@test') = 'ok');
select t.ok('bs unknown email', public.bs_set_owner('00000000-0000-0000-0000-0000000bb002','nobody@test') = 'not_found');
select t.as_user(null);
select t.as_user('00000000-0000-0000-0000-00000000ab02');
insert into public.bs_customers(shop_id, name, age, place, phone) values ('00000000-0000-0000-0000-0000000bb001','Sridhar',55,'Karimnagar','9876543210');
select t.ok('bs owner adds customer', t.rows('select 1 from public.bs_customers') = 1);
select t.as_user('00000000-0000-0000-0000-00000000ab04');
select t.ok('bs other cannot see customers', t.rows('select 1 from public.bs_customers') = 0);
select t.as_user(null);
select t.ok('bs visitor cannot see customers', t.fails('select 1 from public.bs_customers'));
