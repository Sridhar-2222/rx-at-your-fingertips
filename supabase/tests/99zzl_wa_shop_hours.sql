-- Shop status in WhatsApp (20261210120000_wa_shop_hours). Reuses 99zzk's synthetic shop and customers.
-- PC = joined customer (linked number 919000005404), PL = customer who left (919000005405), unlinked number 919000005499.
reset role;
insert into public.wa_links(user_id, wa_number) values
  ('00000000-0000-0000-0000-00000005a004', '919000005404'),
  ('00000000-0000-0000-0000-00000005a005', '919000005405');
update public.shop_hours set now_state = null, now_until = null where business_id = '10000000-0000-0000-0000-0000005a000a';

select t.as_user('00000000-0000-0000-0000-00000005a004');
select t.ok('wsh: signed-in people cannot call it', t.fails($$select * from public.wa_my_shops_hours('919000005404')$$));
select t.as_user(null);
select t.ok('wsh: visitors cannot call it', t.fails($$select * from public.wa_my_shops_hours('919000005404')$$));

reset role;
set role service_role;
select t.ok('wsh: joined customer gets the shop name and hours',
  (select count(*) = 1 and min(shop_name) = 'ZZ Hours Chemist' and bool_and(opens = '09:00' and closes = '22:00')
     from public.wa_my_shops_hours('919000005404')));
select t.ok('wsh: customer who left gets nothing', (select count(*) = 0 from public.wa_my_shops_hours('919000005405')));
select t.ok('wsh: unlinked number gets nothing, no error', (select count(*) = 0 from public.wa_my_shops_hours('919000005499')));
reset role;
update public.shop_hours set now_state = 'closed', now_until = now() - interval '1 minute' where business_id = '10000000-0000-0000-0000-0000005a000a';
set role service_role;
select t.ok('wsh: an old closed-now mark is not shown', (select bool_and(now_state is null) from public.wa_my_shops_hours('919000005404')));
reset role;
