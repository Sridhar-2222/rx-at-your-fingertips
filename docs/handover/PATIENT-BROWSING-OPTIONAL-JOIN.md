# Patient browsing: optional pharmacy joining

## Changed files
- `src/routes/_authenticated/my-shops.tsx`: patient-home and public directory links first; optional join toggle does not mount the invitation form until explicitly opened. Pending invitation codes never open or focus it. Route metadata updated.
- `src/lib/patient-shops.ts`: English/Telugu browsing, no-linked-shop and optional-join labels; small consent/valid-code request validator used by the existing join RPC.
- `src/lib/patient-shops.test.ts`: concrete valid eight-character invitation and explicit-consent tests.
- `src/lib/auth-content.test.ts`: existing `/my-shops` and `/my-medicines` patient pilot-role mappings covered.
- `AGENTS.md`, `roadmap.md`: convention and completion notes. Project memory records the owner's pilot-browsing requirement.

## Exact routes
- `/my-shops`: default code form absent; back to `/my-health` and browse `/directory` available before optional joining; no-linked-shop location remains available.
- `/my-health`: unchanged two primary actions, integrated search mic, collapsed upload entry, automatic own-record query, collapsed More/help.
- `/directory` and `/directory?tab=emergency`: existing public browsing unchanged.
- `/auth?next=/my-shops`, `/auth?next=/my-health`: existing enabled pilot mechanism starts a device patient identity only when none exists; returning stored sessions are reused. No auth/session implementation or pilot configuration change.

## Validation
- `bun test src/lib`: 310 passed, 0 failed, 3557 assertions.
- Automatic build/typecheck log: build OK.
- Playwright localhost, synthetic intercepted Supabase responses only: English 390px, Telugu 360px. Fresh direct `/my-shops` creates one synthetic patient session; no email/password/code fields required. Home/browse navigation, medicine/hospital/emergency search result links, upload controls/consent entry, completed empty-record read, and optional More/help work without any shop.
- Reloads and page revisits reuse that session (one pilot-access call per run). Pending invitation stays hidden on reload. Explicit optional-join tap reveals form; unchecked consent and seven-character code do not call join_shop; valid `ABCDEFGH` plus checked consent calls the synthetic existing RPC once.
- Phone screenshots reviewed; no horizontal overflow. No real GPS/mic permission, upload, message, account creation, pharmacy joining or private data read.
- This external unmanaged Supabase connection does not provide an authenticated verification session. Real authenticated end-to-end verification and hosted pilot settings remain unverified.
- Preview emitted recoverable TanStack MatchView `routeId` rendering/hydration errors during full navigation; pages recovered and all functional assertions passed. These originate in the preview client entry, not the changed invitation form; no unrelated router/auth changes made.

No publishing, database/RLS changes, OCR work or other feature rearrangement.