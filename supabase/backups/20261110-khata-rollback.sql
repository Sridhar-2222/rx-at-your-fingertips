-- Rollback for the Khata accounting migration (supabase/pending/20261110013000_customer_vault_khata.sql, 10 Nov 2026).
-- Switches the new accounting OFF without deleting any financial record: the khata_* tables, their rows and the
-- invoices.bill_discount_paise column stay, so nothing a business entered is lost and re-applying access is one GRANT.
-- After this the Bills / Khata / Suppliers screens show "Not set up yet". GST invoice pages work as before.
BEGIN;
DO $$ DECLARE f record; BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'customer_vault' AND p.proname LIKE 'khata\_%' LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
  END LOOP;
END $$;
REVOKE SELECT ON customer_vault.khata_events, customer_vault.khata_history, customer_vault.khata_allocations,
  customer_vault.khata_customer_accounts, customer_vault.khata_reminders FROM authenticated;
-- invoice_issues exactly as it was before the Khata migration (20261107183000).
CREATE OR REPLACE FUNCTION customer_vault.invoice_issues(p_invoice uuid) RETURNS text[]
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = customer_vault AS $$
DECLARE i customer_vault.invoices; p customer_vault.parties; out text[] := '{}'; n int; items bigint; expected bigint; all_rated boolean; my_state text;
BEGIN
  SELECT * INTO i FROM customer_vault.invoices WHERE id = p_invoice;
  SELECT * INTO p FROM customer_vault.parties WHERE id = i.party_id;
  SELECT count(*), coalesce(sum(taxable_paise), 0), bool_and(gst_rate IS NOT NULL),
         coalesce(sum(round(taxable_paise * coalesce(gst_rate, 0) / 100)), 0)::bigint
    INTO n, items, all_rated, expected FROM customer_vault.invoice_items WHERE invoice_id = p_invoice;
  IF n = 0 THEN out := array_append(out, 'no_items'); END IF;
  IF n > 0 AND items <> i.taxable_paise THEN out := array_append(out, 'items_total_mismatch'); END IF;
  IF abs(i.round_off_paise) > 100 THEN out := array_append(out, 'items_total_mismatch'); END IF;
  IF i.cgst_paise <> i.sgst_paise THEN out := array_append(out, 'cgst_sgst_differ'); END IF;
  IF i.igst_paise > 0 AND (i.cgst_paise > 0 OR i.sgst_paise > 0) THEN out := array_append(out, 'igst_with_cgst'); END IF;
  IF n > 0 AND all_rated AND abs(expected - (i.cgst_paise + i.sgst_paise + i.igst_paise)) > 100 THEN out := array_append(out, 'tax_rate_mismatch'); END IF;
  SELECT left(b.gstin, 2) INTO my_state FROM customer_vault.books k JOIN customer_vault.businesses b ON b.id = k.business_id WHERE k.id = i.book_id;
  IF my_state IS NOT NULL AND p.state_code IS NOT NULL THEN
    IF my_state = p.state_code AND i.igst_paise > 0 THEN out := array_append(out, 'wrong_tax_type'); END IF;
    IF my_state <> p.state_code AND (i.cgst_paise > 0 OR i.sgst_paise > 0) THEN out := array_append(out, 'wrong_tax_type'); END IF;
  END IF;
  IF p.gstin IS NOT NULL AND NOT customer_vault.gstin_valid(p.gstin) THEN out := array_append(out, 'bad_gstin'); END IF;
  IF EXISTS (SELECT 1 FROM customer_vault.invoices x WHERE x.book_id = i.book_id AND x.kind = i.kind AND x.status = 'posted' AND x.id <> i.id
             AND upper(x.number) = upper(i.number) AND (i.kind = 'sale' OR x.party_id = i.party_id)) THEN
    out := array_append(out, 'duplicate_number');
  END IF;
  RETURN (SELECT coalesce(array_agg(DISTINCT u ORDER BY u), '{}') FROM unnest(out) u);
END $$;
COMMIT;
