# Patient voice message and current-location controls

Implementation checkpoint: `2f516d1` (handover notes follow). Primary entry `/my-health`, Voice message / Share my location directly below the heading. Existing `/my-shops` location panel is no longer hidden when no shop is linked.

## Behavior
- Two big controls stay visible with no linked shop; only the chosen panel mounts. Vault, plain upload-date list, refill collapse and pilot gate are unchanged.
- Location uses existing tapped EN/TE voice command or button, one getCurrentPosition fix, pin/accuracy/time review, manual or spoken landmark and explicit confirmation. With no link, message uses generic “my chemist”; the patient chooses the recipient externally. No linked-record/order access is granted.
- Listen to instructions speaks useful EN/TE instructions before capture. After opt-in it speaks next steps/success/failure without coordinate URLs. Guidance is cancelled before microphone requests, and cleared on scope changes.
- Real browser MediaRecorder/getUserMedia clip recording, 60-second timer, 5MB maximum, playback, review checkbox and directly tapped native file sharing. Unsupported file sharing offers confirmed download; no automatic save/send/transcription. Unsupported browser, denied permission, error, oversized clip and cancelled share have explicit alternatives.
- In-memory controllers invalidate late permission results. Tracks stop on stop/error/discard/unmount/scope changes; object URLs revoke on clip replacement/unmount. Account and shop scope remount panels and clear recipient/confirmation/clip/pin state.

## Exact source changes
- New: `src/components/patient-communication.tsx`, `src/components/patient-audio-message.tsx`, `src/hooks/use-patient-guidance.ts`, `src/lib/patient-audio.ts`, `src/lib/patient-audio-content.ts`, `src/lib/patient-audio.test.ts`.
- Updated: `src/components/patient-location-share.tsx`, `src/lib/patient-location.ts`, `src/lib/patient-location-content.ts`, `src/lib/patient-location.test.ts`, `src/routes/_authenticated/my-health.tsx`, `src/routes/_authenticated/my-shops.tsx`, `AGENTS.md`, `roadmap.md`, this note.
- No database migration, auth change, new page, providers/keys/billing, or model call.

## Evidence and limitations
- `bun test src/lib`: 304 pass, zero fail. Audio tests cover no initial microphone request, real File output, 60-second/5MB bounds, recorder errors, discard/unmount cleanup, denied/retry, duplicate start lock and late permission invalidation representing account changes. Location tests cover no-link message/confirmation alongside existing commands, GPS validation and stale-result safeguards.
- Automatic preview checks: build OK, latest verified 05:56:50 UTC.
- Playwright EN390/TE360, entirely mocked Supabase session/linked shops, GPS, speech, recorder and native share: controls visible with zero GPS/mic on page load; guide before GPS; button and Telugu command; pin review/confirmation; recording→stop→playback; confirmed file-share payload; cancellation retains clip; unsupported file-share→download; URL revoke/discard; denied and late permissions; panel switch stops microphone; no-link `/my-shops`; no horizontal overflow; zero page errors. Screenshots inspected under `/tmp/browser/patient-communication/`.
- Browser tests use synthetic audio bytes, not real microphone or real device sharing. Real Android permission/audio codec/share behavior remains unverified. Speech voices and speech recognition depend on browser support; native share success means opened/completed sheet, not confirmed delivery. No real outgoing message or patient data was used.
- Publication not performed. Relative to the previously verified vault release (`4c50eaa`, live entry `/assets/index-BNWPZEYi.js`), changed source is limited to this patient communication feature and notes; vault upload implementation, OCR, pilot auth and data rules are unchanged.