-- Chemist AI hand-off link to Rx Desk (20261205110000_wa_go_rx_desk). Runs after 99zp/99zq (same users).
reset role;
set role service_role;
select t.ok('wgr: Rx Desk is allowed', public.wa_go_path_ok('/rx-desk'));
select t.ok('wgr: look-alike paths are refused', not public.wa_go_path_ok('/rx-deskx') and not public.wa_go_path_ok('/rx-desk/features'));
select t.ok('wgr: the earlier list still works', public.wa_go_path_ok('/sanatana-drive') and public.wa_go_path_ok('/vault/r/chemist') and not public.wa_go_path_ok('/push-setup'));
select t.ok('wgr: a linked number gets a link to Rx Desk', public.wa_go_create('919000007001', '/rx-desk') ~ '^[A-Za-z0-9_-]{24}$');
reset role;
select t.as_user(null);
select t.ok('wgr: visitors still cannot check paths', t.fails($$select public.wa_go_path_ok('/rx-desk')$$));
reset role;
