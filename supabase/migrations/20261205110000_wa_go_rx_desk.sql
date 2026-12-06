-- SUPERSEDED, never applied: 20261206184308_wa_go_work_pages.sql (LIVE 7 Dec 2026) carries this /rx-desk entry plus /work/me and /work/hire. Do NOT apply this file (it would drop the job pages).
-- Chemist AI (owner, 5 Dec 2026, "URGENT — CHEMIST AI ENTRY POINT MISSING"): the bot's 💊 Chemist AI row may send a
-- one-time signed-in link to the Rx Desk workspace (/rx-desk). Only the list changes; Rx Desk itself still checks shop
-- membership (owner / employee) under RLS. Additive: the same function with one more allowed path.
-- Rollback: re-run 20261204190000_wa_go_sanatana_drive.sql.
create or replace function public.wa_go_path_ok(p_path text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(p_path, '') in (
    '/pharmacy', '/purchase-invoice', '/sales-bill', '/business-app', '/gst-books', '/gst-purchase',
    '/stock-book', '/today', '/orders', '/shortages', '/photo-pilot',
    '/my-health', '/my-records', '/my-day', '/medicine-times', '/appointments',
    '/vault', '/vault/saved', '/vault/documents', '/vault/shops', '/p',
    '/chemist', '/doctor', '/hospital', '/hospital-desk', '/patient-register', '/patient-orders', '/my-shops',
    '/transport', '/customer-app', '/gst-invoice', '/sanatana-drive', '/rx-desk'
  )
  or coalesce(p_path, '') ~ '^/vault/r/(chemist|hospital|doctor|patient|driver|passenger|owner|customer)$';
$$;

revoke all on function public.wa_go_path_ok(text) from public, anon, authenticated;
grant execute on function public.wa_go_path_ok(text) to service_role;
