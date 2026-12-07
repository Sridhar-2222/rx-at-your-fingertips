-- 🟩 BX self-service (20261207150000_bz_self_service). Synthetic data only.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000bd001', 'bx-self@example.test'),
  ('00000000-0000-0000-0000-0000000bd002', 'bx-other@example.test'),
  ('00000000-0000-0000-0000-0000000bd003', 'bx-boss@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-0000000bd003') on conflict do nothing;

select t.ok('bxs: visitors cannot register or go live', not has_function_privilege('anon', 'public.bz_register(text,text,text)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.bz_owner_go_live(text)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.bz_admin_remove(text)', 'EXECUTE'));
select t.ok('bxs: word maker is internal', not has_function_privilege('authenticated', 'public.bz_make_word(text,text)', 'EXECUTE'));
select t.ok('bxs: signed-in people can register', has_function_privilege('authenticated', 'public.bz_register(text,text,text)', 'EXECUTE'));

-- An owner registers; the link word is made from the name.
select t.as_user('00000000-0000-0000-0000-0000000bd001');
select t.ok('bxs: owner registers a pharmacy', (public.bz_register('Ravi Medicals', 'pharmacy') ->> 'word') = 'ravimedicals');
select t.ok('bxs: same name gets a different free word', (public.bz_register('Ravi Medicals!', 'pharmacy') ->> 'word') ~ '^ravimedicals[0-9]{3}$');
select t.ok('bxs: third business refused (2 per account)', (public.bz_register('Third Shop', 'shop') ->> 'why') = 'limit');
select t.ok('bxs: bad kind refused', (public.bz_register('Casino', 'casino') ->> 'why') = 'bad_kind');
select t.ok('bxs: too-short name refused', (public.bz_register('X', 'shop') ->> 'why') = 'bad_name');
select t.ok('bxs: owner sees both businesses', jsonb_array_length(public.bz_my_businesses()) = 2);
reset role;
select t.ok('bxs: starts OFF, limit 10, marked self, creator kept',
  (select not live_voice and live_cap = 10 and self_registered and not held
     and created_by = '00000000-0000-0000-0000-0000000bd001' from public.bz_businesses where word = 'ravimedicals'));
select t.ok('bxs: registrant is the owner', exists (select 1 from public.bz_app_owners o join public.bz_businesses b on b.id = o.biz_id
  where b.word = 'ravimedicals' and o.user_id = '00000000-0000-0000-0000-0000000bd001'));

-- Go-live needs the core answers and the private escalation contact.
select t.as_user('00000000-0000-0000-0000-0000000bd001');
select t.ok('bxs: go-live refused before training', (public.bz_owner_go_live('ravimedicals') ->> 'why') = 'not_ready');
select public.bz_owner_save('ravimedicals', 'profile', 'service', 'Ravi Medicals, pharmacy since 2010');
select public.bz_owner_save('ravimedicals', 'address', 'location', 'Main Road, Karimnagar');
select public.bz_owner_save('ravimedicals', 'hours', 'hours', '8 am to 10 pm, open every day');
select public.bz_owner_save('ravimedicals', 'contact', 'contact', 'Call the shop counter');
select public.bz_owner_save('ravimedicals', 'services', 'service', 'Medicines, BP check');
select public.bz_owner_save('ravimedicals', 'prices', 'price', 'BP check free');
select t.ok('bxs: go-live still refused without escalation contact', (public.bz_owner_go_live('ravimedicals') ->> 'why') = 'not_ready');
select public.bz_owner_save('ravimedicals', 'escalation', null, 'Owner Ravi');
select t.ok('bxs: go-live works when ready', (public.bz_owner_go_live('ravimedicals') ->> 'ok') = 'true');
reset role;
select t.ok('bxs: live calls now on', (select live_voice from public.bz_businesses where word = 'ravimedicals'));
set role service_role;
select t.ok('bxs: live call counted after go-live', (public.bz_live_claim('ravimedicals', 2000) ->> 'used') = '1');
reset role;

-- Rename.
select t.as_user('00000000-0000-0000-0000-0000000bd001');
select t.ok('bxs: owner renames', (public.bz_owner_rename('ravimedicals', 'Ravi Medical Hall') ->> 'ok') = 'true');
select t.ok('bxs: bad new name refused', (public.bz_owner_rename('ravimedicals', ' ') ->> 'why') = 'bad_name');
select t.as_user('00000000-0000-0000-0000-0000000bd002');
select t.ok('bxs: stranger cannot rename', (public.bz_owner_rename('ravimedicals', 'Hacked') ->> 'why') = 'not_owner');
select t.ok('bxs: stranger cannot go live', (public.bz_owner_go_live('ravimedicals') ->> 'why') = 'not_owner');
select t.ok('bxs: stranger does not see it', jsonb_array_length(public.bz_my_businesses()) = 0);
select t.ok('bxs: stranger cannot remove', (public.bz_admin_remove('ravimedicals') ->> 'why') = 'not_allowed');
reset role;
select t.ok('bxs: rename saved', (select name from public.bz_businesses where word = 'ravimedicals') = 'Ravi Medical Hall');

-- Platform owner watches: sees everything, holds, removes.
select t.as_user('00000000-0000-0000-0000-0000000bd003');
select t.ok('bxs: platform owner sees every business in the Training Centre', jsonb_array_length(public.bz_my_businesses()) >= 2);
select t.ok('bxs: admin list shows creator and self badge', exists (select 1 from jsonb_array_elements(public.bz_admin_list()) e
  where e ->> 'word' = 'ravimedicals' and e ->> 'by' = 'bx-self@example.test' and (e ->> 'self')::boolean));
select t.ok('bxs: platform owner switches it off', (public.bz_admin_set_live('ravimedicals', false, 10) ->> 'ok') = 'true');
select t.ok('bxs: admin create makes a word when empty', (public.bz_admin_create('', 'Lakshmi Hotel', 'hotel') ->> 'word') = 'lakshmihotel');
select t.ok('bxs: platform owner registering is not marked self', (public.bz_register('Boss Clinic', 'clinic') ->> 'ok') = 'true');
reset role;
select t.ok('bxs: switched off = held', (select held and not live_voice from public.bz_businesses where word = 'ravimedicals'));
select t.ok('bxs: boss clinic not self', (select not self_registered from public.bz_businesses where name = 'Boss Clinic'));
select t.as_user('00000000-0000-0000-0000-0000000bd001');
select t.ok('bxs: held business cannot go live again', (public.bz_owner_go_live('ravimedicals') ->> 'why') = 'held');
select t.as_user('00000000-0000-0000-0000-0000000bd003');
select t.ok('bxs: platform owner switches on again (clears hold)', (public.bz_admin_set_live('ravimedicals', true, 10) ->> 'ok') = 'true');
reset role;
select t.ok('bxs: hold cleared', (select not held and live_voice from public.bz_businesses where word = 'ravimedicals'));
create temp table bxs_w as select word from public.bz_businesses where word ~ '^ravimedicals[0-9]{3}$';
grant select on bxs_w to authenticated;
select t.as_user('00000000-0000-0000-0000-0000000bd003');
select t.ok('bxs: platform owner removes the second one', (public.bz_admin_remove((select word from bxs_w)) ->> 'ok') = 'true');
select t.ok('bxs: remove unknown word', (public.bz_admin_remove('nosuchword') ->> 'why') = 'no_business');
select t.as_user('00000000-0000-0000-0000-0000000bd001');
select t.ok('bxs: removed business leaves the owner list', jsonb_array_length(public.bz_my_businesses()) = 1);
select t.ok('bxs: a slot is free again after removal', (public.bz_register('Second Shop', 'shop') ->> 'ok') = 'true');
reset role;
