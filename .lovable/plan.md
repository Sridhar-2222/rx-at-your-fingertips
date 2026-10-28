# Plan: Rx Fingertip as the single app, Mega Pharmacy pilot

Status: audit and plan only. No code, database, or publish changes.

## Audit: what exists today

**Backend connection**
- Linked to your existing Supabase project, ref `fsftbvchnifshndssowe`. No Lovable Cloud. Secret values are not shown here.
- The project has no migration files of its own. Existing tables were created outside this app.
- No storage buckets exist, so there is nowhere to keep photos yet.
- Server secrets present by name: AI key, WhatsApp keys, Supabase keys.

**Existing tables (empty at last check, unchanged)**
- `businesses`, `business_members` (roles owner/admin/...), `distributor_chemist_links`
- `master_products`, `distributor_stock`, `stock_uploads`
- `orders`, `order_items`, `bills`
- `audit_logs`, WhatsApp inbox/status/queue tables, `telangana_healthcare_directory`
- Access rules exist: members see only their own business; chemists order only from linked distributors; bills can be read but not written from the app.
- Missing for this plan: shop stock entries, photo records, weekly checks, returns, ledger/payments, a staff role per shop.

**App code**
| Area | State |
|---|---|
| Landing page, 5 role pages, About/Contact/Privacy/Terms | Implemented, information only |
| English/Telugu toggle | Implemented; English is the default, not Telugu |
| Pharmacy Stock pages (/stock, status, checklist) | Placeholder, fixed text |
| Six role dashboards (/dashboards) | Placeholder, fixed text |
| Sign-in, profiles, role pick | Not built; no sign-in page and no protected area |
| Any screen reading or writing the database | None |
| Photo reading, stock entry, ordering, billing, returns, ledger | Not built |

No chemist or distributor feature is working yet. Everything visible is a preview.

## Prioritised milestones (each needs your sign-off)

**M1. First safe milestone: Telugu-first sign-in and Mega Pharmacy set-up**
- Make Telugu the default language, with the choice remembered.
- Email sign-in for the pilot (phone OTP later, once an SMS provider exists).
- Signed-in area only; Mega Pharmacy as one `businesses` row, staff added through `business_members` with roles owner / admin / staff.
- Done when: two test logins show only Mega's space, and someone outside Mega sees nothing.

**M1 build steps (approved next)**
1. Add Milestone 1 to the roadmap, then make Telugu the default language, saved on the device.
2. Sign-in page in Telugu and English: email and password, sign up, forgot password and a reset-password page. The header shows whether you are signed in and has a sign-out button.
3. A signed-in area with a "My pharmacy" page. Before you're added to a pharmacy it shows "Waiting for Mega Pharmacy admin".
4. Additive database change, with your approval at the approval card: a `profiles` table (name, phone, preferred language; each person sees and edits only their own). Create Mega Pharmacy as one `businesses` row (kind 'chemist'), using the existing `business_members` for owner/admin/staff. Add a narrow rule so an owner or admin can add and remove staff. Existing rows are not touched.
5. Owner/admin "Staff" page: add a person who already signed up by email, change their role, or remove them. Every change is written to the existing `audit_logs`.
6. Tests: a direct request from a non-member returns no Mega rows; staff cannot add members; an admin can. Also a browser test with two real test logins.
- Sai Stock, AI in the Racks and their databases are not touched.
- I need the first owner's email, so I can make that account Mega's owner after they sign up.

**M2. Shop stock entry with photos (no AI yet)**
- New table `shop_stock_entries`: shop, bin, product name, company, pack, batch, expiry, MRP, qty, front/back photo, review status (draft / needs checking / verified), entered by, verified by.
- Private photo bucket per shop; photos open only through short-lived links.
- Phone screens: Add stock (camera, front photo required), List, Detail, Needs checking.
- No deletes; mistakes are marked void.

**M3. Photo reading with human verification**
- Server reads the photo with the AI service and pre-fills brand, batch, expiry, MRP, each marked "suggested".
- Staff must confirm or correct every field before it counts as stock. Nothing is saved as verified automatically.
- If reading fails, the entry stays "needs checking"; no made-up values.

**M4. Weekly stock checks**
- Weekly check list per bin; staff count and mark matched / short / extra / expired soon.
- Expiry report (30/60/90 days).

**M5. Shortage to distributor order**
- Short items become a draft order; staff pick a linked distributor and send it using the existing `orders` / `order_items` tables.
- Distributor sees the order, confirms or marks short supply.

**M6. Invoice, returns and ledger**
- Distributor bill uses existing `bills`; new tables for bill lines, returns (expiry/damage/wrong item) and payments.
- Ledger per party: bills minus returns minus payments, from saved rows only.

**M7. Pilot and cut-over for Mega**
- Real staff test on phones; shop-isolation checks with direct requests; then Mega stops using AppSheet. AppSheet is paused, not deleted.

## Blockers needing you
1. Approval of new tables and the photo bucket (M1 role set-up, M2 onward).
2. Sign-in choice: email for pilot is assumed; phone OTP needs an SMS provider.
3. Real Mega Pharmacy staff emails and who is owner/admin.
4. Approval to use the AI service on medicine photos, and the model's cost per photo.
5. GST rules for bills and returns (rate+GST vs MRP-inclusive) from your accountant.
6. Old Sai Stock data: an owner export if Mega's past records should come across.

## Technical details
- New tables get RLS using the existing `is_business_member` / `is_business_admin` helpers; migrations are additive only.
- Server work via TanStack server functions with `requireSupabaseAuth`; add the client bearer middleware to `src/start.ts` (currently missing).
- Protected pages under `_authenticated/`; feature statuses in content files switch to "working" only after access tests pass.
- Tests per rule: tenant isolation, required fields cause "needs checking", ledger totals, no auto-verify of AI fields.
