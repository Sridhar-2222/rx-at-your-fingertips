-- PIN sign-in (20261207161554_wa_pin, 20261207162702_wa_pin_ok_revoke). Synthetic data only; runs after 99zn (919000007001 = f7001).
reset role;
create temp table wp(k text primary key, val text);
grant all on wp to anon, authenticated, service_role;

select t.as_user(null);
select t.ok('pin: visitors cannot set a PIN', t.fails($$select public.set_my_pin('4826')$$));
select t.ok('pin: visitors cannot check a PIN', t.fails($$select * from public.wa_pin_check('919000007001', '4826')$$));
select t.ok('pin: visitors cannot read PINs', t.fails($$select * from public.wa_pins$$));

select t.as_user('00000000-0000-0000-0000-0000000f7001');
select t.ok('pin: a signed-in person cannot read PINs', t.fails($$select * from public.wa_pins$$));
select t.ok('pin: a signed-in person cannot check numbers', t.fails($$select * from public.wa_pin_check('919000007001', '4826')$$));
select t.ok('pin: easy PINs are refused', not public.set_my_pin('1234') and not public.set_my_pin('0000') and not public.set_my_pin('12a4'));
select t.ok('pin: a good PIN is saved', public.set_my_pin('4826'));
select t.ok('pin: has_my_pin sees it', public.has_my_pin());

reset role;
select t.ok('pin: only a bcrypt hash is kept', (select pin_hash like '$2%' and pin_hash <> '4826' from public.wa_pins where user_id = '00000000-0000-0000-0000-0000000f7001'));
set role service_role;
select t.ok('pin: right number + PIN opens that person',
  (select user_id = '00000000-0000-0000-0000-0000000f7001' and problem is null from public.wa_pin_check('919000007001', '4826')));
select t.ok('pin: a number with no account gets no_pin', (select problem = 'no_pin' from public.wa_pin_check('919000009999', '4826')));
select t.ok('pin: a malformed PIN is just wrong', (select problem = 'wrong' from public.wa_pin_check('919000007001', '48')));
select t.ok('pin: wrong PINs 1-4 say wrong',
  (select bool_and(problem = 'wrong') from (select (public.wa_pin_check('919000007001', '1111')).problem from generate_series(1, 4)) s));
select t.ok('pin: the 5th wrong PIN locks', (select problem = 'locked' from public.wa_pin_check('919000007001', '1111')));
select t.ok('pin: even the right PIN is refused while locked', (select problem = 'locked' and user_id is null from public.wa_pin_check('919000007001', '4826')));
reset role;
update public.wa_pins set locked_until = now() - interval '1 second' where user_id = '00000000-0000-0000-0000-0000000f7001';
set role service_role;
select t.ok('pin: after the lock ends the right PIN works again', (select problem is null from public.wa_pin_check('919000007001', '4826')));
reset role;
