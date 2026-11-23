-- Fingertip Seva on WhatsApp (20261123150000). Synthetic data only. Calls run as the owner role; grants checked below.
reset role;
select t.ok('anon cannot join via WhatsApp function', not has_function_privilege('anon', 'public.seva_wa_join(text,text,text,text)', 'execute'));
select t.ok('signed-in cannot use free today', not has_function_privilege('authenticated', 'public.seva_free_today(text,boolean)', 'execute'));
select t.ok('anon cannot use bot people list', not has_function_privilege('anon', 'public.seva_wa_people(text,text,text,integer)', 'execute'));
select t.ok('anon cannot use bot me', not has_function_privilege('anon', 'public.seva_wa_me(text)', 'execute'));
select t.ok('service role can join', has_function_privilege('service_role', 'public.seva_wa_join(text,text,text,text)', 'execute'));
select t.ok('service role can list', has_function_privilege('service_role', 'public.seva_listing_set(text,text,text,text,boolean)', 'execute'));
select t.ok('service role can add own item', has_function_privilege('service_role', 'public.seva_add_item(text,text,text,text)', 'execute'));
select t.ok('service role can read catalog', has_function_privilege('service_role', 'public.seva_catalog()', 'execute'));

select t.ok('bad phone refused', t.fails($$select public.seva_wa_join(repeat('7', 64), 'Zqwa One', '9876', 'Town')$$, 'bad_phone'));
select t.ok('area needed', t.fails($$select public.seva_wa_join(repeat('7', 64), 'Zqwa One', '+919876500001', ' ')$$, 'bad_area'));
select t.ok('join gives a code', public.seva_wa_join(repeat('7', 64), 'Zqwa One', '+919876500001', 'Kothirampur') ~ '^KNR-[0-9]{4}$');
select t.ok('joined via whatsapp with phone + area', exists (select 1 from public.seva_members where device_hash = public.ka_device(repeat('7', 64))
  and via = 'whatsapp' and phone = '+919876500001' and area = 'Kothirampur'));
select t.ok('join again keeps the code', public.seva_wa_join(repeat('7', 64), 'Zqwa Uno', '+919876500001', 'Kothirampur')
  = (select code from public.seva_members where device_hash = public.ka_device(repeat('7', 64))));
select t.ok('me shows name', (select name from public.seva_wa_me(repeat('7', 64))) = 'Zqwa Uno');
select t.ok('free today needs a listing', t.fails($$select public.seva_free_today(repeat('7', 64), true)$$, 'no_listing'));
select public.seva_listing_set(repeat('7', 64), 'services', 'tailor', 'a', true);
select t.ok('free today until India midnight', public.seva_free_today(repeat('7', 64), true)
  = (date_trunc('day', now() at time zone 'Asia/Kolkata') + interval '1 day') at time zone 'Asia/Kolkata');
select t.ok('me says free today', (select free_today from public.seva_wa_me(repeat('7', 64))));

select public.seva_wa_join(repeat('8', 64), 'Zqwa Two', '+919876500002', 'Mukarampura');
select public.seva_listing_set(repeat('8', 64), 'services', 'tailor', 'a', true);
update public.seva_members set updated_at = now() + interval '1 minute' where device_hash = public.ka_device(repeat('8', 64));
select t.ok('free today first even if less recent', (select name from public.seva_wa_people('services', 'tailor', 'a', 5) limit 1) = 'Zqwa Uno');
select t.ok('people show the phone', exists (select 1 from public.seva_wa_people('services', 'tailor', 'a', 5) where phone = '+919876500002'));
select t.ok('limit capped at 10', (select count(*) from public.seva_wa_people('services', 'tailor', 'a', 500)) <= 10);
select t.ok('free today off returns no end time', public.seva_free_today(repeat('7', 64), false) is null);
select t.ok('free today off', not (select free_today from public.seva_wa_me(repeat('7', 64))));
update public.seva_members set free_until = now() - interval '1 second' where device_hash = public.ka_device(repeat('8', 64));
select t.ok('expired free today is not free', not (select free_today from public.seva_wa_people('services', 'tailor', 'a', 5) where name = 'Zqwa Two'));
select t.ok('unknown key: not joined', t.fails($$select public.seva_free_today(repeat('d', 64), true)$$, 'not_joined'));
select t.ok('medicine own item still refused', t.fails($$select public.seva_add_item(repeat('7', 64), 'supply', 'Tablet supply', 'a')$$, 'not_allowed'));
select t.ok('wa_pending accepts seva', (select pg_get_constraintdef(oid) from pg_constraint where conname = 'wa_pending_action_check') ~ 'seva');
select t.ok('wa_pending keeps item_category', (select pg_get_constraintdef(oid) from pg_constraint where conname = 'wa_pending_action_check') ~ 'item_category');
select t.ok('via must be web or whatsapp', t.fails($$update public.seva_members set via = 'sms' where code is not null$$, 'seva_members_via_check'));
