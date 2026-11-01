# Distributor-to-chemist ordering and stock-sharing safeguards

This document describes the enhancement to the existing Rx Fingertip pilot. It does not create a replacement app, change the pilot's authentication approach, or alter billing, ledger, returns, or receipt calculations.

## Sharing and freshness contract

Each active distributor–chemist trade link has its own visibility choice: **Hidden** (the default), **Availability only**, or **Exact reported quantity**. Only distributor owners/admins can change it. An inactive link is hidden. Availability-only responses contain an availability state but no exact count; exact reported quantity is returned only for an explicitly opted-in link. Chemists use the allowlisted stock-search RPC rather than querying the source stock/import tables.

Displayed stock is reported/app-tracked snapshot data, not a real-time feed and not a promise that goods remain available. The app warns that outside sales, transfers, damage, returns, and other off-app movement are not reflected until another import. Distributors should confirm stock before fulfillment.

The configurable policy in `src/lib/stock-freshness.ts` has conservative defaults:

- **Fresh:** reported within 12 hours.
- **Needs update:** more than 12 hours and no more than 24 hours old.
- **Stale:** older than 24 hours, missing/invalid, or more than five minutes in the future (clock-skew guard).

The helper accepts an alternate policy and the exported defaults can be changed for a deployment. These categories are UI guidance only; they do not verify stock or establish a guaranteed feed.

## Order and confidentiality behavior

Free-text lines remain available and are manual requests unless an exact normalized product match is explicitly linked to shared inventory. Catalogue-linked lines are not reserved at submission. The audited confirmation RPC performs the stock check and reservation atomically; cancellation releases unbilled reservations; receipt consumes only quantities reported as received and releases the remainder. Imports that would violate active reservations are rejected. Repeated request IDs are idempotent, and duplicate inventory lines are rejected.

Stock-discovery privacy is separate from order-party access. The intended scope preserves existing order-line access for members of either order party, including distributor-entered rate, GST, batch, expiry, and pre-bill totals. Direct reads remain constrained by the existing `order_items_read_parties` RLS policy; the bounded party RPC also verifies membership and order-party scope. These fields are not included in stock-search results.

Upstream migration `20261101045659_order_item_prebill_privacy` was followed by the owner-approved compensation `20261101072021_restore_order_party_item_access`, applied to the existing Supabase project and recorded in the production ledger as version `20261101072021`. It restores party-level order-line access, including distributor-entered rate, GST, batch, expiry, and pre-bill totals, under the existing `order_items_read_parties` RLS policy and bounded party RPC. Stock discovery remains separate and does not expose these fields.

## Defense in depth and residual risk

Controls are layered: hidden-by-default per-link settings; tenant, membership, business-type, and active-link checks in allowlisted RPCs; narrow table/column grants and RLS; validated inputs and bounded order-ID lists; stable inventory locking and atomic server-side transitions; import/reservation conflict checks; idempotency and duplicate-line rejection; limited audit metadata; and local synthetic tests.

These controls reduce risk but do not make the system 100% secure or fraud-proof. Imported quantities can become inaccurate through off-app activity, distributor mistakes, compromised accounts, or unauthorized insiders. A chemist cannot be made to forget or erase values already viewed or copied after a distributor changes sharing. True real-time availability requires an approved ERP/POS integration and reconciliation. Users should treat the displayed timestamp and availability as a reported snapshot and confirm before fulfillment.

## Rollout safeguards

The applied compensation changes grants/functions only and did not update or delete business rows. Post-apply metadata verification confirms RLS is enabled, the SELECT policy remains party-scoped, authenticated has SELECT but no direct writes, anon has no SELECT, and both party RPCs remain SECURITY DEFINER with execute granted to authenticated but not anon. Signed-in live workflow testing was not performed. Do not run the live pilot-check script without separate approval: it creates synthetic businesses and append-only test records. Use the localhost-only SQL harness and rollback-only staging dry run for synthetic validation.

## Public bundle check — 1 November 2026

The existing public app served `/assets/orders-78osyWgL.js` with HTTP 200 (58,186 bytes). The bundle contains the stock-search RPC marker `list_distributor_stock_for_chemist`, per-link visibility markers (`set_distributor_stock_visibility`, `visibility_mode`, `shareAvailability`, `shareExact`, `shareHidden`), plus freshness/manual-order markers. Anonymous navigation to `/orders` redirected to the existing `/auth?next=%2Forders` gate. This confirms the public bundle contains the interface code; it does not verify signed-in live workflow behavior. No sign-in, business data read or app mutation was performed during this check.
