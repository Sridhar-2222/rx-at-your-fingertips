-- Hand-off links may also open each role's Vault page and the Vault role buttons' screens
-- (owner, 29 Nov 2026: "we will make vault a default addition to each role ... in WhatsApp bot";
-- "the Vault is a tool for each customer and each role, along with bot functioning").
-- Same rules as 20261129130634_wa_go_links: a fixed list, never an outside address. Keep in step with GO_PATHS and
-- GO_VAULT_ROLES in src/lib/wa-go.ts (a bun test checks). Only the list changes; wa_go_create / wa_go_claim unchanged.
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
    '/transport', '/customer-app', '/gst-invoice'
  )
  or coalesce(p_path, '') ~ '^/vault/r/(chemist|hospital|doctor|patient|driver|passenger|owner|customer)$';
$$;

revoke all on function public.wa_go_path_ok(text) from public, anon, authenticated;
grant execute on function public.wa_go_path_ok(text) to service_role;
