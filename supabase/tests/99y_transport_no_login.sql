-- Karimnagar Auto without sign-in (20261121130000). Synthetic data only. Visitors (anon) act through ka_* functions.
select t.as_user(null);
select t.ok('visitors still cannot read trip table', t.fails($$select * from public.transport_trip_requests$$, ''));
select t.ok('visitors cannot read announcement table', t.fails($$select * from public.transport_driver_announcements$$, ''));
select t.ok('bad phone key refused', t.fails($$select public.ka_post_trip('short', 'Vedira', 18.4, 79.1, null)$$, 'bad_device'));
select t.ok('passenger posts without sign-in', public.ka_post_trip(repeat('a', 64), 'Vedira', 18.412345, 79.112345, '9000000001') is not null);
select public.ka_post_trip(repeat('a', 64), 'Gundi', 18.4, 79.1, null);
select t.ok('third open trip refused', t.fails($$select public.ka_post_trip(repeat('a', 64), 'Kothapally', 18.4, 79.1, null)$$, 'too_many_open'));
select t.ok('outside India refused', t.fails($$select public.ka_post_trip(repeat('b', 64), 'Far', 51.5, -0.1, null)$$, ''));
select t.ok('another phone sees the trip, not as its own', (select count(*) from public.ka_trips(repeat('b', 64)) where to_place = 'Vedira' and not mine) = 1);
select t.ok('owner phone sees it as its own', (select mine from public.ka_trips(repeat('a', 64)) where to_place = 'Vedira'));
select t.ok('phone key never comes back', (select count(*) from information_schema.routines where routine_name = 'ka_trips') = 1
  and not exists (select 1 from public.ka_trips(repeat('b', 64)) t2 where t2.to_place = repeat('a', 64)));
select t.ok('another phone cannot cancel it', not public.ka_cancel_trip(repeat('b', 64), (select id from public.ka_trips(repeat('a', 64)) where to_place = 'Vedira')));
reset role;
update public.transport_trip_requests set located_at = now() - interval '1 minute' where to_place = 'Vedira' and user_id is null;
select t.as_user(null);
select t.ok('owner phone moves its pin', public.ka_move_trip(repeat('a', 64), (select id from public.ka_trips(repeat('a', 64)) where to_place = 'Vedira'), 18.5, 79.2));
select t.ok('owner phone cancels', public.ka_cancel_trip(repeat('a', 64), (select id from public.ka_trips(repeat('a', 64)) where to_place = 'Vedira')));
select t.ok('cancelled trip gone from list', (select count(*) from public.ka_trips(repeat('b', 64)) where to_place = 'Vedira') = 0);
select t.ok('driver announces without sign-in', public.ka_announce(repeat('c', 64), 'Vedira', 'Renikunta', now() + interval '30 minutes', null) is not null);
select t.ok('announcement time checked', t.fails($$select public.ka_announce(repeat('c', 64), 'A1', 'B1', now() + interval '3 days', null)$$, 'bad_time'));
select public.ka_announce(repeat('c', 64), 'Gundi', 'Renikunta', now() + interval '1 hour', null);
select public.ka_announce(repeat('c', 64), 'Jammikunta', 'Renikunta', now() + interval '2 hours', null);
select t.ok('fourth announcement refused', t.fails($$select public.ka_announce(repeat('c', 64), 'X1', 'Y1', now() + interval '3 hours', null)$$, 'too_many_open'));
select t.ok('others see announcements', (select count(*) from public.ka_announcements(repeat('d', 64)) where to_place = 'Renikunta' and not mine) = 3);
select t.ok('others cannot cancel an announcement', not public.ka_cancel_announcement(repeat('d', 64), (select id from public.ka_announcements(repeat('c', 64)) where from_place = 'Gundi')));
select t.ok('driver cancels own announcement', public.ka_cancel_announcement(repeat('c', 64), (select id from public.ka_announcements(repeat('c', 64)) where from_place = 'Gundi')));
reset role;
