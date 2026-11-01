# Order-party access compensation — applied

**Status:** Owner-approved migration `20261101072021_restore_order_party_item_access` is applied to the existing Rx Fingertip Supabase project. The production migration ledger records version `20261101072021`. Its SQL file is kept at the matching versioned path in this repository.

## Scope and behavior

The compensation restores authenticated `SELECT` on `public.order_items` under the existing `order_items_read_parties` RLS policy. Only authenticated members of either party on an order can read its lines; anonymous access and direct client writes remain denied. The bounded `list_order_items_for_party` RPC requires membership, checks the requested order-party relationship, and limits requests to 200 order IDs. It now returns distributor-entered rate, GST, batch, and expiry fields before billing, as it did under the owner's original scope. `order_bill_totals` restores party-readable totals with the original subtotal, per-line GST rounding, grand-total, and unpriced-line calculations.

This change does not add these fields to chemist stock discovery. The allowlisted distributor-stock RPC remains separate and respects per-chemist sharing settings. The migration changes grants and function definitions only; it inserts, updates, and deletes no application rows.

## Production verification

Post-apply catalog checks confirmed: `order_items` RLS remains enabled with `order_items_read_parties` restricted to `authenticated`; authenticated has table SELECT but not INSERT/UPDATE/DELETE; `anon` has no SELECT; both party RPCs remain SECURITY DEFINER and executable by authenticated but not anon. Project health is ACTIVE_HEALTHY. No order, stock, or patient rows were read or changed for this rollout. Signed-in end-to-end workflow behavior was not tested because that would require pilot access and business data.

## Local verification

After fast-forwarding to main commit `7929ead`, the disposable PostgreSQL suite applied all 27 migrations and reported 289 PASS lines, including synthetic SQL, metadata, and simultaneous-confirmation checks. The rollback-only dry run reported 280 passed / 0 failed in `psql -f`, `psql -c`, and `psql -1 -f`; an injected `division by zero` left the local staging fingerprint and counts unchanged. `bun test src/lib` reported 308 pass / 0 fail; strict TypeScript, local build, and focused non-formatting ESLint passed. These checks are local synthetic evidence, not a guarantee of live-stock freshness or fraud-proof operation.
