-- Enforce the audited RPC-only write path for chemist-distributor links and orders (issue #34).
-- SECURITY DEFINER RPCs own these writes; API clients must not bypass their validation/audit logs.

DROP POLICY IF EXISTS links_create_by_distributor ON public.distributor_chemist_links;
DROP POLICY IF EXISTS orders_insert_linked_chemist ON public.orders;
DROP POLICY IF EXISTS order_items_insert_chemist ON public.order_items;

REVOKE INSERT ON public.distributor_chemist_links, public.orders, public.order_items
  FROM PUBLIC, anon, authenticated;
