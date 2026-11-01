# Patient location sharing — 1 November 2026

## Entry and scope

- Entry: `/my-shops`, above the existing join form, for active patient-owned linked chemist shops. Existing patient/pilot access and RLS remain unchanged; no new authentication or backend is introduced.
- A chosen chemist is always displayed. Linked-shop RPC exposes no verified WhatsApp phone/contact, so no guessed or unverified WhatsApp shortcut is offered. Native share lets the patient choose/check the recipient; copy fallback is explicit and never sends.
- English/Telugu tapped-mic location commands initiate one `getCurrentPosition` (fresh fix, 15-second timeout), not continuous/background tracking. A large button remains available. Speech addresses never supply GPS coordinates.
- Coordinates and optional address/transcript stay in component memory. User/link scope, chosen shop, clear and unmount invalidate stale callbacks. No database, stock, order or medical-file writes; no voice recording storage. Clipboard copies occur only after confirmation and the patient's explicit copy tap.
- Pin link, accuracy and IST capture time are shown. Accuracy over 100 metres gets a warning, not a guessed correction. Permission denial, timeout, unavailable/insecure/unsupported GPS, unsupported/failed voice, cancelled/failed/unsupported native sharing and unavailable clipboard have manual/retry fallbacks.
- Native `navigator.share({text})` runs directly inside the confirmed button tap. Status is “opened share sheet”, not delivered. No attachments, delivery booking or automatic sending.

## Changed files

1. `src/components/patient-location-share.tsx`
2. `src/lib/patient-location.ts`
3. `src/lib/patient-location-content.ts`
4. `src/lib/patient-location.test.ts`
5. `src/routes/_authenticated/my-shops.tsx` (component insertion and page description only)
6. `AGENTS.md` (ephemeral-state architecture rule)
7. `roadmap.md` (task status)
8. `docs/handover/PATIENT-LOCATION-SHARING.md` (this evidence)

Implementation checkpoint: `b30688e81c4fefa24a770a3559bfe91cf085df1e` (before this evidence/status-only update). Lovable manages subsequent checkpoints; no manual git commit was run.

## Checks and limitations

- `bun test src/lib`: **268 passed, 0 failed**, including eight new concrete location behavior tests. Existing OCR/report tests remain passing.
- Automatic compilation/type checks: `build OK`, latest inspected entry 2026-11-01T04:54:13Z.
- Playwright on the actual `/my-shops` page at localhost: **390px English**, **360px Telugu**, **1280px desktop**; reviewed screenshots and checked no horizontal overflow/clipped controls. Both EN and TE voice commands exercised.
- **All patient/shop/auth, GPS, speech recognition/readback, native share and clipboard behavior were explicitly synthetic/mocked.** Browser test substituted a synthetic Supabase client in the compiled app response only, never project source or deployed security. Zero browser runtime errors and zero real outgoing writes/messages. Mock native-share calls: 2 (one success and one cancelled); copy calls: 1.
- Browser checks included no GPS on entry; consent-gated share; GPS accuracy/time; manual address; readback; cancellation; permission denial; timeout; poor accuracy; unsupported voice button fallback; late GPS after clear; late speech after shop change; recipient change clears the pin/address.
- Real authenticated patient and device-GPS/native-share delivery checks are **not verified**: this is external unmanaged Supabase, with no managed test session. No real patient data was used. No provider/model call, stock change, backend migration, billing or publishing occurred.
- Temporary browser evidence: `/tmp/browser/patient-location/{check_location.py,result.log,english-390.png,telugu-360.png,desktop.png}` (sandbox-temporary, not a permanent deliverable).

## Before publication: unrelated scope warning

- Diff from pre-task source `6028895` to the location checkpoint contains only the seven implementation files above (359 additions, 2 removals); **no OCR/backend code edited by this task**.
- Published `/my-shops` served `/assets/index-DEYNK2Pg.js` and does not contain the location component. Unsigned POST to published `/api/gemma-read` still returns **404**. This probe sends no credentials/photos and cannot invoke the model.
- Publishing the current branch is **not guaranteed to publish only location sharing**: source already contains earlier reader auto-consent/auth-configuration changes, report/reader work, generated Supabase type changes and a shortages type correction. The pre-task merge `6028895` alone lists `workspace.tsx`, `gemma.server.ts`, `gemma-content.ts`, `automatic-photo-reading.ts`/tests, generated Supabase types, `shortages.tsx`, and supporting documents.
- The published site's exact source commit is not available from its asset fingerprint, so a complete source-to-production diff cannot honestly be certified. Review those pre-existing changes in the deployment selection before any release. **Nothing was published in this task.**