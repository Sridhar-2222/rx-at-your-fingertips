-- 🟩 BX businesses run from the app (20261207112123_bz_app_owners, LIVE 7 Dec 2026). Synthetic data only.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-0000000bc001', 'bx-owner@example.test'),
  ('00000000-0000-0000-0000-0000000bc002', 'bx-stranger@example.test'),
  ('00000000-0000-0000-0000-0000000bc003', 'bx-platform@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-0000000bc003') on conflict do nothing;

select t.ok('bxo: tables closed to clients', not has_table_privilege('authenticated', 'public.bz_app_owners', 'SELECT')
  and not has_table_privilege('authenticated', 'public.bz_private', 'SELECT') and not has_table_privilege('anon', 'public.bz_private', 'SELECT'));
select t.ok('bxo: RLS on both tables', (select relrowsecurity from pg_class where oid = 'public.bz_app_owners'::regclass)
  and (select relrowsecurity from pg_class where oid = 'public.bz_private'::regclass));
select t.ok('bxo: visitors cannot run owner or admin functions', not has_function_privilege('anon', 'public.bz_my_businesses()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.bz_owner_save(text,text,text,text)', 'EXECUTE')
  and not has_function_privilege('anon', 'public.bz_admin_create(text,text,text)', 'EXECUTE'));
select t.ok('bxo: internal owner check is not callable', not has_function_privilege('authenticated', 'public.bz_app_owner_of(text)', 'EXECUTE'));

-- Platform owner creates a business and links its owner by email.
select t.as_user('00000000-0000-0000-0000-0000000bc003');
select t.ok('bxo: platform owner creates a college', (public.bz_admin_create('bxcollege', 'Demo College', 'education') ->> 'ok') = 'true');
select t.ok('bxo: word taken is refused', (public.bz_admin_create('bxcollege', 'Again', 'education') ->> 'why') = 'word_taken');
select t.ok('bxo: unknown kind is refused', (public.bz_admin_create('bxother', 'Xyz', 'casino') ->> 'why') = 'bad_kind');
select t.ok('bxo: owner linked by email', (public.bz_admin_add_owner('bxcollege', 'BX-Owner@example.test') ->> 'ok') = 'true');
select t.ok('bxo: unknown email refused', (public.bz_admin_add_owner('bxcollege', 'nobody@example.test') ->> 'why') = 'no_account');
reset role;
select t.ok('bxo: new business starts with live calls OFF', (select live_voice from public.bz_businesses where word = 'bxcollege') = false);

-- A stranger can do nothing.
select t.as_user('00000000-0000-0000-0000-0000000bc002');
select t.ok('bxo: stranger sees no businesses', jsonb_array_length(public.bz_my_businesses()) = 0);
select t.ok('bxo: stranger cannot save a fact', (public.bz_owner_save('bxcollege', 'hours', 'hours', '9 to 5') ->> 'why') = 'not_owner');
select t.ok('bxo: stranger cannot create businesses', (public.bz_admin_create('bxhack', 'Hack', 'shop') ->> 'why') = 'not_allowed');
select t.ok('bxo: stranger cannot switch live calls on', (public.bz_admin_set_live('bxcollege', true, 50) ->> 'why') = 'not_allowed');
select t.ok('bxo: stranger gets no admin list', public.bz_admin_list() is null);

-- The owner trains the business.
select t.as_user('00000000-0000-0000-0000-0000000bc001');
select t.ok('bxo: owner sees the business', (public.bz_my_businesses() -> 0 ->> 'word') = 'bxcollege');
select t.ok('bxo: owner saves a public fact', (public.bz_owner_save('bxcollege', 'fees', 'price', 'B.Com fee ₹30,000 a year') ->> 'ok') = 'true');
select t.ok('bxo: saving the same key again works', (public.bz_owner_save('bxcollege', 'fees', 'price', 'B.Com fee ₹32,000 a year') ->> 'ok') = 'true');
-- (bz_my_businesses is STABLE: it sees changes from earlier statements, so checks after a save are separate statements)
select t.ok('bxo: saving the same key replaces it', jsonb_array_length(public.bz_my_businesses() -> 0 -> 'facts') = 1
  and (public.bz_my_businesses() -> 0 -> 'facts' -> 0 ->> 'body') like '%32,000%');
select t.ok('bxo: owner saves a private fact', (public.bz_owner_save('bxcollege', 'escalation', null, 'Principal 9000000000') ->> 'private') = 'true');
select t.ok('bxo: bad topic refused', (public.bz_owner_save('bxcollege', 'x1', 'secret', 'x') ->> 'why') = 'bad_topic');
select t.ok('bxo: bad key refused', (public.bz_owner_save('bxcollege', 'Bad Key!', 'faq', 'x') ->> 'why') = 'bad_key');
select t.ok('bxo: empty answer refused', (public.bz_owner_save('bxcollege', 'faq', 'faq', '   ') ->> 'why') = 'bad_body');
select t.ok('bxo: owner sees both kinds of facts', jsonb_array_length(public.bz_my_businesses() -> 0 -> 'facts') = 1
  and (public.bz_my_businesses() -> 0 -> 'private' -> 0 ->> 'key') = 'escalation');

-- Customers see only public facts.
select t.as_user(null);
select t.ok('bxo: public read shows the fee', (public.biz_talk_read('bxcollege') -> 'kb' -> 0 ->> 'body') like '%32,000%');
select t.ok('bxo: public read never shows private facts', (public.biz_talk_read('bxcollege'))::text not like '%Principal%');
select t.ok('bxo: public read tells whether live calls are on', (public.biz_talk_read('bxcollege') ->> 'live') = 'false');

-- Live switch and per-business limit.
reset role;
set role service_role;
select t.ok('bxo: live call refused while OFF', (public.bz_live_claim('bxcollege', 100) ->> 'why') = 'off');
reset role;
select t.as_user('00000000-0000-0000-0000-0000000bc003');
select t.ok('bxo: platform owner switches on with limit 2', (public.bz_admin_set_live('bxcollege', true, 2) ->> 'ok') = 'true');
reset role;
set role service_role;
select t.ok('bxo: first call counted', (public.bz_live_claim('bxcollege', 100) ->> 'used') = '1');
select t.ok('bxo: second call counted', (public.bz_live_claim('bxcollege', 100) ->> 'used') = '2');
select t.ok('bxo: own limit of 2 stops the third', (public.bz_live_claim('bxcollege', 100) ->> 'why') = 'cap');
reset role;
select t.as_user('00000000-0000-0000-0000-0000000bc003');
select t.ok('bxo: admin list shows owner email and today count', (public.bz_admin_list())::text like '%bx-owner@example.test%'
  and exists (select 1 from jsonb_array_elements(public.bz_admin_list()) e where e ->> 'word' = 'bxcollege' and (e ->> 'today')::int = 2));

-- Owner can switch live calls off, and remove facts.
select t.as_user('00000000-0000-0000-0000-0000000bc001');
select t.ok('bxo: owner switches live calls off', (public.bz_owner_live_off('bxcollege') ->> 'ok') = 'true');
select t.ok('bxo: live calls now show off', (public.bz_my_businesses() -> 0 ->> 'live') = 'false');
select t.ok('bxo: owner removes a fact', (public.bz_owner_remove('bxcollege', 'fees') ->> 'ok') = 'true');
select t.ok('bxo: removed fact is gone', jsonb_array_length(public.bz_my_businesses() -> 0 -> 'facts') = 0);
select t.ok('bxo: owner removes a private fact', (public.bz_owner_remove('bxcollege', 'escalation') ->> 'ok') = 'true');
select t.ok('bxo: removed private fact is gone', jsonb_array_length(public.bz_my_businesses() -> 0 -> 'private') = 0);
reset role;
