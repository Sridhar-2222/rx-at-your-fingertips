# Business Operating Network (BON)

Independent Next.js application on `bon/platform-foundation`, inside `bon/`.
The existing Rx Fingertip application, root scripts, Supabase project, Lovable
configuration and `main` branch are unchanged by this implementation.
Do **not** merge this branch into the live healthcare branch. A later extraction
can copy `bon/` into a dedicated repository without healthcare source or history.

## Current delivery

| Area                                                   | Implemented in this foundation                                                                             | Remaining                                                                    |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Businesses                                             | Registration, business selection, industry setting, tenant membership                                      | Hosted BON database provisioning                                             |
| Authentication                                         | Server-side Supabase sign-up/sign-in, email confirmation endpoint, cookie refresh, sign-out                | Real hosted account/SMTP acceptance test, password recovery, MFA             |
| Staff                                                  | Six roles, owner-controlled membership, departments, remove access                                         | Email invitations, ownership transfer, custom permissions                    |
| CRM                                                    | Customer/supplier register, validated entry, tenant-scoped lists/search and audited editing                | Archive, CRM pipeline and activities                                         |
| Sales/purchases                                        | Draft quotations, sales and purchase orders with contact links and manually entered totals                 | Line items, taxes, issue/accept workflow, invoices, accounting/stock posting |
| Inventory                                              | Products, warehouses, atomic receipts/issues, balances, immutable movements, retry keys, nonnegative stock | Reservations, transfers, cost valuation, import, industry fields             |
| Expenses                                               | Manual expense register; finance-only access and totals                                                    | Approvals and posted accounting entries                                      |
| Customer Vault                                         | Private business document upload, optional customer link, 60-second download links                         | Customer login/sharing, retention/deletion, orphan-file reconciliation       |
| Dashboard                                              | Database aggregates; finance totals hidden from other roles                                                | Advanced analytics                                                           |
| Industry configuration                                 | All 12 approved industries and their planned specialist workflows                                          | Specialist workflows are visibly pending                                     |
| Accounting/GST, HR/payroll, B2B, WhatsApp, AI/OCR, n8n | Explicit pending-module screen                                                                             | Not implemented or connected                                                 |

Orders remain drafts; they never claim to be invoices or affect stock or money.
GSTIN receives a format check only. Nothing claims tax or payroll compliance.
The Vault is currently for business members; linking a customer does not grant
that customer access. No messages, AI calls or external automations are sent.

## Run

Requires Node 24 and npm. From `bon/`:

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Without configuration, `/demo` is a deliberately
synthetic, interactive sample. It stores changes in memory only. Private pages
remain unavailable; no silent guest or test accounts are created.

Create a **separate BON Supabase project**, then copy `.env.example` to
`.env.local` and set `BON_SUPABASE_URL`, `BON_SUPABASE_PUBLISHABLE_KEY` and the
exact `BON_APP_ORIGIN`. These are runtime server variables; no service-role key
is required. Known healthcare project URLs and secret/service-role keys are
rejected. The private helper schema `bon_private` must not be exposed in the
Data API. The `public` schema must be exposed. Table/function grants are explicit.

Apply only `bon/supabase/migrations/` to the new project. Never link the BON
directory to the healthcare project and never run its parent migrations here.
For Docker-equipped local development, the pinned Supabase CLI can start a local
stack with `npx supabase start`; discover DB/migration flags with `--help` first.
CLI 3 targets local by default; hosted commands use explicit remote targeting.
This session has not run a Docker-based Supabase stack or applied hosted SQL.

For hosted Auth, set the site URL and allowlisted redirect to the BON origin.
Enable email confirmations, a 12-character minimum password, provider rate limits
and appropriate SMTP delivery. Keep anonymous sign-ins off. Confirmation email
templates should use `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
The generated local configuration uses the local mail catcher without required
confirmation for development; do not copy that choice into production.

## Security design

- Every server operation revalidates the caller with `auth.getUser()`, then
  checks their live business membership. Database RLS independently enforces
  tenant and action permissions; client-supplied business IDs are untrusted.
- Membership lives in PostgreSQL. Editable user metadata grants no authority.
  Anonymous Auth users are excluded even if their DB role is `authenticated`.
- `owner` and `admin`: core operations and staff; `manager`: CRM, sales and
  inventory; `accountant`: finance; `staff`: CRM and sales; `viewer`: read.
  Finance records/totals and audit records have additional read restrictions.
  All members can read shared CRM, inventory, order and Vault records.
- Staff changes lock the business, preserve its owner and audit access changes.
  Only owners can add or change admins. Revoked membership stops future access
  immediately; an already issued download URL remains usable for up to 60 seconds.
- Privileged functions live in a non-exposed schema, check the caller and fix
  their search path. PUBLIC and anon execution are revoked. Public wrappers run
  with caller privileges. No service-role or secret-key bypass is used.
- Stock updates and movements commit atomically. Balance row locks prevent
  concurrent lost updates; a request lock serializes retries. Reusing a request
  with changed content fails. Negative stock and excessive precision fail.
- Financial values use integer paise. Draft totals are never treated as revenue.
- Lists use ordered, bounded pagination with exact counts. Dashboard totals are
  computed in SQL, not from a possibly truncated page.
- Vault files are immutable, limited to 10 MB, with PDF/JPEG/PNG signature checks,
  private bucket rules, business/document paths and short signed download URLs.
  File signatures do not replace malware scanning; add scanning before broad
  public intake. A failed metadata response is reconciled before declaring failure;
  protected orphan files are retained rather than risking deletion of a committed file.
- JSON request sizes are bounded and mutations enforce same-origin requests.
  Session cookies are HTTP-only, SameSite Lax and secure in production. Pages
  and API responses are private/no-store. A temporary Auth outage retains the
  session and shows an error instead of creating or switching accounts.

## Verification

```sh
npm run check
npx playwright install chromium
npm run test:e2e
npm audit
```

The unit/database suite applies the migration to disposable PGlite PostgreSQL,
with minimal **test-only** Auth/Storage schema stubs. It tests tenant isolation,
roles, member revocation, anonymous access, cross-tenant foreign keys, stock
retries/rollback, private-file policies and SQL security properties. These are
not substitutes for hosted Supabase Auth and Storage integration tests.

Browser tests exercise the production standalone Node server: sample navigation
and contact creation, mobile layout, unavailable private routes and API origin
rejection. They do not claim real signed-in production journeys are verified.

When the browser CDN cannot be used, `node scripts/prepare-test-browser.mjs`
extracts the pinned optional test browser from npm and prints the test command.
Use `FONTCONFIG_PATH=/etc/fonts` on this managed Linux environment. The packaged
browser is a test dependency only and is not included in the runtime image.

## Separate deployment

`npm run build && npm start` runs the standalone server, copying its static assets.
`Dockerfile`, `deploy/compose.yaml` and `deploy/nginx.conf` prepare an independent
BON deployment on loopback port 3100 behind a new HTTPS virtual host. Replace
the example hostname and certificate paths and set `BON_APP_ORIGIN` to that exact
HTTPS origin. Keep caches off for authenticated pages and never reuse the Rx
hostname, database or system service. The Docker image/compose/nginx templates
have not been executed in this session (no Docker engine is installed).

No public BON deployment exists yet. Next operational step: select the Supabase
organization, confirm any quoted hosting/project cost, create an independent
database, apply this tested migration there, configure Auth/Storage and verify two
real users in two businesses before inviting real customers.

Customer and product editing uses column-specific UPDATE grants, tenant/role RLS, audit triggers and version checks to reject stale saves. No stock quantity or financial history is editable through these forms. This follow-up migration remains local-only until a separate BON database is available.

## Business page and catalogue increment — 5 November 2026

Added owner/admin-editable private business profile drafts (name, introduction,
location, telephone and opening hours), with an in-app preview. Members can read
only their own business drafts. The separate product/service catalogue stores
names, descriptions and prices; it does not affect inventory. Catalogue entries
are currently add-only. Both modules use caller-session access and database RLS;
profile updates are audited, and tenant identity fields cannot be edited.

The sample workspace now includes a business-page editor using temporary made-up
information. Public publication, QR links, catalogue photos/videos and enquiries
remain pending. This increment requires the new BON-only migration; it has not
been applied to a hosted database. No real customer records were used.

## Shared app and role homes — 6 November 2026

One BON app now presents industry-specific priorities for all 12 approved
business types and task homes for its six existing roles: owner, admin, manager,
accountant, staff and viewer. The sidebar and page access check share the same
module visibility rules; API authorization and database RLS still enforce access.
Business type changes task priorities only, never permissions or data ownership.

`/demo/workspaces` lets the owner explore industries and roles using synthetic
content, without changing any real membership. Sample task links open the matching
existing sample section. Specialist operations and automatic exception/evening
reviews remain explicitly pending. Auditor/customer portals, branch-level and
finer department permissions still require implementation; viewer is not presented
as an implemented auditor role. These source changes are not a live deployment.
