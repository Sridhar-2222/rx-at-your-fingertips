-- BharoSearch shops on WhatsApp (20261125180841, file was 20261125140000). Synthetic data only. Bot calls run as the owner role (= service role
-- path); visitors and signed-in people must not reach the bs_wa_* functions.
reset role;
select t.ok('anon cannot create shop via bot', not has_function_privilege('anon', 'public.bs_wa_create_shop(text,text,text,text,text)', 'execute'));
select t.ok('signed-in cannot add product via bot', not has_function_privilege('authenticated', 'public.bs_wa_add_product(text,text,text,bigint,text,timestamptz)', 'execute'));
select t.ok('anon cannot send bot request', not has_function_privilege('anon', 'public.bs_wa_request(text,uuid)', 'execute'));
select t.ok('signed-in cannot read owner requests', not has_function_privilege('authenticated', 'public.bs_wa_my_requests(text)', 'execute'));
select t.ok('service role can create shop', has_function_privilege('service_role', 'public.bs_wa_create_shop(text,text,text,text,text)', 'execute'));
select t.ok('service role can list products', has_function_privilege('service_role', 'public.bs_wa_products(uuid,text,integer)', 'execute'));
select t.ok('anon cannot run bs trigger functions', not has_function_privilege('anon', 'public.bs_limits()', 'execute')
  and not has_function_privilege('anon', 'public.bs_no_medicine()', 'execute'));

-- Self-join
select t.ok('bad number refused', t.fails($$select public.bs_wa_create_shop('12ab', 'Zq Silks', 'Town', 'sarees', 'ZQSILK')$$, 'bad_number'));
select t.ok('bot word refused', t.fails($$select public.bs_wa_create_shop('919800000001', 'Zq Silks', 'Town', 'sarees', 'seva')$$, 'word_reserved'));
select t.ok('digits-only word refused', t.fails($$select public.bs_wa_create_shop('919800000001', 'Zq Silks', 'Town', 'sarees', '12345')$$, 'bad_word'));
select t.ok('bad kind refused', t.fails($$select public.bs_wa_create_shop('919800000001', 'Zq Silks', 'Town', 'medical', 'ZQSILK')$$, 'bad_kind'));
select t.ok('shop made', public.bs_wa_create_shop('919800000001', 'Zq Silks', 'Kothirampur', 'sarees', 'zqsilk') = 'ZQSILK');
select t.ok('shop row via whatsapp', exists(select 1 from public.bs_shops where word = 'ZQSILK' and owner_wa = '919800000001'
  and owner_phone = '+919800000001' and via = 'whatsapp' and owner_id is null and active));
select t.ok('one shop per number', t.fails($$select public.bs_wa_create_shop('919800000001', 'Zq Two', null, 'other', 'ZQTWO')$$, 'already_owner'));
select t.ok('word taken', t.fails($$select public.bs_wa_create_shop('919800000002', 'Zq Other', null, 'other', 'ZQSILK')$$, 'word_taken'));
select t.ok('me finds shop', (select word from public.bs_wa_me('919800000001')) = 'ZQSILK');
select t.ok('me empty for others', not exists(select 1 from public.bs_wa_me('919800000002')));

-- Products
select t.ok('product needs own shop', t.fails($$select public.bs_wa_add_product('919800000002', 'Silk', 'Pochampally silk', 480000, 'm1', now() + interval '29 days')$$, 'no_shop'));
select t.ok('expiry must be within 31 days', t.fails($$select public.bs_wa_add_product('919800000001', 'Silk', 'Pochampally silk', 480000, 'm1', now() + interval '60 days')$$, 'bad_expiry'));
select t.ok('medicine product refused', t.fails($$select public.bs_wa_add_product('919800000001', 'Silk', 'Dolo 650 tablet', 3000, 'm1', now() + interval '29 days')$$, 'medicine_not_allowed'));
select t.ok('bad media id refused', t.fails($$select public.bs_wa_add_product('919800000001', 'Silk', 'Kanchi silk', 950000, 'bad id!', now() + interval '29 days')$$));
select public.bs_wa_add_product('919800000001', 'Silk', 'Pochampally silk', 480000, 'media111', now() + interval '29 days');
select public.bs_wa_add_product('919800000001', 'Silk', 'Old silk', 100000, 'media222', now() + interval '1 day');
update public.bs_products set wa_media_expires = now() - interval '1 hour' where name = 'Old silk';
select t.ok('owner sees both incl. expired', (select count(*) from public.bs_wa_my_products('919800000001')) = 2);
select t.ok('customer list hides expired', (select count(*) from public.bs_wa_products((select id from public.bs_shops where word = 'ZQSILK'), 'Silk', 0)) = 1);
select t.ok('sections count only visible', (select items from public.bs_wa_sections((select id from public.bs_shops where word = 'ZQSILK')) where section = 'Silk') = 1);
set role anon;
select t.ok('visitor table read hides expired', t.rows($$select 1 from public.bs_products where name = 'Old silk'$$) = 0);
select t.ok('visitor table read shows fresh', t.rows($$select 1 from public.bs_products where name = 'Pochampally silk'$$) = 1);
reset role;
select t.ok('expired product cannot be requested', t.fails(format('select * from public.bs_wa_request(%L, %L)', '919800000009',
  (select id from public.bs_products where name = 'Old silk')), 'not_found'));

-- Customer request
select t.ok('request returns owner number', (select owner_wa from public.bs_wa_request('919800000009',
  (select id from public.bs_products where name = 'Pochampally silk'))) = '919800000001');
select t.ok('request row from whatsapp', exists(select 1 from public.bs_requests where customer_wa = '919800000009'
  and customer_id is null and phone = '+919800000009' and status = 'new'));
select t.ok('owner sees request', (select product from public.bs_wa_my_requests('919800000001') limit 1) = 'Pochampally silk');
select t.ok('other number sees no requests', not exists(select 1 from public.bs_wa_my_requests('919800000002')));
select t.ok('request needs a customer', t.fails($$insert into public.bs_requests(shop_id, customer_id) values ((select id from public.bs_shops where word = 'ZQSILK'), null)$$, 'bs_requests_who_check'));
do $$ begin for i in 1..19 loop perform public.bs_wa_request('919800000009', (select id from public.bs_products where name = 'Pochampally silk')); end loop; end $$;
select t.ok('20 open requests per WhatsApp customer', t.fails(format('select * from public.bs_wa_request(%L, %L)', '919800000009',
  (select id from public.bs_products where name = 'Pochampally silk')), 'too_many_requests'));

-- Hide
select t.ok('other number cannot hide', not public.bs_wa_hide_product('919800000002', (select id from public.bs_products where name = 'Pochampally silk')));
select t.ok('owner hides own product', public.bs_wa_hide_product('919800000001', (select id from public.bs_products where name = 'Pochampally silk')));
select t.ok('hidden product not shown', not exists(select 1 from public.bs_wa_products((select id from public.bs_shops where word = 'ZQSILK'), 'Silk', 0)));

-- Shop off = nothing shown
select t.as_user('00000000-0000-0000-0000-00000000ab01');
update public.bs_shops set active = false where word = 'ZQSILK';
reset role;
select t.ok('inactive shop not found by word', not exists(select 1 from public.bs_wa_shop('zqsilk')));
select t.ok('inactive shop cannot add', t.fails($$select public.bs_wa_add_product('919800000001', 'Silk', 'Gadwal', 145000, 'm3', now() + interval '29 days')$$, 'no_shop'));
select t.ok('wa_pending accepts shop step', t.rows($$select 1 from pg_constraint where conname = 'wa_pending_action_check' and pg_get_constraintdef(oid) like '%shop%'$$) = 1);
