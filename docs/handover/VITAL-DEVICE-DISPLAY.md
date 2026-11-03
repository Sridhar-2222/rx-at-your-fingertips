# Vital Check device-display scan — 3 November 2026

## Scope
- Existing `/my-health` Vital Check only: Steps → Sleep → Daily report → Other ways (device display scan and existing manual temperature/breath/pulse) → Privacy.
- No migration added or run. Owner reports `vital_check_provenance_device_display` already applied; this task did not independently inspect or change the live database.
- No route, auth/private gate, cloud Gemma route, WhatsApp/n8n, dependency or design-token changes; no publication or real patient/stock writes.
- The owner-supplied parser regexes and acceptance rules are preserved. The two requested source files are not byte-identical: strict TypeScript needs guarded captures/array access and omitted undefined optional properties, and project instructions prohibit non-null assertions. Tests retain the supplied cases/expected values with narrowed candidates instead of assertions.

## Privacy and downloads
Original file is transiently decoded into canvas and discarded; original URL is revoked, EXIF does not survive canvas redraw. Cropped canvas previews are transient object URLs, revoked on save/back/retake/hide/unmount/withdrawal/delete. No image, OCR text, coordinates or file are saved to storage or sent to a server. Only confirmed numeric reading rows use the existing private consent/RLS persistence path.

Tesseract 7.0.0 is dynamically imported on Read display, using the existing English/LSTM model configuration. A local blob worker bootstrap adds cancellation while model initialization is pending. On first uncached use:
- GET `https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/dist/worker.min.js`
- GET `https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz` (English recognition data; Tesseract may cache this model, never photos)
- GET `https://cdn.jsdelivr.net/npm/tesseract.js-core@v7.0.0/tesseract-core-relaxedsimd-lstm.wasm.js` on the tested Chromium; devices may choose `tesseract-core-simd-lstm.wasm.js` or `tesseract-core-lstm.wasm.js` and their companion WASM at the same public directory.

No image/text payload accompanies these downloads. Normal and inverted grayscale/contrast-stretched images run locally; conflicting values/units are rejected first. The accepted pass must reach confidence 60 (use the higher confidence when both parses agree), rather than averaging in a garbage pass. No parse retains parse issues, adding image_unclear if the best confidence is below 60. An extreme portrait crop cannot simultaneously be 900px wide and at most 1600px on its longest side: the hard 1600px ceiling wins; ordinary crops are upscaled to at least 900px wide. No parsing-unit inference or decimal repair was introduced.

## Sleep diary — approved change #2
Sleep is a manual diary, not phone sleep detection. Steps, Sleep and Daily report lead; scanning retains its existing behavior under Other ways. Only the account-keyed pending bedtime timestamp is written to localStorage, restored for up to two days and cleared on save/cancel/withdrawal/delete. Review edits bedtime and wake time, computes a rounded integer duration of 30–1080 minutes, and saves wake-time provenance through the existing private save path. Retries reuse the attempt UUID; account/unmount/withdrawal/tab-hide guards drop late results. Reports show the latest duration and manual label, no sleep min–max, averaging or summing; multiple entries show count.

Change #2 files: new `src/lib/vital-sleep.ts`, `vital-sleep.test.ts`; updated `src/components/vital-check.tsx`, `src/lib/vital-check.ts`, `vital-content.ts`, `device-ocr.ts`, `device-ocr.test.ts`, `AGENTS.md`, `roadmap.md`, this handover. No migration, package, route, auth, cloud OCR, WhatsApp/n8n or design-token changes, and nothing published. Existing features remain; only the requested placement and confidence rule changed. The only new localStorage write is the pending sleep timestamp; existing unrelated application storage is unchanged.

Change #2 checks: `bun test src/lib`: 404 pass, 0 fail, 4780 assertions across 60 files. Automatic TypeScript/production checks: build OK; no manual typecheck/build run (harness-managed). Synthetic Chromium EN390/TE360: overnight start/reload, editable 450-minute review, failed-save retry with the same UUID, successful numeric-row readback/report refresh, clear-after-save and account isolation passed; no runtime exceptions. Screenshots confirm Steps/Sleep/report and collapsed Other ways. Real overnight Android lifecycle and authenticated live consent/RLS save/readback remain owner/device acceptance, not claimed verified.

## Validation
- `bun test src/lib`: 383 pass, 0 fail, 4707 assertions, 59 files.
- Automatic harness TypeScript/production build: build OK. Manual `tsc --noEmit` and manual production build were not run because this environment requires harness-managed checks.
- Chromium EN 390px / TE 360px with synthetic account/database/OCR worker: four choices, no initial temperature form, camera/gallery capture attributes, picker cancellation, real pointer crop resizing, crop reset, review, no-default unit selection, edit clears confirmation, required checkbox, saved edited/original value, 23505 retry uses the same UUID after uncertain response, report refresh/readback, BP 120/80 without min–max, back/hide cancel late work, low-confidence rejection, withdrawal removes scan, no horizontal overflow or runtime errors. No real auth session/private records were used.
- Actual installed Tesseract worker, not a stub: synthetic canvas `37.2 C` returned matching normal/inverted text and candidate 37.2 C; public OCR downloads were GET-only with no body; no runtime errors.
- Real Android/iOS picker/provider behavior, actual thermometer/oximeter/BP/glucose display accuracy, real auth/consent/RLS save/readback, actual account switch and deletion response races remain manual acceptance. Sequential oximeter rows are idempotent per row, not a new atomic multi-row transaction; a partial network failure stays a retry, never a false whole-attempt success.

## Files
New: `src/lib/device-display.ts`, `device-display.test.ts`, `device-ocr.ts`, `device-ocr.test.ts`, `vital-device.test.ts`, this handover.
Updated: `src/components/vital-check.tsx`, `src/lib/vital-check.ts`, `vital-api.ts`, `vital-content.ts`, `page-pending-content.ts`, `page-pending.ts`, `page-remediation.ts` (required pending registry), `AGENTS.md`, `roadmap.md`.