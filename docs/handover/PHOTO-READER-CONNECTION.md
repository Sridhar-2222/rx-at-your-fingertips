# Product photo reader connection — 1 November 2026

## Diagnosis and deployment

- Published `https://rx-fingertip.lovable.app/api/gemma-read`: safe unauthenticated **POST returns 404 HTML**. This is the actual method used by the reader, not a GET-only inference. The live deployment does not expose the reader at its expected URL. Exact age/source of the deployed authenticated capture bundle was not verified.
- Current preview `POST /api/gemma-read`: **401 JSON `{ok:false,error:"unauthorized"}`**, confirming the handler is reachable and rejects unsigned requests.
- Both public and preview `/shop-stock` redirect to the existing `/auth?next=%2Fshop-stock` shop-choice pilot screen. No sign-in/pilot rules changed. No authenticated capture browser test was completed.
- Lovable secret-name listing and app-runtime presence checks: **GEMINI_API_KEY absent; GEMMA_API_KEY absent**. No secret values inspected or displayed. The owner reports GEMINI_API_KEY was saved in external Supabase fsftbvchnifshndssowe; that separate Edge secret store does not populate this app's server environment.
- No publication. The live URL remains unchanged. The app uses its existing TanStack server route, not an Edge Function or alternate provider.

## Narrow correction

- Existing capture/details pages and fields retained. Ticking explicit cloud-reading consent immediately starts Gemma; photo-storage consent alone never uploads to Google.
- Local OCR remains separate, labeled on-device, and is stopped before cloud reading. Selecting local reading cancels pending cloud work. No concurrent readers.
- Model results fill only empty fields, preserve staff quantity and corrections, reset verification and mark remaining blank product fields unclear. No automatic stock recording.
- Verification and stock-record controls are disabled while reading; Stop AI keeps manual typing possible. Saving, navigation, removal/replacement and scope changes cancel pending work. Existing late-answer guards retained.
- Server caller verification now also resolves the existing VITE public Supabase connection settings if server aliases are absent. auth.getUser, draft ownership, exact path checks and storage RLS remain required; no service-role bypass.
- Fixed a pre-existing typecheck blocker in shortages: its SQL intentionally accepts NULL distributor; a localized type bridge preserves that exact RPC value and runtime behavior. No database migration.

## Files

- `src/components/chemist-capture/workspace.tsx`
- `src/lib/automatic-photo-reading.ts`
- `src/lib/automatic-photo-reading.test.ts`
- `src/lib/gemma.server.ts`
- `src/lib/gemma-content.ts`
- `src/routes/_authenticated/shortages.tsx` (pre-existing compile blocker only)
- `AGENTS.md`
- `roadmap.md`
- `docs/handover/PHOTO-READER-CONNECTION.md`

No changes to the generated Supabase types were applied. No tables, stock, accounts, keys or other secrets were modified. The editor creates commits automatically; the observed code checkpoint after fixes was `264f1b4` (later documentation checkpoints may differ).

## Evidence

- Targeted tests: **51 pass**, zero failures (automatic eligibility, existing field application, late-answer guard, Gemma response validation, provider request mock and missing-key/no-network).
- All library tests: **260 pass**, zero failures across 42 files.
- Automatic project validation: latest `build OK` at 03:20:46 UTC; earlier type errors resolved. No manual build/typecheck commands run because the editor runs them automatically.
- Playwright confirmed published POST 404 and preview POST 401; screenshot showed existing credential-free shop selection. No signed-in/mobile capture checks claimed.
- **No real model call**, no real product photo result. No product-label photos were supplied or found in checked-in assets. Tests use synthetic fields/mocked responses and do not establish recognition accuracy.

## Secure owner action and remaining verification

Save the **same existing** Google AI Studio key as `GEMINI_API_KEY` in this app's Lovable **Project Settings → Secrets**:

https://lovable.dev/projects/f3e49536-7326-4203-921e-1eb222f08bb1/settings

Do not paste the key into chat; no new key or billing setup is required. External Supabase cannot expose/copy its secret to this runtime through these tools. After secure entry, verify in preview with an authorized product label, explicit cloud consent and manual review; do not record stock for the test. Publication remains a separate owner-approved step, and the existing project contains unrelated changes: do not publish the whole snapshot without reviewing those.

Preview: https://id-preview--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app/shop-stock

Official documentation checked without a model call:

- https://ai.google.dev/gemma/docs/core/gemma_on_gemini_api explicitly lists `gemma-4-31b-it` and Gemma 4 image input support.
- https://ai.google.dev/gemini-api/docs/pricing lists **Gemma 4 input/output free of charge; paid tier not available** and free-tier inputs used for product improvement. Earlier research suggesting this section was absent was superseded by direct page inspection.

Only the existing direct Google model is used; no billing, credits, paid fallback or provider switch.