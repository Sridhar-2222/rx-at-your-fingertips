-- Fingertip Seva open catalog (20261123133619). Synthetic data only.
select t.as_user(null);
select t.ok('supply and anything kinds', public.seva_catalog()::text ~ '"supply"' and public.seva_catalog()::text ~ '"anything"');
select t.ok('hospital job exists', public.seva_catalog()::text ~ 'Hospital staff');
select public.seva_join(repeat('1', 64), 'Zqopen One');
select t.ok('add needs phone', t.fails($$select public.seva_add_item(repeat('1', 64), 'services', 'Wedding decoration', 'a')$$, 'need_phone'));
select public.seva_profile(repeat('1', 64), '9876533333', 'Town', null, null);
select t.ok('own item added', public.seva_add_item(repeat('1', 64), 'services', '  Wedding   decoration ', 'a') ~ '^u[0-9a-f]{12}$');
select t.ok('own item listed for me', exists (select 1 from public.seva_my_listings(repeat('1', 64)) where kind = 'services' and side = 'a' and item like 'u%'));
select t.ok('own item in catalog while listed', public.seva_catalog()::text ~ 'Wedding decoration');
select t.ok('same label reuses item', public.seva_add_item(repeat('1', 64), 'services', 'WEDDING DECORATION', 'b')
  = (select item from public.seva_my_listings(repeat('1', 64)) where side = 'a' and item like 'u%'));
select t.ok('same label as built-in reuses it', public.seva_add_item(repeat('1', 64), 'jobs', 'driver', 'a') = 'driver');
select t.ok('medicine refused (en)', t.fails($$select public.seva_add_item(repeat('1', 64), 'supply', 'Medicine delivery', 'a')$$, 'not_allowed'));
select t.ok('medicine refused (te)', t.fails($$select public.seva_add_item(repeat('1', 64), 'supply', 'మందులు సరఫరా', 'a')$$, 'not_allowed'));
select t.ok('too short refused', t.fails($$select public.seva_add_item(repeat('1', 64), 'supply', 'x', 'a')$$, 'bad_label'));
select t.ok('unknown kind refused', t.fails($$select public.seva_add_item(repeat('1', 64), 'nope', 'Something', 'a')$$, 'bad_item'));
select public.seva_add_item(repeat('1', 64), 'anything', 'Item ' || g, 'a') from generate_series(2, 10) g;
select t.ok('max 10 own items', t.fails($$select public.seva_add_item(repeat('1', 64), 'anything', 'Item 11', 'a')$$, 'too_many'));
select public.seva_listing_set(repeat('1', 64), 'services', i.item, i.side, false) from public.seva_my_listings(repeat('1', 64)) i where i.kind = 'services';
select t.ok('own item hidden when nobody listed', public.seva_catalog()::text !~ 'Wedding decoration');
select t.ok('bad-words helper not callable', t.fails($$select public.seva_bad_words('x')$$, ''));
reset role;
