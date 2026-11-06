# Service register pilot — 6 November 2026

Baseline: `130c4d77f4a87666c47652b26338ffcd46dadc95`. GitHub main and the existing Lovable editor matched. The published chemist page showed an older observation form.

This is a source inventory and one implementation pilot, not a completed live audit. Existing detailed area audits remain in this folder.

| Department | Reach menus | Feature pages |
|---|---:|---:|
| chemist | 9 | 38 |
| distributor | 2 | 4 |
| hospital | 3 | 4 |
| clinic | 1 | 4 |
| patient | 9 | 6 |

Inventoried 50 route templates. Parameterised routes represent multiple pages. Live pages inspected: landing and chemist catalogue. New status panel: one pilot operational page, Product Photos. Not deployed.

## Route inventory

| Route | Source |
|---|---|
| `/announcements` | `src/routes/_authenticated/announcements.tsx` |
| `/business-analytics` | `src/routes/_authenticated/business-analytics.tsx` |
| `/directory-admin` | `src/routes/_authenticated/directory-admin.tsx` |
| `/feature/$role/$id` | `src/routes/_authenticated/feature.$role.$id.tsx` |
| `/features` | `src/routes/_authenticated/features.tsx` |
| `/improvement-register` | `src/routes/_authenticated/improvement-register.tsx` |
| `/my-health` | `src/routes/_authenticated/my-health.tsx` |
| `/my-medicines` | `src/routes/_authenticated/my-medicines.tsx` |
| `/my-shops` | `src/routes/_authenticated/my-shops.tsx` |
| `/orders` | `src/routes/_authenticated/orders.tsx` |
| `/patient-orders` | `src/routes/_authenticated/patient-orders.tsx` |
| `/pharmacy` | `src/routes/_authenticated/pharmacy.tsx` |
| `/purchase-invoice` | `src/routes/_authenticated/purchase-invoice.tsx` |
| `/reach/$area` | `src/routes/_authenticated/reach.$area.tsx` |
| `/` | `src/routes/_authenticated/route.tsx` |
| `/rx-reading` | `src/routes/_authenticated/rx-reading.tsx` |
| `/sales-bill` | `src/routes/_authenticated/sales-bill.tsx` |
| `/share-receive` | `src/routes/_authenticated/share-receive.tsx` |
| `/shop-poster` | `src/routes/_authenticated/shop-poster.tsx` |
| `/shop-stock` | `src/routes/_authenticated/shop-stock.tsx` |
| `/shortages` | `src/routes/_authenticated/shortages.tsx` |
| `/special-drugs` | `src/routes/_authenticated/special-drugs.tsx` |
| `/stock-book` | `src/routes/_authenticated/stock-book.tsx` |
| `/stock-import` | `src/routes/_authenticated/stock-import.tsx` |
| `/stock-moves` | `src/routes/_authenticated/stock-moves.tsx` |
| `/stock-records` | `src/routes/_authenticated/stock-records.tsx` |
| `/stock-report` | `src/routes/_authenticated/stock-report.tsx` |
| `/stock-review` | `src/routes/_authenticated/stock-review.tsx` |
| `/welcome` | `src/routes/_authenticated/welcome.tsx` |
| `/whatsapp-link` | `src/routes/_authenticated/whatsapp-link.tsx` |
| `/about` | `src/routes/about.tsx` |
| `/auth` | `src/routes/auth.tsx` |
| `/contact` | `src/routes/contact.tsx` |
| `/dashboards/$role` | `src/routes/dashboards.$role.tsx` |
| `/dashboards/` | `src/routes/dashboards.index.tsx` |
| `/delete-account` | `src/routes/delete-account.tsx` |
| `/demo/$role` | `src/routes/demo.$role.tsx` |
| `/demo/` | `src/routes/demo.index.tsx` |
| `/directory` | `src/routes/directory.tsx` |
| `/doctors` | `src/routes/doctors.tsx` |
| `/` | `src/routes/index.tsx` |
| `/join/$code` | `src/routes/join.$code.tsx` |
| `/learn` | `src/routes/learn.tsx` |
| `/privacy` | `src/routes/privacy.tsx` |
| `/reset-password` | `src/routes/reset-password.tsx` |
| `/roles/$role` | `src/routes/roles.$role.tsx` |
| `/stock/checklist` | `src/routes/stock.checklist.tsx` |
| `/stock/` | `src/routes/stock.index.tsx` |
| `/stock/status` | `src/routes/stock.status.tsx` |
| `/terms` | `src/routes/terms.tsx` |

## Feature inventory

| Department | Feature | Existing destination |
|---|---|---|
| chemist | Patient pre-orders | /patient-orders |
| chemist | Prescription reading | /rx-reading |
| chemist | Doctors & hospitals | /doctors |
| chemist | Add new patient | Pending implementation |
| chemist | Patient history | Pending implementation |
| chemist | Medicine reminders | Pending implementation |
| chemist | Patient follow-up | Pending implementation |
| chemist | WhatsApp to patients | Pending implementation |
| chemist | Rx medicine matching | Pending implementation |
| chemist | Shortage list | /shortages |
| chemist | Orders to distributors | /orders |
| chemist | Stockist directory | Pending implementation |
| chemist | WhatsApp to stockists | Pending implementation |
| chemist | Daily stock book | /stock-book |
| chemist | Product photos | /shop-stock |
| chemist | Stock records & expiry | /stock-records |
| chemist | Special-drug records | /special-drugs |
| chemist | Handwritten sales bill | /sales-bill |
| chemist | GST sales invoice | Pending implementation |
| chemist | Customer details | Pending implementation |
| chemist | Print & share invoice | Pending implementation |
| chemist | Purchase invoice | /purchase-invoice |
| chemist | Distributor bills | /orders |
| chemist | Returns to distributor | /orders |
| chemist | Purchase & sales | /stock-moves |
| chemist | Stored prescriptions | /rx-reading |
| chemist | My personal vault | /my-health |
| chemist | Learning videos | /learn |
| chemist | Business documents | Pending implementation |
| chemist | Daily stock book | /stock-book |
| chemist | Stock review | /stock-review |
| chemist | Date-range report | /stock-report |
| chemist | Expiry list | /stock-records |
| chemist | Fast-moving medicines | Pending implementation |
| chemist | Profit & margin report | Pending implementation |
| chemist | Download reports | Pending implementation |
| chemist | Bills & dues ledger | /orders |
| chemist | Expenses & profit | Pending implementation |
| distributor | Orders & bills | /orders |
| distributor | Upload stock file | /stock-import |
| distributor | My personal vault | /my-health |
| distributor | Learning videos | /learn |
| hospital | Hospital profile | /doctors |
| hospital | Hospital list | /directory |
| hospital | My personal vault | /my-health |
| hospital | Learning videos | /learn |
| clinic | My doctor profile | /doctors |
| clinic | Hospital list | /directory |
| clinic | My personal vault | /my-health |
| clinic | Learning videos | /learn |
| patient | My medicines | /my-health |
| patient | My chemist shops | /my-shops |
| patient | My medicines card | /my-medicines |
| patient | Find a doctor | /doctors |
| patient | Hospital list | /directory |
| patient | Learning videos | /learn |

## Changes

Product Photos retains its working interface and adds purpose, ten control/workflow groups, dependencies, pending tasks, separate agent/owner/provider responsibilities, and explicit evidence limits.
Private observation fixes: complete counted reads instead of a 500-row cap, current-author page editing, account-scoped register caching, metadata restored on page selection, private-save confirmation, save-error feedback, input limits and URL token stripping. Additional existing service routes can display observations.

## Validation

537 unit tests passed; TypeScript and production build passed. Four new tests cover URL privacy, rejected routes/states, blank observations and database field limits. Live read-only inspection confirmed the table, RLS policies, immutable-author and timestamp triggers, and one platform-owner entry. This does not establish behavioral isolation.

## Remaining work and blockers

- Authorised test chemist and unrelated account sessions are needed to test save, reload, central-register retrieval and denied access through the app. No existing session was available in the test browser.
- Product Photos front/back upload, confirm, refresh/reopen, failed-save recovery and mobile acceptance remain pending.
- New panel detailed capability copy is English; complete Telugu review remains pending.
- Extend the full status panel to other services only after pilot acceptance. Central register still needs all service pending tasks, separate problem/change fields and testing history.
- Existing migration ordering needs reconciliation: owner-observation hardening `20261106113614` sorts before table creation `20261106150000`. No migration or production schema changed here.
- Review, merge and publish to the existing Lovable URL after acceptance. No production publication performed.

No business workflow, authentication scheme, existing records or provider configuration was changed. Discard the branch before merge, or revert its commit and republish to roll back.
