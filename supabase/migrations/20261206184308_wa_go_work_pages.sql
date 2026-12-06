-- One-time WhatsApp links (/go/<code>) may open the two job pages /work/me and /work/hire (20261206183326_hj_web_jobs).
-- Kept apart from the jobs functions on purpose: this list also carries '/rx-desk' from the not-yet-applied
-- 20261205110000_wa_go_rx_desk.sql, so applying this file ALSO turns on the 💊 Chemist AI WhatsApp link.
-- Owner approved 7 Dec 2026 ("Apply links"); LIVE as ledger 20261206184308. It replaces 20261205110000 (never applied).
-- Rollback: re-create wa_go_path_ok with the list from 20261204190000_wa_go_sanatana_drive.sql.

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
    '/transport', '/customer-app', '/gst-invoice', '/sanatana-drive', '/rx-desk',
    '/work/me', '/work/hire'
  )
  or coalesce(p_path, '') ~ '^/vault/r/(chemist|hospital|doctor|patient|driver|passenger|owner|customer)$';
$$;
revoke all on function public.wa_go_path_ok(text) from public, anon, authenticated;
grant execute on function public.wa_go_path_ok(text) to service_role;

