# Area 05 audit — Hospital, doctor, profiles, departments, directory, and announcements

**Audit date:** 2026-11-06  
**Repository:** `/home/ubuntu/rx-at-your-fingertips`  
**Scope:** Hospital, doctor, profile, department, directory, and announcement functionality.  
**Method:** Read `AGENTS.md`, `supabase/AGENTS.md`, the requested routes and libraries, related components/hooks/tests/migrations, route registration, and existing handover/remediation evidence. Ran focused Bun tests and a production build. No application code was modified.

## Executive classification

This area has a functioning code path for public doctor/hospital profiles, the Telangana hospital directory, labs/emergency listings, directory-editor verification, and signed-in health-announcement publishing. The implementation is **not live end-to-end verified**: the audit did not have evidence of a connected production Supabase read/write session, representative live rows, authenticated role accounts, or a browser-driven publish/edit/withdraw run. Therefore the externally visible services below are classified as **partial / external dependency**, even where unit and SQL security tests pass.

Hospital departments and hospital operational workflows are **pending / not built**. The Reach dashboard intentionally exposes “Not built yet” items for OPD, IPD/wards, pharmacy, laboratory, radiology, and nursing.

## Evidence and verification boundary

- `bun test src/lib/doctors-view.test.ts src/lib/care-listings.test.ts src/lib/announcements.test.ts src/lib/reach-home.test.ts` passed: **23 tests, 0 failures, 1,161 assertions**.
- `bun run build` passed, including generated route bundles for doctors, directory, directory-admin, and announcements.
- SQL test files provide local throwaway-Postgres coverage for care listings (`supabase/tests/30_care_listings.sql`), profile verification (`supabase/tests/90_uploads_care_verification.sql`), announcements (`supabase/tests/97_care_announcements.sql`), grants, and the combined dry run. These are strong implementation/security evidence, not proof that the deployed project has the same migrations, seed data, roles, or network availability.
- The requested `src/lib/doctors-view.ts` file does **not exist**. The implementation is in `src/lib/core2.ts`; `src/lib/doctors-view.test.ts` imports `core2`. This is a documentation/source-layout mismatch, not a failing route import.
- No live Supabase query, real user role isolation test, real directory-editor assignment, browser workflow, or production announcement was demonstrated during this audit. Do not interpret a successful build or rendered component as end-to-end success.

## Routes and concrete workflows

| Route | Access | UI/workflows | Data source and outcome |
|---|---|---|---|
| `/doctors` | Public catalogue; signed-in users additionally get conditional owner profile controls | Search name/specialty/town, district and doctor/hospital filters, clear search, call links, profile cards, verification badge/date, “Open hospital list,” “Also see Telangana hospital list,” and signed-in “Create or edit my profile.” Doctor/hospital users can choose kind, edit fields, toggle “Show publicly,” and save. | `care_profiles` public published rows (`limit(1000)`); current public verification dates from `care_profile_verifications`; signed-in own rows plus `profiles.account_type`. Owner writes are direct authenticated table insert/update protected by RLS/trigger. Classification: partial/external dependency.
| `/directory` | Public | Tabs `Hospitals`, `Labs`, `Emergency`; hospital search/district/type filters and show-more; lab/emergency search, district, 24-hour filter and show-more; emergency helpline `108`, `112`, `100`, `101`; call links; verification/recheck/not-verified badges; link to directory editor. | Hospitals: `telangana_healthcare_directory` (`limit(2000)`). Labs/emergency: `care_listings` (`limit(3000)`), filtered client-side. Classification: partial/external dependency.
| `/directory-admin` | Authenticated route gate; UI additionally calls `am_directory_editor()` and shows a not-editor message | Add/edit listing; save; mark verified with a required confirmation note; remove verification; hide/show listing; retry failed loads; review published doctor/hospital profiles; verify/unverify profiles with a note. | `save_care_listing`, `set_care_listing_verified`, `set_care_listing_active`, `list_care_profiles_for_review`, `set_care_profile_verified`; all intended to be audited and editor-restricted. Classification: partial/external dependency; owner setup required for editor assignment.
| `/announcements` | Authenticated route gate | Current notices feed; emergency notices are red and first; publisher form for eligible clinic/hospital owner/admin workspaces; six notice kinds; title/body/town/phone/date fields; emergency confirmation checkbox; publish; own-notices list; withdraw with confirmation. | `list_care_announcements` RPC for current feed; `business_members` + joined `businesses` for eligible publisher workspaces; `publish_care_announcement`, direct owner/admin-scoped history read, and `withdraw_care_announcement`. Classification: partial/external dependency.
| `/reach/$area` (linked from signed-in home) | Authenticated role-gated Reach area | Doctor `Reach Your Patients` links to profile, directory, learn, and announcements; hospital has `Reach Your Patients`, `Reach Your Departments`, and `Reach Your Accounts`; department items are explicitly non-linked “Not built yet.” | Definitions in `src/lib/reach-home.ts`; route existence and Reach integrity covered by `reach-home.test.ts`. Classification: routing/configuration verified; linked feature behavior remains partial unless separately live-tested.

## Services classified as verified working

These are verified only at the code/test/build level, not as live end-to-end services:

1. **Route registration and build integration:** `/doctors`, `/directory`, authenticated `/directory-admin`, authenticated `/announcements`, and `/reach/$area` are registered in `src/routeTree.gen.ts`; production build succeeds.
2. **Doctor/profile pure behavior:** `doctorEmptyState`, editor visibility, default profile kind, profile filtering, bilingual labels, and save/error copy pass `doctors-view.test.ts` through `core2.ts`.
3. **Directory pure behavior:** care-listing groups, emergency helplines, free-text/district/24-hour filtering, verified-first sorting, recheck-after-365-days logic, validation limits, date formatting, and bilingual content pass `care-listings.test.ts`.
4. **Announcement pure behavior:** six kinds, title/body/phone/date limits, 90-day ordinary and 7-day emergency limits, emergency confirmation, date formatting, server-error mapping, SQL kind-list parity, and bilingual copy pass `announcements.test.ts`.
5. **Reach routing integrity:** role button counts/order, no duplicate area IDs, linked destinations existing, all old tasks remaining reachable, and honest non-built items pass `reach-home.test.ts`.
6. **SQL security design evidence:** migrations and local SQL tests cover public active care-listing reads, editor-only listing writes, audit logging, profile verification privacy/staleness, announcement RPC-only writes, owner/admin restrictions, staff/chemist/patient denial cases, emergency/date constraints, withdrawal history, and current-notice filtering. This remains test evidence rather than deployed-environment verification.

## Partial and external-dependency findings

### Doctor and hospital profiles

`src/routes/doctors.tsx` renders a real public catalogue from published `care_profiles`, with search, filters, emergency/insurance/lab details, timings, and telephone links. Signed-in profile management is conditional through `showsProfileEditor`: doctor/hospital account types see the editor, while anyone with an existing profile can continue editing; patients, chemists, distributors, and users without a profile do not see it. The database enforces one profile per `(owner_id, kind)`, owner-only RLS, input validation, and server-controlled `verification_status`.

Profile verification is now implemented, contrary to stale user-facing copy in `c2.ownNote` (“Verification is not available yet”). Editors can review published profiles and set a private note through `set_care_profile_verified`; visitors receive only `profile_id` and `verified_at`, and owner edits mark the verification stale. The stale copy should be corrected by the AI coding agent/application developer so the UI does not claim verification is unavailable when the editor flow exists.

Live status is partial because no real published profile, owner account, editor account, RLS session, or production verification was exercised. The application owner must seed/confirm representative doctor and hospital records and assign directory editors. External dependency: Supabase auth, RLS, migrations, and live data.

### Hospital directory and labs/emergency directory

The public hospital tab reads the public read-only `telangana_healthcare_directory`, labels a row verified only when `verification_status` is exactly `Verified` via `isVerified`, and warns users to call before visiting. Labs and emergency services read active `care_listings`; the UI hides inactive rows from ordinary visitors, ranks current verified listings first, shows “Needs recheck” after 365 days, and provides emergency fixed helplines.

The editor page has complete code-level workflows for adding/editing listings, requiring a 5–300-character verification note, hiding/showing records, and resetting listing verification when identifying details change. SQL confirms editor membership is intentionally provisioned by the project owner through SQL/dashboard, with no self-service editor-add RPC. This is an owner action and an external deployment dependency.

The `/directory` page currently exposes a public “For directory editors” link to an authenticated route. The target is protected by the authenticated route gate and the editor RPC, but the owner should explicitly accept this discoverability choice. It is not a security bypass based on the inspected RLS/RPC design.

### Announcements

The announcement implementation is materially present. Eligible publishers are owner/admin members of `clinic` or `hospital` businesses; ordinary staff, chemist owners, patients, anonymous users, and owners of other workspace kinds are denied by SQL tests. The form mirrors SQL constraints and requires explicit emergency confirmation. The feed is signed-in only, shows current published notices, orders emergencies first, includes publisher name from the RPC, and supports telephone links. Withdrawals preserve history and are audited.

The `/announcements` history query reads `care_announcements` directly for publisher workspace IDs. This is safe only because table SELECT RLS permits current published rows or any member’s own workspace rows; the mutation remains RPC-only. No direct table write grants are present for authenticated users. The user-facing statement says patients will see notices, while the migration correctly restricts the feed to signed-in users; this should be retained or clarified by the owner as a product decision.

Live publishing, cross-role visibility, withdrawal, expiration, and audit-log behavior remain unverified against the deployed Supabase project. The owner must confirm the live `20261105000318` migration and create eligible clinic/hospital memberships; external dependencies are Supabase auth/RLS/RPCs and operational publisher data.

## Pending / not built: hospital departments and hospital operations

The hospital Reach area deliberately marks all department functions as not built:

- OPD: queue, consultations, prescriptions.
- IPD/wards: beds, admissions, ward rounds.
- Pharmacy: hospital pharmacy stock and issues.
- Laboratory: test orders and reports.
- Radiology: scan orders and reports.
- Nursing: shifts, care notes, handovers.

There are no inspected department routes, department tables, department-specific membership/permission model, visit/encounter records, admissions/discharge workflow, cross-department sharing rules, lab/radiology result records, hospital pharmacy transactions, or department-specific RLS tests. `/business-analytics` is a browser-only Excel/CSV analytics screen and is not a hospital department or hospital accounting system.

This work is **pending** and should not be reclassified as working because the hospital Reach buttons render. Responsible party: **AI coding agent/application developer**, after the **hospital owner/administrator** specifies the first department, records, staff roles, sharing boundaries, and acceptance data. The owner should stage one department, implement schema and RLS tests, then extend; do not expose patient data through dashboard tiles before those boundaries exist.

## Missing work and responsible parties

| Finding | Classification | Responsible party |
|---|---|---|
| No live E2E proof for profile reads/saves, directory reads/editor writes, verification, or announcements | External dependency / partial | Application owner/developer to provide a connected staging/production test account, seed representative records, and execute role-isolated browser/API tests; external Supabase provides auth/RLS/RPC runtime |
| `src/lib/doctors-view.ts` requested but absent; logic is in `src/lib/core2.ts` and test filename is legacy/misaligned | Partial/documentation mismatch | AI coding agent/application developer; either update audit references or intentionally rename/restructure with tests and route imports checked |
| `c2.ownNote` says verification is unavailable although profile verification migration/UI exists | Partial/stale copy | AI coding agent/application developer |
| Directory editors are not self-service and must be inserted by owner/service-role SQL/dashboard | Owner action / external dependency | Application owner; assign and periodically review `directory_editors` records |
| Hospital/Telangana directory, care profiles, listings, and announcement rows need representative live data | External dependency / owner action | Application owner and directory/publisher operators |
| Department workflows and permissions absent | Pending | AI coding agent/application developer, with hospital administrator requirements |
| Hospital operational/accounting reports absent beyond generic browser CSV analytics | Pending | AI coding agent/application developer after department data model; hospital accountant/owner defines measures |
| Hospital-specific doctor/department/service fact maintenance and fact-grounded answers absent | Pending / owner action | Hospital owner supplies verified facts; AI coding agent builds structured pages/retrieval after data model exists |
| Consultation, appointment, patient-registration, admission/discharge, follow-up, and patient-enquiry workflows absent | Pending | AI coding agent/application developer; hospital/doctor owner defines consent and operational process |
| Browser and production Supabase verification not possible from repository evidence alone | Impossible with current tools for this audit | Application owner must provide reachable deployment/credentials/test fixtures; do not infer success from build/render |

## Recommended acceptance sequence

1. On a staging Supabase project, confirm all care/profile/announcement migrations are applied and run the supplied SQL test suite, including grants/security audit.
2. Create representative doctor, hospital, Telangana directory, lab, emergency, and announcement rows; assign one directory editor and one clinic/hospital owner/admin test account.
3. Run browser/API checks for anonymous, ordinary signed-in, doctor owner, hospital admin, clinic staff, chemist, patient, and directory-editor roles. Verify both allowed and denied operations, not merely page rendering.
4. Verify profile owner editing causes profile-verification staleness, editor notes remain private, and public badges expose only allowed verification dates.
5. Verify announcement publication, emergency ordering/colour, date expiry, owner/admin-only withdrawal, staff denial, no patient-data entry, and audit history.
6. Decide whether the public directory should continue linking to the authenticated directory-admin page.
7. Replace the stale “verification is not available yet” copy and reconcile the missing `doctors-view.ts` audit/source reference.
8. Before calling hospital functionality complete, design and test one department end to end with explicit records, roles, consent/sharing, RLS, and seeded acceptance cases.

## Final status

The profile/directory/announcement slice is a credible implemented foundation with passing pure tests, passing build, and substantial SQL security tests. It is **not verified working live** until the owner supplies a connected environment and role-isolated E2E evidence. Hospital departments and related operational workflows are **not implemented** and must remain pending.
