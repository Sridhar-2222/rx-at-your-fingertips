# Patient home simplification — 1 November 2026

Ready for owner publication review; nothing published by this task.

- `/my-health` has unified search (typed or integrated EN/TE mic) and one upload action; upload choices/pickers appear only when expanded. Saved private documents load independently, newest first, with unchanged full IST upload dates and separate genuine document dates.
- Search produces source-labelled medicine Google results and existing public hospital/emergency directory links carrying the query. Emergency helplines remain public without profile/shop requirements. No stock or advice is invented; no new provider or API.
- More/help contains shops, medicine card, audio/location and collapsed refills/pickup alerts. Closing More unmounts communication to stop ephemeral recording/location work. No-link manual-recipient explanations remain unchanged.
- `/pharmacy` sends patient accounts and skipped personal pilot accounts to the same `/my-health` home. No auth/session/RLS/schema changes; chemist assistance is only file selection on the patient's own open page.

## Verification
- `bun test src/lib`: 308 passed, 0 failed. Automatic checks: build OK.
- Playwright EN390/TE360: two primary actions, hospital query handoff, EN/TE integrated voice emergency access and helplines, consent-gated upload with saved-record readback and duplicate protection, newest-first dates, More closing cleanup, patient-home redirect, no horizontal overflow or page exceptions.
- Browser authentication/backend and speech responses were simulated. Authenticated live end-to-end checks are unavailable for this external unmanaged Supabase connection; real Android microphone/chooser/native-sharing behaviour remains owner device verification. No real records, model calls, keys, billing or publication touched.

## Files
`src/lib/patient-home.ts`, `patient-home.test.ts`, `src/components/patient-search.tsx`, `web-search.tsx`, `patient-vault.tsx`, `care-listings.tsx`, `src/routes/directory.tsx`, `src/routes/_authenticated/my-health.tsx`, `pharmacy.tsx`.