-- నాకు పని కావాలి (20261212120000_pani_workers). Synthetic numbers only.
reset role;
select t.as_user(null);
select t.ok('pani: visitors cannot read workers', t.fails($$select * from public.pn_workers$$));
select t.ok('pani: visitors cannot call pn_get_svc', t.fails($$select public.pn_get_svc('919000008001')$$));
select t.ok('pani: visitors cannot call pn_save_svc', t.fails($$select public.pn_save_svc('919000008001', '{"work":"farm"}')$$));
select t.as_user('00000000-0000-0000-0000-0000000f7001');
select t.ok('pani: signed-in people cannot read workers', t.fails($$select * from public.pn_workers$$));
select t.ok('pani: signed-in people cannot call pn_save_svc', t.fails($$select public.pn_save_svc('919000008001', '{"work":"farm"}')$$));

reset role;
set role service_role;
select t.ok('pani: unknown number', (public.pn_get_svc('919000008001')->>'known')::boolean = false);
select t.ok('pani: save work + step', (public.pn_save_svc('919000008001', '{"name":"Test","work":"farm","step":"village"}')->>'ok')::boolean);
select t.ok('pani: step is waiting', public.pn_get_svc('919000008001')->>'step' = 'village');
select t.ok('pani: not registered yet', (public.pn_get_svc('919000008001')->>'registered')::boolean = false);
select t.ok('pani: location saved', (public.pn_save_svc('919000008001', '{"lat":18.43,"lng":79.12,"step":"avail"}')->>'ok')::boolean);
select t.ok('pani: location seen', (public.pn_get_svc('919000008001')->>'has_loc')::boolean);
select t.ok('pani: availability saved', (public.pn_save_svc('919000008001', '{"avail":"daily","step":null}')->>'ok')::boolean);
select t.ok('pani: registered, no step waiting', (public.pn_get_svc('919000008001')->>'registered')::boolean and public.pn_get_svc('919000008001')->>'step' is null);
select t.ok('pani: ready saved', (public.pn_save_svc('919000008001', '{"ready":true}')->>'ok')::boolean);
select t.ok('pani: ready today', (public.pn_get_svc('919000008001')->>'ready_today')::boolean);
select t.ok('pani: unknown work refused', (public.pn_save_svc('919000008001', '{"work":"medicine"}')->>'ok')::boolean = false
  and public.pn_get_svc('919000008001')->>'work' = 'farm');
select t.ok('pani: bad availability refused', (public.pn_save_svc('919000008001', '{"avail":"never"}')->>'ok')::boolean = false);
select t.ok('pani: bad phone refused', (public.pn_save_svc('abc', '{"work":"farm"}')->>'ok')::boolean = false);
select t.ok('pani: a village over 40 letters is refused',
  (public.pn_save_svc('919000008001', jsonb_build_object('village', repeat('x', 41)))->>'ok')::boolean = false);
reset role;
