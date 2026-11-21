-- Transport trip requests (20261121060000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000d81', 'trip-passenger@example.test'),
  ('00000000-0000-0000-0000-000000000d82', 'trip-driver@example.test');
select t.ok('visitors cannot read trips', not has_table_privilege('anon', 'public.transport_trip_requests', 'SELECT'));
select t.as_user('00000000-0000-0000-0000-000000000d81');
insert into public.transport_trip_requests(to_place, lat, lng, phone) values ('Manakondur', 18.4386, 79.1288, '9000000081');
select t.ok('passenger posts a trip', (select count(*) from public.transport_trip_requests) = 1);
insert into public.transport_trip_requests(to_place, lat, lng) values ('Huzurabad', 18.4386, 79.1288);
select t.ok('third open trip refused', t.fails($$insert into public.transport_trip_requests(to_place, lat, lng) values ('X Village', 18.43, 79.12)$$, 'too_many_open'));
select t.ok('cannot post for someone else', t.fails($$insert into public.transport_trip_requests(user_id, to_place, lat, lng) values ('00000000-0000-0000-0000-000000000d82', 'Fake', 18.4, 79.1)$$, 'row-level security'));
select t.ok('location outside India refused', t.fails($$insert into public.transport_trip_requests(to_place, lat, lng) values ('Far', 51.5, -0.1)$$, ''));
select t.as_user('00000000-0000-0000-0000-000000000d82');
select t.ok('driver sees open trips', (select count(*) from public.transport_trip_requests where to_place = 'Manakondur') = 1);
update public.transport_trip_requests set status = 'taken' where to_place = 'Manakondur';
select t.ok('driver cannot change a passenger trip', (select status from public.transport_trip_requests where to_place = 'Manakondur') = 'open');
reset role;
update public.transport_trip_requests set created_at = now() - interval '1 hour', expires_at = now() - interval '1 minute' where to_place = 'Manakondur';
select t.as_user('00000000-0000-0000-0000-000000000d82');
select t.ok('expired trips disappear', (select count(*) from public.transport_trip_requests where to_place = 'Manakondur') = 0);
select t.as_user('00000000-0000-0000-0000-000000000d81');
update public.transport_trip_requests set status = 'cancelled' where to_place = 'Huzurabad';
select t.ok('passenger cancels own trip', (select status from public.transport_trip_requests where to_place = 'Huzurabad') = 'cancelled');
reset role;
