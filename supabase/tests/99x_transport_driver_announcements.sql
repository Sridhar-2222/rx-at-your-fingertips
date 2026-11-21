-- Driver announcements (20261121120000). Synthetic data only.
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-000000000e01', 'announce-driver@example.test'),
  ('00000000-0000-0000-0000-000000000e02', 'announce-rider@example.test');
select t.ok('visitors cannot read announcements', not has_table_privilege('anon', 'public.transport_driver_announcements', 'SELECT'));
select t.as_user('00000000-0000-0000-0000-000000000e01');
insert into public.transport_driver_announcements(from_place, to_place, leaves_at, phone) values ('Manakondur', 'Karimnagar', now() + interval '30 minutes', '9000000001');
select t.ok('driver announces a trip', (select count(*) from public.transport_driver_announcements where from_place = 'Manakondur') = 1);
select t.ok('start time too far ahead refused', t.fails($$insert into public.transport_driver_announcements(from_place, to_place, leaves_at) values ('A1', 'B1', now() + interval '2 days')$$, 'bad_time'));
select t.ok('start time in the past refused', t.fails($$insert into public.transport_driver_announcements(from_place, to_place, leaves_at) values ('A1', 'B1', now() - interval '1 hour')$$, 'bad_time'));
insert into public.transport_driver_announcements(from_place, to_place, leaves_at) values ('Huzurabad', 'Karimnagar', now() + interval '1 hour');
insert into public.transport_driver_announcements(from_place, to_place, leaves_at) values ('Jammikunta', 'Huzurabad', now() + interval '2 hours');
select t.ok('fourth open announcement refused', t.fails($$insert into public.transport_driver_announcements(from_place, to_place, leaves_at) values ('X1', 'Y1', now() + interval '3 hours')$$, 'too_many_open'));
select t.ok('cannot announce for someone else', t.fails($$insert into public.transport_driver_announcements(user_id, from_place, to_place, leaves_at) values ('00000000-0000-0000-0000-000000000e02', 'Fake', 'Fake', now())$$, 'row-level security'));
select t.as_user('00000000-0000-0000-0000-000000000e02');
select t.ok('others see open announcements', (select count(*) from public.transport_driver_announcements where from_place in ('Manakondur', 'Huzurabad', 'Jammikunta')) = 3);
update public.transport_driver_announcements set status = 'cancelled' where from_place = 'Manakondur';
select t.ok('others cannot cancel it', (select status from public.transport_driver_announcements where from_place = 'Manakondur') = 'open');
select t.ok('others cannot change the time', t.fails($$update public.transport_driver_announcements set leaves_at = now() where from_place = 'Manakondur'$$, ''));
reset role;
update public.transport_driver_announcements set leaves_at = now() - interval '31 minutes' where from_place = 'Huzurabad';
select t.as_user('00000000-0000-0000-0000-000000000e02');
select t.ok('old announcements disappear', (select count(*) from public.transport_driver_announcements where from_place = 'Huzurabad') = 0);
select t.as_user('00000000-0000-0000-0000-000000000e01');
update public.transport_driver_announcements set status = 'cancelled' where from_place = 'Jammikunta';
select t.ok('driver cancels own announcement', (select status from public.transport_driver_announcements where from_place = 'Jammikunta') = 'cancelled');
reset role;
