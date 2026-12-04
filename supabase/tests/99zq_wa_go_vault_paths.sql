-- Hand-off links to the Vault role pages (20261129155149_wa_go_vault_paths). Runs after 99zp (same users).
reset role;
set role service_role;
select t.ok('wgv: a role Vault page is allowed', public.wa_go_path_ok('/vault/r/chemist'));
select t.ok('wgv: every role Vault page is allowed', (select bool_and(public.wa_go_path_ok('/vault/r/' || r))
  from unnest(array['chemist','hospital','doctor','patient','driver','passenger','owner','customer']) r));
select t.ok('wgv: patient ordering page is allowed', public.wa_go_path_ok('/my-shops'));
select t.ok('wgv: an unknown role is refused', not public.wa_go_path_ok('/vault/r/admin'));
select t.ok('wgv: anything after the role is refused', not public.wa_go_path_ok('/vault/r/chemist/x'));
select t.ok('wgv: a role page on another site is refused', not public.wa_go_path_ok('https://evil.example/vault/r/chemist'));
select t.ok('wgv: the old list still works', public.wa_go_path_ok('/purchase-invoice') and not public.wa_go_path_ok('/push-setup'));
select t.ok('wgv: a linked number gets a link to its Vault page', public.wa_go_create('919000007001', '/vault/r/patient') ~ '^[A-Za-z0-9_-]{24}$');
reset role;
select t.as_user(null);
select t.ok('wgv: visitors still cannot check paths', t.fails($$select public.wa_go_path_ok('/vault')$$));
reset role;
