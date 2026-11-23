-- Fingertip Seva directory (20261123113814). Synthetic data only.
select t.as_user(null);
select t.ok('visitors cannot read the seva table', t.fails($$select * from public.seva_members$$, ''));
select t.ok('join gives a KNR code', public.seva_join(repeat('a', 64), 'Zqseva One') ~ '^KNR-[0-9]{4}$');
select t.ok('same phone keeps its code', public.seva_join(repeat('a', 64), 'Zqseva One B') = (select code from public.seva_me(repeat('a', 64))));
select t.ok('name change saved', (select name from public.seva_me(repeat('a', 64))) = 'Zqseva One B');
select t.ok('second phone gets a different code', public.seva_join(repeat('b', 64), 'Zqseva Two') <> (select code from public.seva_me(repeat('a', 64))));
select t.ok('bad name refused', t.fails($$select public.seva_join(repeat('c', 64), 'Z')$$, 'bad_name'));
select t.ok('bad phone key refused', t.fails($$select public.seva_join('nope', 'Zqseva')$$, 'bad_device'));
select t.ok('update before join refused', t.fails($$select public.seva_update(repeat('d', 64), '{tailor}', '9876543210', 'Area', true, null, null)$$, 'not_joined'));
select t.ok('available needs phone', t.fails($$select public.seva_update(repeat('a', 64), '{tailor}', null, 'Area', true, null, null)$$, ''));
select t.ok('unknown service refused', t.fails($$select public.seva_update(repeat('a', 64), '{medicine}', '9876543210', 'Area', true, null, null)$$, ''));
select public.seva_update(repeat('a', 64), '{tailor,auto,tailor}', '9876543210', 'Mukarampura', true, 18.43851, 79.12891);
select public.seva_update(repeat('b', 64), '{tailor}', '9876500000', 'Far', true, 18.60, 79.40);
select t.ok('offers de-duplicated', (select offers from public.seva_me(repeat('a', 64))) = '{auto,tailor}');
select t.ok('find returns both tailors, nearest first', (select array_agg(name order by km) from public.seva_find('tailor', 18.4386, 79.1290)) = '{"Zqseva One B","Zqseva Two"}');
select t.ok('find by other service', (select count(*) from public.seva_find('auto', null, null) where name like 'Zqseva%') = 1);
select public.seva_listing_set(repeat('a', 64), 'services', 'tailor', 'a', true);
select t.ok('lookup shows phone while listed', (select phone from public.seva_lookup((select code from public.seva_me(repeat('a', 64))))) = '9876543210');
select public.seva_update(repeat('b', 64), '{tailor}', '9876500000', 'Far', false, null, null);
select t.ok('unavailable not found', not exists (select 1 from public.seva_find('tailor', null, null) where name = 'Zqseva Two'));
select t.ok('lookup hides phone when unavailable', (select phone from public.seva_lookup((select code from public.seva_me(repeat('b', 64))))) is null);
select t.ok('lookup is case-insensitive', exists (select 1 from public.seva_lookup(lower((select code from public.seva_me(repeat('a', 64)))))));
select t.ok('outputs carry no phone key', not exists (
  select 1 from public.seva_find('tailor', null, null) f where to_jsonb(f) - array['code','name','area','phone','km'] <> '{}'::jsonb
));
reset role;
select t.ok('location rounded', exists (select 1 from public.seva_members where device_hash = public.ka_device(repeat('a', 64)) and lat = 18.4385));
