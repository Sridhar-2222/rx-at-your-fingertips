-- Live trip location (20261121100000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000d91', 'live-passenger@example.test'),
  ('00000000-0000-0000-0000-000000000d92', 'live-other@example.test');
select t.ok('visitors cannot move pins', not has_function_privilege('anon', 'public.ttr_move(uuid, numeric, numeric)', 'EXECUTE'));
select t.as_user('00000000-0000-0000-0000-000000000d91');
insert into public.transport_trip_requests(to_place, lat, lng) values ('Thimmapur', 18.4000, 79.1000);
reset role;
update public.transport_trip_requests set located_at = now() - interval '1 minute' where to_place = 'Thimmapur';
select t.as_user('00000000-0000-0000-0000-000000000d92');
select t.ok('someone else cannot move my pin', not public.ttr_move((select id from public.transport_trip_requests where to_place = 'Thimmapur'), 18.5, 79.2));
select t.as_user('00000000-0000-0000-0000-000000000d91');
select t.ok('outside India refused', t.fails($$select public.ttr_move((select id from public.transport_trip_requests where to_place = 'Thimmapur'), 51.5, -0.1)$$, 'bad_location'));
select t.ok('passenger moves own pin', public.ttr_move((select id from public.transport_trip_requests where to_place = 'Thimmapur'), 18.412345, 79.112345));
select t.ok('pin rounded to 4 places', (select lat = 18.4123 and lng = 79.1123 from public.transport_trip_requests where to_place = 'Thimmapur'));
select t.ok('second move within 10 s ignored', not public.ttr_move((select id from public.transport_trip_requests where to_place = 'Thimmapur'), 18.42, 79.12));
select t.ok('columns still not directly writable', t.fails($$update public.transport_trip_requests set lat = 18.3 where to_place = 'Thimmapur'$$, ''));
reset role;
update public.transport_trip_requests set status = 'cancelled', located_at = now() - interval '1 minute' where to_place = 'Thimmapur';
select t.as_user('00000000-0000-0000-0000-000000000d91');
select t.ok('cancelled trip pin does not move', not public.ttr_move((select id from public.transport_trip_requests where to_place = 'Thimmapur'), 18.43, 79.13));
reset role;
