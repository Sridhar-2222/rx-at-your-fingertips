# Universal Business & Customer accounting — steps 4–5

## Existing accounting to reuse
- Customer Vault already has business books, ledger accounts, parties, invoices/items, payments, private bill files, balanced journal posting/reversals, account totals, account ledgers and party balances.
- Existing payments belong to one invoice and cannot exceed its due amount. Allocations, unallocated advances, returns, dated openings, named bank accounts, customer-account links and reminder history need additive extensions.
- Existing accounting reads are member-only. Customer access will be narrowly scoped to their own actively linked customer account, never the whole book.
- Preserve the four copied Vault calculation files unchanged; reuse their money parsing, item taxable/tax calculations, journal conventions and report calculations.

## What to build
### Bills
- Sell, Buy, Return and bill list; cash/credit, optional due date, line percentage/rupee discounts, bill discount and round-off, calculated to the paisa.
- One large review screen for typed, spoken or purchase-photo suggestions. Staff save drafts; owner/admin confirm posting. Drafts never change balances.
- Reuse saved bill photos, free Gemma and phone-app pasted replies. **Purchase photos only**: the existing consent rule excludes sales photos from AI reading; sale bills can be entered manually or by voice.
- Partial quantity returns reference the original posted line and its actual discount/tax; cumulative returns cannot exceed sold/purchased quantities.

### Khata / Payments and Suppliers
- Money in/out, customers, cash/bank, dues/reminders and reports; suppliers get list/add/pay/statement.
- Many payments per bill, one payment allocated across same-party bills, unallocated advances and later allocation; separate customer and supplier balances for a party that serves both roles.
- Dated opening balances set once, then corrected through void/replacement; one Cash account and named bank/UPI accounts; own-account transfers never count as income/expense.
- Reports by party, dates/month/category, cash/bank books and owes/owed lists. Every figure opens the exact contributing entries, including its opening row.
- Reminders for posted, non-voided bills with positive outstanding and due/promised dates; confirmed amount, manual WhatsApp handoff and audited handoff record. Opening WhatsApp is not proof of delivery.

### Customer app
- Each actively joined business exposes only that customer's bills, receipts, returns, outstanding, dates and reconciled statement.
- Business-added parties can be linked later through an explicit verified customer selection; never auto-match identities from a name or phone.
- Customer-supplied name/phone remains visible only during the active link; supplier and cash/bank data stays private to business members.

### Simple controls and reliability
- Bilingual labels, large number-pad fields, searchable party selection with browser voice, at most six big function buttons per screen and BackHome throughout.
- Browser speech uses strict English/Telugu parsing; unknown party/account/details remain empty. Optional spoken guidance is remembered on the phone and cancelled before listening.
- Stable per-business UUIDs on saves/retries; conflicting reuse refused. Duplicate bill numbers blocked among non-voided bills; payment/photo duplicates shown with the existing entry and explicit Save anyway.
- Append-only posting and corrections: reason-required void/reversal with linked replacement, actor/time history and id-only audit events. Allocation release/reapplication must preserve advances and prevent negative outstanding.
- Missing new functions show “Not set up yet” in both languages, with no fallback to unsafe existing writes.

## Technical and release approach
- Extend `customer_vault` only. Keep existing invoice/journal tables as the accounting source; add only allocation, return, party/link, opening, correction/idempotency and reminder metadata that existing tables lack.
- Checked SECURITY DEFINER functions authenticate with auth.uid(), validate same-business/party/account references, lock affected rows for posting/allocations/returns, and audit ids only. Members read via SELECT-only RLS; active customers read only their own posted accounting data; anon has no access.
- Keep existing GST and book reports consistent with the new posting/reversal entries. New wrappers calculate totals database-side and reuse existing journal posting instead of creating a parallel ledger.
- **No live SQL or publication.** The available migration tool executes against live and has no offline mode; project rules also prohibit hand-writing files under `supabase/migrations`. Prepare versioned SQL under `supabase/pending/`, list that staged path explicitly in `pending-migrations.txt`, and document promotion through the migration tool after separate owner authorization. Run staged SQL only against throwaway local Postgres, extending the local test runner to include pending files. This avoids a live change or violating migration-file ownership.
- Write rollback SQL in `supabase/backups/` that disables new access safely without deleting financial records. Add dated notes to both AGENTS files, including the new helpers/functions to port back to the Vault repo.

## Verification
- Add `supabase/tests/99l_khata_accounts.sql`: isolation, staff/admin/anon, exact calculations, allocations/advance, both kinds of return, opening/transfer, void/replacement, retries/duplicate numbers, reminders at zero and draft exclusion; run via `scripts/local-db-test.sh` on local synthetic data only.
- Add schema-specific grant checks alongside the existing `50_core_grants.sql` run, which currently inspects public only.
- Bun tests cover reused calculation extensions, strict English/Telugu voice parsing, duplicates, reminders and equality of all drill-down sums.
- Acceptance for customer and supplier: ₹1,000 opening; 10 × ₹120 less 5% plus 12% = ₹1,276.80; payments ₹500 + ₹300 leave ₹476.80; one-unit return ₹127.68 leaves ₹349.12 and party balance ₹1,349.12; final ₹349.12 clears the reminder and leaves only ₹1,000 opening. Cash ₹2,000 opening becomes ₹2,500; bank becomes ₹300 before the last receipt.
- Inspect automatic production-check results, run relevant/full Bun tests, and drive synthetic desktop/phone EN/TE flows, including missing setup, review/post/readback and customer isolation. Real external-auth/live accounts and physical-phone speech/WhatsApp remain explicitly unverified.
