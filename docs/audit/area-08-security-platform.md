# Area 08 audit — Authentication, permissions, database, owner register, and integrations

**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Audit date:** 2026-11-06  
**Scope:** Authentication, permissions, database/RLS and migrations, owner observation/improvement register, and integrations.  
**Evidence rule:** A component rendering, a successful build, or a pure unit test is not treated as live end-to-end success. Production classifications require a live database/provider test or explicit deployment evidence.

## Executive result

The application has a coherent client-side authentication flow, a shared authenticated route boundary, Supabase RLS/RPC-oriented data access, and a newly added persistent owner observation register. The audited code compiles and the targeted pure tests pass. The database migration and policies are present in the repository, and `supabase/tests/pending-migrations.txt` is empty, but the repository test documentation says the SQL suite runs against a disposable local Postgres and does not prove production publication. There is no evidence in this worktree of a live Supabase query, real account sign-in, RLS isolation test against the deployed project, or successful Edge Function/provider call. Therefore the main security and integration services are **partial / pending live verification**, not “verified working” in production.

## Scope and evidence inspected

Inspected `AGENTS.md`, `supabase/AGENTS.md`, the requested files (`src/routes/auth.tsx`, `src/routes/_authenticated/route.tsx`, `src/components/site-shell.tsx`, `src/lib/session-check.ts`, `src/lib/owner-observations.ts`, `src/lib/improvement-register.ts`), related UI and hooks, `src/routeTree.gen.ts`, Supabase client/types, the owner-observation migration, pilot-access Edge Function references, relevant SQL tests, route files, migrations, and package scripts.

Checks run without modifying application code:

- `bun test src/lib/session-check.test.ts src/lib/owner-observations.test.ts src/lib/auth-content.test.ts src/lib/pilot-session.test.ts src/lib/pilot-sharing.test.ts`: **43 passed, 0 failed**.
- `bun run typecheck`: **passed**.
- `bun run build`: **passed**; route bundles include `/auth`, authenticated pages, `/improvement-register`, `/whatsapp-link`, and Gemma API routes.
- Repository status was clean apart from the pre-existing untracked `docs/audit/` directory used for this audit.
- `supabase/tests/README.md` explicitly states that SQL tests apply migrations to throwaway local Postgres and never touch the real Supabase project. `supabase/tests/pending-migrations.txt` is empty, but that is repository ledger state, not independent proof of deployment.

## Routes and user-visible workflows

### Public authentication and entry

- `/auth` (`src/routes/auth.tsx`) is the sign-in entry. It supports email/password sign-in, email signup with `emailRedirectTo`, password reset to `/reset-password`, pilot numeric code entry, optional device/test-account entry when `VITE_PILOT_DEVICE_ACCESS` is enabled, role selection, chemist shop selection (`33`, `mega`, or other), and an access-request disclosure form.
- `/auth?next=<path>` is created by the authenticated route guard. `safeNext` is applied during search validation, and the UI shows a “private data” prompt before returning to the allowlisted destination.
- The pilot code workflow calls the Supabase Edge Function `pilot-access` and then calls `supabase.auth.setSession` with returned access and refresh tokens. A 503 is retried once; 429/401/provider errors map to user-facing messages.
- “Ask for pilot access” submits `request_pilot_access` through an RPC. The UI validates role/name/phone/city/referral limits. The code and content explicitly state that the request only records a request; the owner must review it and manually issue/send a code.
- `/reset-password` exists as a public route, but this audit did not find a live password-reset completion test.
- Public demo routes (`/demo`, `/demo/$role`) use synthetic data and do not touch real Supabase records, per repository guidance.

### Authenticated route boundary

`src/routes/_authenticated/route.tsx` defines the parent route `/ _authenticated` and protects all child routes with `beforeLoad`. The route calls `checkSavedSignIn()`:

- `allow` opens the requested private route.
- `signin` redirects to `/auth?next=<pathname>`.
- `offline` throws a specific error and renders a “keep saved sign-in / Try again” UI rather than treating network failure as sign-out.

The generated route tree places these child routes under this guard: `/announcements`, `/business-analytics`, `/directory-admin`, `/features`, `/improvement-register`, `/my-health`, `/my-medicines`, `/my-shops`, `/orders`, `/patient-orders`, `/pharmacy`, `/purchase-invoice`, `/rx-reading`, `/sales-bill`, `/share-receive`, `/shop-poster`, `/shop-stock`, `/shortages`, `/special-drugs`, `/stock-book`, `/stock-import`, `/stock-moves`, `/stock-records`, `/stock-report`, `/stock-review`, `/welcome`, `/whatsapp-link`, `/reach/$area`, and `/feature/$role/$id`.

This proves route wiring and intended client-side gating. It does **not** prove that direct API/table access is blocked; that depends on deployed Supabase grants/RLS/RPC implementations.

### Shared shell controls

`SiteShell` wraps the application and renders:

- `AccountButton`: signed-out link to `/auth`; signed-in owner module switch, shop inbox bell, `/pharmacy` link on larger screens, and local sign-out.
- Sign-out clears React Query cache, clears remembered pilot shop state, calls `supabase.auth.signOut({ scope: "local" })`, and navigates to `/`.
- Device-only pilot accounts receive a confirmation warning because sign-out ends that account’s recoverability; shared pilot shops are deliberately local-sign-out only so other phones are not globally logged out.
- Footer “More” links to core signed-in screens and `/improvement-register`.
- `OwnerObservations`, `PagePending`, and signed-in sharing are mounted once below the main content. Owner observation visibility is pathname-allowlisted, not globally shown on every page.

### Owner observation and improvement workflows

There are two related storage paths:

1. **Guest observations:** `OwnerObservations` uses browser `localStorage` under a guest namespace. `owner-observations.ts` strips query strings/fragments, allowlists task/role/feature paths, namespaces account keys, validates stored JSON, enforces a 20,000-character limit, and verifies that writes were not silently discarded. Copy/share handoffs export only entered note text, pathname, and an IST timestamp; they do not export user IDs, query tokens, or fragments. Handoffs open the fixed Lovable project URL or `https://chatgpt.com/`.
2. **Signed-in observations:** the same panel calls `loadImprovementObservations()` and `saveImprovementObservation()` against `public.owner_observations`. `/improvement-register` filters by search/status/priority. Non-owner signed-in users see their rows; owner UI status is obtained from `usePlatformOwner()` via `is_platform_owner()`. Only the owner UI exposes status/developer-response/resolution editing, but database RLS remains the authoritative control.

The persistent register route is `/improvement-register`. Its controls are “Search department or service,” status and priority filters, and owner-only “Save owner update.” The page has loading and retry failure states.

## Service classifications

### Verified working (code/tests/build evidence only; not live production proof)

- **Authentication decision logic:** `gateDecision`, transient-error classification, and pilot start behavior are covered by unit tests. The tests verify that valid saved sessions allow access, network/5xx failures do not cause false sign-out, and missing/rejected sessions ask for sign-in/code.
- **Auth input/content safety helpers:** `safeNext`, role mapping, pilot code normalization, sharing-role/referral validation, and form limits have passing tests.
- **Owner observation local-storage isolation and export hygiene:** passing tests cover account/guest namespace separation, path normalization, denied/silent storage failure, IST formatting, cancellation, and exclusion of sensitive query data from exports.
- **Authenticated route wiring:** generated route tree and build confirm the intended child routes are nested under the client-side `_authenticated` guard.
- **Build/type integrity:** TypeScript and production build pass for the inspected integration surface.

### Partial

- **Email/password auth:** The UI calls Supabase `signInWithPassword`, `signUp`, and `resetPasswordForEmail`, but no live account sign-in, email confirmation, token refresh, or password-reset completion evidence was available. Error handling is implemented; provider configuration and deployed behavior remain unverified.
- **Pilot code/device auth:** The client and `supabase/functions/pilot-access/index.ts` are wired, including token session establishment, role/workspace creation, rate-limit/error handling, and one retry. No deployed Edge Function invocation with a valid/invalid code was executed.
- **Private-route access control:** The route guard is implemented and tested at pure-logic level, but it is client-side (`ssr: false`) and cannot by itself establish API/database authorization. Direct URL and unauthenticated table/RPC tests against the live project are absent.
- **Persistent owner register:** Migration, typed table shape, UI, and client CRUD calls exist. The migration provides authenticated SELECT/INSERT/UPDATE grants with RLS, author-or-platform-owner visibility/update, author-bound inserts, length/status/priority checks, and an updated-at trigger. However, the new migration is not covered by a dedicated SQL behavior test in the inspected `supabase/tests` list, and no live or local SQL run was executed during this audit. The repository’s `pending-migrations.txt` being empty is not sufficient deployment evidence.
- **Platform-owner permissions:** UI ownership is obtained from the `is_platform_owner()` RPC and the table policy calls the same helper. The actual function definition/allow-list was not found in the inspected repository search, so owner identity semantics and deployed authorization cannot be independently confirmed from this worktree.
- **Owner module switching:** `OwnerModuleSwitch` calls `owner_switch_module`, refreshes the session, and rechecks the profile. This is a sensible permission boundary, but no live RPC/RLS result was observed.
- **Supabase data access generally:** The browser client uses persisted sessions, auto-refresh, and a publishable key; many writes intentionally use security-definer RPCs and direct reads use RLS. This is a sound design pattern, while live grants and isolation remain unverified.
- **Local database security suite:** The repository contains broad SQL tests (`50_core_grants.sql`, `security-audit.sql`, domain-specific tests) and an empty pending-migration file, but the documented execution requires local Postgres. No PASS output from a current local database run was captured here, and those tests would still not prove production publication.

### Pending

- Run a current local Postgres migration/RLS suite including the new `20261106150000_owner_observations.sql` migration and add explicit tests for: anon denial; author-only reads; platform-owner reads; author and platform-owner updates; inability to change `created_by`; invalid lengths/status/priority; trigger-maintained `updated_at`; and delete denial (the migration grants no DELETE).
- Confirm the owner-observation migration is applied to the deployed Supabase project, not merely present in the repository/ledger.
- Execute a controlled live smoke test with synthetic accounts: sign-in, sign-out, expired/invalid session, offline retry, `/auth?next=...`, direct unauthenticated route/API access, two-user owner-register isolation, and owner update permissions.
- Verify the deployed `is_platform_owner()` implementation and its allow-list with the application owner/developer; repository search only found references, not a definition.
- Test pilot-access Edge Function deployment, valid/invalid/expired code behavior, rate limits, workspace creation, and device-account limits.
- Test email confirmation and password reset with a real configured mail provider.
- Verify `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, auth redirect URLs, Edge Function deployment, and environment-specific secrets in the actual hosted environment.

### Owner actions

- The application owner must review pilot access requests in Supabase and manually issue/send pilot codes; the request form does not create accounts or send WhatsApp messages.
- The owner must nominate/confirm the platform-owner identity and ensure the deployed `is_platform_owner()` allow-list matches the intended register administrators.
- The owner must supply real pilot test accounts/phones and approve a two-account RLS isolation test without using patient/business production data.
- The owner must confirm whether the new owner-observation migration has been applied in production and provide deployment evidence or authorize a live check.
- The owner must test local sign-out behavior on shared pilot shop phones and device-only accounts, including the explicit irreversible sign-out warning.
- The owner must decide retention/deletion requirements for persistent owner observations; the schema intentionally has no delete grant or delete UI.

### External dependencies

- Supabase Auth, PostgREST/RLS, storage/session persistence, and the deployed Supabase project.
- Supabase Edge Function `pilot-access` and its service-role configuration, rate limiting, and auth-admin behavior.
- Configured email delivery for signup confirmation and password reset.
- Lovable-hosted environment/build configuration and correct redirect URLs.
- Optional Google Gemini/Gemma Developer API for `/api/gemma-read` and `/api/gemma-explain`; the code explicitly treats missing key/quota/provider errors as user-facing non-success. This audit found no provider call evidence.
- User-owned WhatsApp/Meta integrations: the app includes browser share/fallback links and a Phase 1 WhatsApp linking flow, but actual WhatsApp Business/Meta/n8n delivery remains an external setup and is not proven by rendering or unit tests.
- Browser Web Share/clipboard/popup behavior for owner-note handoff and Meta AI/WhatsApp share fallbacks.

### Impossible with current tools/evidence

- Claim live end-to-end authentication success for a real user.
- Claim production RLS isolation or platform-owner access correctness without a deployed Supabase connection and synthetic test accounts.
- Claim that the `20261106150000_owner_observations.sql` migration is live solely because it is in the repository or because `pending-migrations.txt` is empty.
- Claim successful pilot code issuance, email delivery, Gemma provider response, Meta/WhatsApp delivery, or n8n workflow execution without the respective deployed services and credentials.
- Prove that every authenticated child route’s underlying business action is permitted for each role from the requested source files alone; those decisions reside across many SQL policies/RPCs and require domain-specific runtime tests.

## Responsibility map

| Finding/work item | Responsible party | Classification |
|---|---|---|
| Fix or extend client auth UX/unit coverage | AI coding agent | Partial/pending implementation work |
| Add owner-observation SQL tests and run local suite | AI coding agent | Pending |
| Apply/verify migration in production | Application owner/developer with Supabase access | Owner action/external dependency |
| Confirm platform-owner allow-list and RPC | Application owner/developer | Owner action |
| Configure Supabase URL/key, redirects, Auth, RLS, Edge Functions | Application owner/developer / external Supabase service | External dependency |
| Provide pilot phones/accounts and execute smoke tests | Application owner | Owner action |
| Configure email, Gemini, Meta WhatsApp, n8n | Application owner / external providers | External dependency |
| Prove production behavior without credentials/runtime access | Impossible with current tools | Impossible now |

## Overall disposition

**Area 08 is not fully verified.** The code-level foundation is strong and the audited pure tests/build pass. Authentication and register behavior should be recorded as **partial**, database/permissions as **partial pending deployed verification**, and provider integrations as **external dependency/pending**. The most important next step is a controlled Supabase verification using synthetic accounts plus a dedicated SQL test for the new owner-observations table; only after those results should any service be promoted to “verified working.”
