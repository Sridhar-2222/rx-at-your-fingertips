-- The owner's Google Drive page (Sanatana AI library) may be opened from a WhatsApp hand-off link (owner, 4 Dec 2026:
-- "one login for owner"). Only the list changes; the page itself still checks is_platform_owner().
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
    '/transport', '/customer-app', '/gst-invoice', '/sanatana-drive'
  )
  or coalesce(p_path, '') ~ '^/vault/r/(chemist|hospital|doctor|patient|driver|passenger|owner|customer)$';
$$;

revoke all on function public.wa_go_path_ok(text) from public, anon, authenticated;
grant execute on function public.wa_go_path_ok(text) to service_role;
