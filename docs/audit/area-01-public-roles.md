# Area 01 audit — Public, roles, demos, and landing pages

**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Audit date:** 2026-11-06  
**Scope:** Public landing page, role pages, role dashboard previews, guest demos, shared content, supporting public workflows, route tree, tests, and relevant Supabase policies/migrations.  
**Evidence standard:** A route compiling or a component rendering is not treated as end-to-end success. A service is classified as verified only where the repository provides executable tests and/or direct code plus security/data evidence sufficient for the specific claim.

## Executive summary

The public shell is deliberately login-free. The landing page offers bilingual role discovery, a guest-demo entry point, a browser search widget, and an invitation banner that sends an invited visitor to code entry. Five public role slugs are defined: `chemist`, `distributor`, `patient`, `hospital`, and `doctor`. Six dashboard-preview slugs are defined separately: `retail-chemist`, `distributor`, `hospital-chemist`, `doctor`, `patient`, and `hospital-admin`.

The role and dashboard pages are honest preview/catalogue surfaces: fixed content is rendered locally, and links marked as working lead to existing screens. The demo pages use fixed synthetic data and do not read or write Supabase. The repository explicitly warns that dashboard `working` labels require secure role verification; the available tests establish link/content integrity, not live authenticated success, correct workspace membership, or production data availability.

The public directory, doctor/hospital profiles, and learning-video catalogue are real data-backed public workflows with RLS/migration support. They remain **partial/pending** for this audit because no live Supabase project or role-isolation run was available here, and the local browser smoke check could not render: `vite preview` failed looking for missing `dist/server/server.js`. The normal production build and focused tests passed.

## Validation performed

- Read `AGENTS.md` and `supabase/AGENTS.md`.
- Read the requested source files: `src/routes/index.tsx`, `src/routes/roles.$role.tsx`, `src/routes/dashboards.index.tsx`, `src/routes/dashboards.$role.tsx`, `src/routes/demo.index.tsx`, `src/routes/demo.$role.tsx`, `src/lib/content.ts`, `src/lib/dashboard-content.ts`, and `src/lib/demo-content.ts`.
- Inspected supporting files: `role-feature-tools.tsx`, `role-home.ts`, route tree, public `doctors`, `learn`, and `directory` routes, auth gate, focused tests, and relevant migrations.
- Focused tests passed: **36 passed, 0 failed** across content, dashboard-content, demo-content, role-home, medicine-search, local-video, doctors-view, and videos tests.
- `bun run typecheck` passed.
- `bun run build` passed.
- Rendered browser smoke test was attempted against a local preview. It did not reach application UI: the preview server returned `ERR_MODULE_NOT_FOUND` for `/home/ubuntu/rx-at-your-fingertips/dist/server/server.js`. Therefore no live visual/DOM interaction is claimed.
- No application code was modified. The report is the only requested artifact.

## Route inventory and concrete workflows

| Route | Access in code | UI/workflow | Data source | Classification |
|---|---|---|---|---|
| `/` | Public; no session gate | Hero, bilingual tagline/body, `WebSearch`, invitation code-entry banner when `role` search is present, “Explore features by role” anchor, “Open guest demo”, five role cards | Fixed `content.ts`; invitation parsing; WebSearch component | **Verified as source-level public shell**; live rendering pending due preview failure |
| `/roles/$role` | Public; invalid slug calls `notFound()` | Back home, role summary, feature cards, “Working now” or “Coming soon”, Open buttons, lock note for non-public destinations, other-role links | Fixed `roles` content; `PUBLIC_ROUTES` | **Verified as source-level catalogue and route validation**; linked private screens not E2E verified |
| `/dashboards` (route file `/dashboards/`) | Public | Six dashboard cards and preview banner | Fixed `dashboard-content.ts` | **Verified as source-level preview shell** |
| `/dashboards/$role` | Public; invalid dashboard slug calls `notFound()` | Preview banner, feature status pills, Open button only when `to` exists, other-dashboard navigation | Fixed `dashboard-content.ts`; route tree | **Partial**: route/link/status tests pass, but “Working” is not live secure-role proof |
| `/demo` (route file `/demo/`) | Public; no sign-in | Five role cards; explicitly says no sign-in and fake data | Fixed `roles`/`ROLE_IDS`/`demoUi` | **Verified as source-level static demo index**; rendered UI pending |
| `/demo/$role` | Public; invalid role calls `notFound()` | Synthetic DEMO stats/rows, role controls, local video player, chemist medicine search or patient search, private task tiles redirect to `/auth?next=...`, other-role links | Fixed `demo-content.ts`; `tasksFor`; no Supabase in demo module | **Verified static/no-real-data behavior**; optional sign-in handoff not live E2E verified |
| `/directory` | Public | Hospitals/labs/emergency tabs; search/filter/show-more; call links; “Not verified” handling; link to directory admin | Supabase `telangana_healthcare_directory` and `care_listings`; signed-in admin link target | **Partial / external dependency**: RLS and query code exist; live rows, network, and public query success not verified |
| `/doctors` | Public catalogue; signed-in editor appears conditionally | Search/filter doctor/hospital profiles, call links, verification badge, sign-in/manage CTA; doctor/hospital owner editor | Supabase `care_profiles`, `profiles`, `care_profile_verifications` | **Partial / external dependency**: tests cover visibility/editor pure logic and migration supports RLS, but live reads/saves and role isolation not run |
| `/learn` | Public catalogue; signed-in management section | Published video list/category filters, signed URLs/player controls; signed-in owner/admin upload/publish/delete management | Supabase `edu_videos`, `edu-videos` storage, `can_publish_videos()` | **Partial / external dependency**: pure upload/filter tests and policies exist; storage, signed URL, and publishing E2E not verified |
| `/auth?next=...` | Public auth entry | Code entry/access flow and return to allowlisted private path | Supabase Auth/pilot access implementation | **Pending external dependency**: demo only proves safe-next calculation in tests; no live auth session was available |
| Private destinations linked from role/demo/dashboard pages (`/shop-stock`, `/purchase-invoice`, `/sales-bill`, `/stock-records`, `/orders`, `/stock-moves`, `/shortages`, `/rx-reading`, `/stock-import`, `/my-health`) | `_authenticated` route gate | Redirect to auth for missing session; signed-in task screens | Supabase and browser RLS as applicable | **Partial**: route tree and gate exist; no authenticated role/workspace E2E evidence in this audit |

## Service-by-service classification

### Verified (repository evidence supports the bounded claim)

1. **Public route registration and slug rejection.** The generated route tree contains `/`, `/dashboards`, `/dashboards/$role`, `/demo`, `/demo/$role`, and `/roles/$role`. `isRoleId` and `isDashId` reject unknown slugs; route loaders/beforeLoad call `notFound()`.
2. **Five-role landing catalogue.** `ROLE_IDS` is exactly `chemist`, `distributor`, `patient`, `hospital`, `doctor`. Tests verify ordering, bilingual non-empty strings, and expected linked destinations.
3. **Six dashboard preview catalogue.** `DASH_IDS` is tested in the agreed order. Tests verify required feature counts, Telugu labels, unknown-slug rejection, and that every linked feature points to a route present in the generated route tree.
4. **Honest status gating in dashboard content.** `dashboard-content.ts` documents that fixed preview text has no data reads/writes and that `working` requires secure role verification. Tests enforce that only `working` items link and that known blocked items (hospital-chemist features, patient medicine search/linked pharmacy, distributor GST bills, doctor patient questions) are not marked working.
5. **Static guest demo isolation.** `demo-content.ts` contains fixed stats/rows, labels all rows as demo in the UI, and contains no Supabase reference. Tests verify every role has rows/tasks, safe-next handling, and no database touch in the module.
6. **Demo private-action handoff shape.** `demo.$role.tsx` sends allowlisted private tasks to `/auth` with `next`; public paths can remain direct. `safeNext` and the route/content tests cover the allowlist decision. This verifies routing logic, not a successful sign-in or save.
7. **Public directory read policy exists in migrations.** `telangana_healthcare_directory` grants SELECT to `anon`/`authenticated` with a public-read policy. The app applies bounded selects/limits, filters locally, and displays “Not verified” unless the status is exactly verified.
8. **Public care-listing policy exists in migrations.** `care_listings` grants public SELECT with `active OR directory editor`; writes are through editor-only security-definer RPCs. This supports the intended public labs/emergency directory boundary.
9. **Public learning-video policy shape.** Published `edu_videos` are publicly selectable; video storage reads are allowed only for the uploader or a published row; upload requires authenticated owner/admin eligibility and uploader-folder paths. The route uses signed URLs rather than exposing a permanent bucket URL.
10. **Authenticated route boundary.** `_authenticated/route.tsx` waits for saved sign-in, redirects missing sessions to `/auth?next=<path>`, and treats auth-check network failures as offline rather than silently signed out. This supports the intended private-page boundary, but does not verify production auth behavior.

### Partial / pending

1. **Landing-page rendered UI.** Source, typecheck, build, and content tests pass, but local browser rendering could not be inspected because the preview command failed before app startup. Application owner/developer should provide a working preview/deployment URL or fix the preview/build artifact mismatch, then manually inspect mobile and desktop layouts.
2. **Role-page “Working now” claims.** The role page accurately labels any `f.to` feature as working and shows lock text for non-public routes, but its evidence is content/route existence. It does not run a secure chemist, distributor, patient, hospital, and doctor account through each linked flow. Application owner/developer must run authenticated acceptance tests with representative accounts and confirm workspace membership/RLS.
3. **Dashboard “Working” features.** Tests verify the static roadmap list and route existence, not the feature’s data calls, writes, permissions, or full workflow. The dashboard module itself says the claim requires secure role access. Treat all dashboard working items as **partially verified**, not live E2E verified.
4. **Guest demo optional sign-in.** Static fake-data isolation is verified. The actual `/auth` return path, session establishment, and subsequent private save are pending a configured auth environment and test account.
5. **Doctor/hospital public profiles.** Code queries only published rows and overlays fresh verification records; owner editor visibility is guarded by account type/profile ownership logic and pure tests. Live Supabase reads, profile insert/update RLS, verification-staleness behavior, and public data availability were not exercised.
6. **Learning videos.** Public published catalogue and local player code are present, and pure validation tests pass. No live published object, signed URL, upload, publish, delete, or storage-policy test was run in this audit.
7. **Hospital/labs/emergency directory.** Route tabs and local filtering are implemented. Public database availability, active-row behavior, fixed emergency helplines, editor workflows, and freshness/verification display need live checks.
8. **Search controls exposed from role/demo pages.** `RoleFeatureTools` adds `MedicineSearch` for chemists, `PatientSearch` for patients, and `LocalVideoPlayer` plus a `/learn` link for every role. Pure medicine-search tests verify bounded/confirmed-field external-query construction, but no live search provider or public data result was validated.

### Owner actions (application owner/developer)

1. Supply a working deployed/staging URL or correct the local preview command/artifact setup so the landing, all role slugs, all dashboard slugs, and all demo slugs can be manually smoke-tested on mobile and desktop.
2. Run authenticated acceptance tests for every dashboard item labeled Working, using the correct chemist/distributor/doctor/hospital/patient account and workspace membership. Verify both allowed access and cross-shop/cross-patient denial; record evidence before retaining “working” claims.
3. Test every role-page Open button through the auth gate and back to the requested path, including offline/5xx auth-check behavior and safe-next rejection cases.
4. Seed/confirm representative public records for `telangana_healthcare_directory`, `care_profiles`, `care_profile_verifications`, `care_listings`, and published `edu_videos`; verify empty, loading, error, filtering, call-link, verification, and show-more states.
5. Exercise doctor/hospital profile save and publish flows with owner and non-owner accounts. Confirm edits stale public verification and that patients/chemists/distributors cannot see the editor.
6. Exercise learning video upload, publish/unpublish, signed playback, deletion, MIME/path restrictions, and non-owner denial. Confirm no unpublished file is publicly readable.
7. Decide whether the separate public directory-admin link shown on `/directory` should remain discoverable to all visitors. Its target is authenticated, but the public-facing navigation should be explicitly accepted by the owner.
8. Confirm that all visible “Working now” role-card claims match current product acceptance evidence and update `content.ts`/dashboard content or status tests when a feature is actually unavailable.

### External dependencies

- Supabase project availability, schema/migration state, RLS policies, public data rows, Auth, storage objects, signed URLs, and network connectivity.
- Pilot/code-entry authentication and configured allowlisted return paths.
- Published directory/profile/video data, plus a directory editor account for verification/editor workflows.
- Browser media support and actual video objects for learning playback.
- External Google search destination used by medicine search; the app constructs an encoded URL but does not verify Google availability or result quality.
- Hosting/preview runtime configuration: the tested local preview path expected a missing `dist/server/server.js` artifact despite `bun run build` succeeding.

### Impossible with current tools/evidence

- Cannot claim live production/public route success, Supabase query success, or secure role isolation from this sandbox: no configured live project/session and no representative authenticated accounts were available.
- Cannot claim that a dashboard or role feature completes its business workflow merely because its link exists and the target route is in `routeTree.gen.ts`.
- Cannot validate video playback or signed storage URLs without a live published object.
- Cannot validate real invitation acceptance, auth-code exchange, or post-sign-in persistence without the external auth service and test credentials.
- Cannot perform a trustworthy visual UI audit from the local browser attempt because the preview server failed before rendering; source/build evidence is reported separately rather than substituted for visual evidence.

## Data calls and permissions observed

- The landing, role, dashboard, and demo modules themselves are fixed-content routes and do not call Supabase.
- Demo role task tiles deliberately route private actions to auth; demo rows/stats are not database records.
- `/doctors` reads published `care_profiles`; signed-in users additionally read their own profiles and account type. Public verification reads expose only `profile_id`/`verified_at` through the migration grant, not verification notes.
- `/learn` reads published `edu_videos`; signed-in owners/admins call `can_publish_videos`, manage only their own rows, and use `edu-videos` signed URLs. Storage and row policies constrain uploader folder and publication state.
- `/directory` reads public hospital directory rows and active public care listings; editor writes are security-definer RPCs and are intended to be audited.
- Private linked screens are children of `_authenticated`; the gate is client-side and relies on browser Supabase Auth plus downstream RLS. This audit did not substitute route access for data authorization.

## Recommended release disposition

Keep the public landing, role catalogue, dashboard previews, and static guest demo available as **preview/catalogue surfaces**. Do not advertise the dashboard “Working” labels as independently verified production services until the owner completes secure role acceptance tests. Keep public directory/profile/video features labelled as available but data-dependent, with explicit empty/loading/error states. The highest-priority follow-up is a working staging/preview environment plus a scripted matrix covering anonymous access, each role’s private redirect, RLS isolation, and the three public data-backed workflows.
