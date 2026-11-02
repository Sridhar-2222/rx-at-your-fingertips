# Vital Check — 2 November 2026

Additive module on Patient → My health → Vital Check. Existing search, vault, communication and refill features remain in place. Uses current design tokens, big controls and Telugu/English text.

Implemented:
- Explicit v1 consent before collection/storage; server-stamped consent and withdrawal times. Separate, off-by-default Google Sheets/n8n export and WhatsApp reminder preferences.
- Owner-only Supabase readings/preferences and RLS-aware daily report view. No access for linked shops/distributors or unauthenticated callers.
- Native health bridge contract and Android/iOS step adapters; device imports are labelled measured/device recorded. No browser pretend-connection or sample steps. Repeated cumulative imports are not added together.
- Optional experimental 30-second camera pulse estimate, explicit separate acknowledgement, local-only samples, reject short/clipped/flat/irregular/inconsistent signals. No video/audio/photo is stored or uploaded. Stop, page hide and unmount release camera tracks, including late permission results. Synthetic signal tests establish algorithm behaviour only, not medical accuracy.
- 60-second self-counted breathing estimate from patient taps. No automated respiratory diagnosis.
- Thermometer temperature entry (C/F converted to C), always labelled manual. No phone temperature or SpO2 measurement.
- India-time daily reports with source/method, latest/range/count, JSON download; stop collection/notifications and delete readings/preferences.
- Authenticated server-only daily delivery handoff with current consent checks, lease/idempotency key, independent export/notification scopes, confirmed auth phone and WhatsApp STOP checks. No health values in WhatsApp template instruction.

Live database: additive `vital_check` migration applied as **20261102171800**, matched by the repository filename. Read-only production verification confirmed all three new tables have RLS, the report view is security_invoker, anon cannot select readings, authenticated cannot update readings or claim deliveries. Local PostgreSQL-compatible PGlite tests passed ownership, consent timestamp integrity, invalid source/temperature/oxygen rejection, cumulative steps, IST grouping, withdrawal, service-only claim and deletion. No synthetic readings/accounts were retained in production (the first attempted dry run rolled back on its expected cross-user rejection; the revised live dry-run confirmation expired, so the complete acceptance suite was run locally).

Validation: 356 Bun tests passed, zero failed; TypeScript passed; production Vite build passed. Existing PWA icons, manifest/service-worker and WhatsApp bot equality tests were included. No medical device accuracy claim. No on-phone camera or native hardware validation yet.

Still required, visibly listed as pending on My health:
1. Integrate and sign a real native Android/iOS host with the source adapters in `native/vital-check/`. Real-device availability, permission-denial/revocation and overlap tests are not complete. Current web/PWA has no native SDK access, so automatic steps are unavailable there.
2. Configure deployment-only scheduler/receiver secrets and the existing n8n + private Google Sheet; import the inactive scheduler template and implement the authenticated/deduplicated receiver contract in `integrations/n8n/README.md`. Existing workflow endpoint/credentials were not available. No delivery workflow was activated and no WhatsApp message sent. WhatsApp also needs confirmed patient phone + opt-in, approved utility template and existing live/test gates.
3. Verify experimental pulse quality against a suitable reference on supported phones before any wider pilot. Never use these estimates for medication or emergency decisions.

The app is not an emergency monitor. Health readings are not AI input. External workflow copies require separate deletion; the patient consent/privacy UI states this. Source integration is not a claim of native or notification deployment.
