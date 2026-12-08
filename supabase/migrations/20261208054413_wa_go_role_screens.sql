-- Every Hi-list role button sends a signed-in /go link (owner, 7 Dec 2026: "Send all role links with sign-in to the
-- Coordinator"). Adds the role screens that were only reachable by plain links: Jobs/Employers zone, Circles screens,
-- Circles, Sanatana AI, and /work (Bharose AI home, universal Hi). LIVE 8 Dec 2026 (owner "apply the migration and publish").
-- Rollback: re-run 20261206184308_wa_go_work_pages.sql.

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
    '/work', '/work/me', '/work/hire', '/jobzone', '/screens', '/circles', '/temple/space'
  )
  or coalesce(p_path, '') ~ '^/vault/r/(chemist|hospital|doctor|patient|driver|passenger|owner|customer)$';
$$;
revoke all on function public.wa_go_path_ok(text) from public, anon, authenticated;
grant execute on function public.wa_go_path_ok(text) to service_role;

