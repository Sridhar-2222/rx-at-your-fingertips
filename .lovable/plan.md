# Floating voice assistant and bulk expiry photos

## What will be built
- A single bottom-right microphone button on every page, with 56px minimum tap targets and a compact phone-friendly panel. Long-press opens Telugu, Hindi and English voice-language choices; a labelled language control remains available without long-press.
- Browser speech first, with an 8-second no-result deadline. With explicit cloud-audio consent, fall back to temporary microphone recording and the configured Google reader, then an optional OpenRouter free model. Missing keys, denied microphone permission or failed readers lead to a working text box, not a blocked screen.
- Fast page-specific keyword commands for photo uploads, expiry, product stock, party dues, period totals, save/cancel and navigation. Unmatched commands use a strictly validated allowed-action JSON response, then four relevant action choices if AI cannot help. Money and stock values never come from AI.
- Text answers plus browser speech in the chosen language. Unavailable device voices leave the text answer visible.
- Photo reading starts with the existing on-phone OCR, then optional consented cloud reading when confidence is below 70% or required fields are missing. Preserve the original photo and show editable results for review before any stock, invoice or order write. Camera and gallery always require a person’s tap.

## Private records and accurate answers
- Reuse existing shop membership, stock, master products, linked-party ledger, invoices, payments, order and capture workflows. Do not combine parallel accounting sources that would double-count a bill.
- Add shop-scoped SQL report functions only where missing: party balance/oldest unpaid bill, sales and purchase totals, product batches, expiry segments, last order and last payment. Resolve ambiguous fuzzy matches with “Which one?” buttons; never silently choose a shop or party.
- Define dates in India time. Expiry-month records expire at month end. Segment boundaries are mutually exclusive: expired, through 3 months, then through 6, 12 and 24 months, then beyond 24 months. Unknown expiry or valuation remains explicitly unknown rather than invented or counted as a complete value.
- Shop access is enforced by existing membership/RLS, with security-invoker report functions. Existing checked write functions remain unchanged. Customer Vault reporting must preserve its separate schema and existing restricted read paths.
- Add private command logs for signed-in users with page pathname, method, result and command text. Never log passwords, sign-in codes, audio, keys or patient-record content. Public-page commands work without database logging. Audio is temporary and deleted after transcription/cancellation.
- Patient prescriptions, reports and medical photos remain excluded from cloud photo reading; existing patient audio-sharing tools remain unchanged.

## Bulk photos and expiry reports
- New signed-in photo-job and result pages accept up to 100 photos, an optional bin/place, and explicit reading consent. Compress on the phone to a maximum 1600px edge at JPEG quality 70%; retain account/shop-scoped local copies until confirmed uploaded, with stable identifiers and resumable progress.
- Reuse a suitable existing private photo bucket and its access rules where possible. Create new job/photo/result tables only for durable job state and photo-derived review rows; do not turn readings into verified stock automatically.
- Process one photo at a time, paced about five seconds apart, with bounded batches, a database lease, deduplication, atomic progress marking and persistent pause reasons. Quota, credits, access denials and refusals stop further automated provider calls; they do not trigger a provider switch to bypass the denial.
- Unreadable results go to Check manually. Suspected same-product/batch duplicates require a person’s decision before merging quantities. Keep photo-derived reports separate from live-stock totals until reviewed.
- Show progress, completion notification, six-segment and month-wise SQL summaries, item drill-down with bin and private photo, Excel/PDF downloads, manual WhatsApp summary sharing and spoken report summary. Unreviewed or unknown quantities/values are clearly identified.

## Owner settings
- A server-verified platform-owner settings page controls each backup, supported model names and per-user daily cloud-call allowance. Every provider attempt, including fallbacks and retries, atomically claims the allowance server-side; no browser-only limit.
- GEMINI_API_KEY is already present. OPENROUTER_API_KEY is absent and will be skipped gracefully until the owner adds it securely. No key values will be printed, returned or stored in application tables.
- Free-tier eligibility, provider quotas and storage/scheduling usage are not guarantees of zero cost. No paid fallback or billing activation will be added.

## Technical approach and activation
- This app uses TanStack Start: app-internal endpoints will be authenticated server functions, not new Supabase Edge Functions. Secrets must be in this app’s Project Settings → Secrets; Supabase Edge secrets alone are not shared with this runtime.
- This externally connected Supabase project does not support the managed scheduled HTTP callback path. Do not create hand-written pg_cron/pg_net HTTP polling. Use an authenticated external scheduler/worker for closed-app processing, with wake-on-enqueue and scheduled retries only while work remains. **Assumption:** build the secure callback and durable queue now; choosing and activating the external scheduler requires the owner. Until connected, clearly show that closed-app processing is not active rather than claiming it works.
- Database/storage activation will be presented for approval separately. Preserve all existing pages, roles and records; additive changes only. Nothing will be published or deployed without explicit approval.

## Verification
- Add and run focused tests for the 8-second voice fallback, cancellation/late results, missing keys, action validation and ambiguity, 70% OCR threshold, 100-photo limit, resumable uploads, duplicate review, daily allowances, queue locking/pause behavior and expiry boundaries.
- Run local SQL isolation and concrete accounting/expiry checks with synthetic records, plus existing relevant Bun tests. Check the preview’s automatic TypeScript/build results.
- Exercise the assistant and fallback UI at 360px and desktop widths in English/Telugu, including navigation and confirmation. Real Android microphone/camera behavior, live signed-in writes and closed-app scheduling will remain explicitly unverified unless the required account/service access is available.