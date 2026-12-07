-- Tester switch (20261207092949_app_testers). Synthetic data only.
reset role;
insert into auth.users(id, email) values
  ('00000000-0000-0000-0000-00000007e501', 'tester-a@example.test'),
  ('00000000-0000-0000-0000-00000007e502', 'tester-b@example.test'),
  ('00000000-0000-0000-0000-00000007e503', 'tester-owner@example.test');
insert into public.platform_owners(user_id) values ('00000000-0000-0000-0000-00000007e503') on conflict do nothing;

select t.ok('testers: RLS on', (select relrowsecurity from pg_class where oid = 'public.app_testers'::regclass));
select t.ok('testers: visitors have no table access', not has_table_privilege('anon', 'public.app_testers', 'SELECT'));
select t.ok('testers: signed-in people cannot write the table', not has_table_privilege('authenticated', 'public.app_testers', 'INSERT')
  and not has_table_privilege('authenticated', 'public.app_testers', 'UPDATE') and not has_table_privilege('authenticated', 'public.app_testers', 'DELETE'));
select t.ok('testers: visitors cannot run either function', not has_function_privilege('anon', 'public.am_i_tester()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.set_app_tester(uuid, boolean, text)', 'EXECUTE'));

select t.as_user('00000000-0000-0000-0000-00000007e501');
select t.ok('testers: nobody is a tester by default', public.am_i_tester() = false);
select t.ok('testers: a normal account cannot add itself', t.fails($$select public.set_app_tester('00000000-0000-0000-0000-00000007e501', true, 'me')$$, 'not_allowed'));
select t.ok('testers: a normal account cannot insert directly', t.fails($$insert into public.app_testers(user_id) values ('00000000-0000-0000-0000-00000007e501')$$));

select t.as_user('00000000-0000-0000-0000-00000007e503');
select t.ok('testers: platform owner adds A', public.set_app_tester('00000000-0000-0000-0000-00000007e501', true, 'TEST patient A') = true);
select t.ok('testers: adding again only updates the label', public.set_app_tester('00000000-0000-0000-0000-00000007e501', true, 'TEST patient A2') = true);
select t.ok('testers: unknown account refused', t.fails($$select public.set_app_tester('00000000-0000-0000-0000-0000000fffff', true, 'x')$$, 'no_such_user'));

select t.as_user('00000000-0000-0000-0000-00000007e501');
select t.ok('testers: A is a tester now', public.am_i_tester() = true);
select t.ok('testers: A sees only its own row', t.rows($$select * from public.app_testers$$) = 1
  and (select label from public.app_testers) = 'TEST patient A2');

select t.as_user('00000000-0000-0000-0000-00000007e502');
select t.ok('testers: B is not a tester and sees no rows', public.am_i_tester() = false and t.rows($$select * from public.app_testers$$) = 0);

select t.as_user('00000000-0000-0000-0000-00000007e503');
select t.ok('testers: platform owner removes A', public.set_app_tester('00000000-0000-0000-0000-00000007e501', false) = false);
select t.as_user('00000000-0000-0000-0000-00000007e501');
select t.ok('testers: removal takes effect at once', public.am_i_tester() = false);

select t.as_user(null);
select t.ok('testers: a visitor is never a tester', t.fails($$select public.am_i_tester()$$));
reset role;
