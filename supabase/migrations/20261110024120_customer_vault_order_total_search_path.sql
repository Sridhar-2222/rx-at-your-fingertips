-- Security advisor (10 Nov 2026): order_lines_total had no fixed search_path. Behaviour is unchanged.
-- LIVE 10 Nov 2026 as 20261110024120_customer_vault_order_total_search_path.
ALTER FUNCTION customer_vault.order_lines_total(jsonb) SET search_path = customer_vault;
