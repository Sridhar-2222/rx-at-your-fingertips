-- Karimnagar Auto members (20261121140000). Synthetic data only.
select t.as_user(null);
select t.ok('visitors cannot read the members table', t.fails($$select * from public.transport_members$$, ''));
select t.ok('traveler code', public.ka_join(repeat('1', 64), 'traveler', 'Zqtest One', 'ZQT') = 'TR ZQT');
select t.ok('patient code', public.ka_join(repeat('2', 64), 'patient', 'Zqtest Two', 'ZQT') = 'PA ZQT');
select t.ok('driver code', public.ka_join(repeat('3', 64), 'driver', 'Zqtest Three', 'ZQT') = 'DR ZQT');
select t.ok('second same driver name gets 2', public.ka_join(repeat('4', 64), 'driver', 'Zqtest Four', 'zqt') = 'DR ZQT 2');
select t.ok('third gets 3', public.ka_join(repeat('5', 64), 'driver', 'Zqtest Five', 'ZQT') = 'DR ZQT 3');
select t.ok('same phone again keeps its code', public.ka_join(repeat('4', 64), 'driver', 'Zqtest Four B', 'ZQT') = 'DR ZQT 2');
select t.ok('name change saved', (select name from public.ka_me(repeat('4', 64))) = 'Zqtest Four B');
select t.ok('role change gives a new code', public.ka_join(repeat('1', 64), 'driver', 'Zqtest One', 'ZQT') = 'DR ZQT 4');
select t.ok('freed code reused', public.ka_join(repeat('6', 64), 'traveler', 'Zqtest Six', 'ZQT') = 'TR ZQT');
-- 26 Nov 2026 (20261126180000): ka_members is closed to visitors and signed-in users; check the list privately.
select t.ok('members list is closed to visitors', t.fails($$select * from public.ka_members()$$, 'permission denied'));
reset role;
select t.ok('one row per phone', (select count(*) from public.ka_members() where code like '% ZQT%') = 6);
select t.ok('bad role refused', t.fails($$select public.ka_join(repeat('7', 64), 'pilot', 'Zqtest', 'ZQT')$$, 'bad_role'));
select t.ok('bad letters refused', t.fails($$select public.ka_join(repeat('7', 64), 'driver', 'Zqtest', 'Z1')$$, 'bad_name'));
select t.ok('bad phone key refused', t.fails($$select public.ka_join('nope', 'driver', 'Zqtest', 'ZQT')$$, 'bad_device'));
select t.ok('list shows no phone key', not exists (
  select 1 from public.ka_members() m
  where m.code is null or to_jsonb(m) - array['role', 'name', 'code', 'joined_at'] <> '{}'::jsonb
));
select t.as_user(null);
reset role;
