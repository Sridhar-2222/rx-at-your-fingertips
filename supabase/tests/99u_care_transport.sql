-- Patient transport listings (20261120110000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000c71', 'tr-editor@example.test'),
  ('00000000-0000-0000-0000-000000000c72', 'tr-user@example.test');
insert into public.directory_editors(user_id) values ('00000000-0000-0000-0000-000000000c71');
select t.as_user('00000000-0000-0000-0000-000000000c71');
select t.ok('editor adds a transport vehicle', public.save_care_listing(null, 'transport', 'ZZ Village Auto', 'Karimnagar', 'Manakondur', null, '9000000071', true, false, 'Auto, 3 seats', 'Night on call') is not null);
select t.ok('editor adds a heavy vehicle', public.save_care_listing(null, 'heavy_vehicle', 'ZZ Tractor', 'Karimnagar', 'Manakondur', null, '9000000072', false, false, 'Tractor trolley', null) is not null);
select t.ok('unknown kind still refused', t.fails($$select public.save_care_listing(null, 'taxi', 'ZZ X', 'Karimnagar', 'K', null, null, false, false, null, null)$$, 'bad_kind'));
select t.as_user('00000000-0000-0000-0000-000000000c72');
select t.ok('non-editor cannot add transport', t.fails($$select public.save_care_listing(null, 'transport', 'ZZ Y', 'Karimnagar', 'K', null, null, false, false, null, null)$$, 'not_allowed'));
select t.ok('signed-in users see active transport', (select count(*) from public.care_listings where kind = 'transport' and name = 'ZZ Village Auto') = 1);
reset role;
