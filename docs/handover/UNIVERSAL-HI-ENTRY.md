# Universal WhatsApp entry (bot v104, reserved) — 8 Dec 2026

Owner: "On receiving Hi, send the native button భరోసే AI తెరవండి … one click must open the current Bharose AI home …
new and existing users … no WhatsApp → app → WhatsApp loops … preserve secure authentication."

## What changed (reuses existing code only)

- `entry.ts` `planEntry`: every Hi word (hi, hello, నమస్తే, హాయ్ …) → `{ kind: "home" }` for every number, with or without a
  saved role. A waiting jobs step still keeps its own reply. WORK / FEST still show the work card; 0 still shows all services.
- `homeOut()`: one message using the existing `cta` field (Meta native `cta_url`, already used since v56). Body text has no
  link. Button `భరోసే AI తెరవండి` (16 characters; limit 20).
- `handler.ts`: `home` plan → `deps.jobLink(from, "/work")` (creates the WhatsApp-only account for a new number, then the
  one-time `/go` code — same path as Jobs/Business/MY CHEMIST). If no link can be made, the button opens public `/work`.
  `deps.entry` now also counts as a service so the entry step always runs.
- App `go.$code.tsx`: a used, expired or malformed code opens `/work` instead of the error + "Back to WhatsApp" dead end.
  First entry still asks for the PIN once; private tiles on `/work` still need sign-in (number + PIN). Auth unchanged.
- `wa_go_path_ok` (migration 20261207170000, not applied) and `GO_PATHS` now include `/work`.

## Not done here (needs the owner's OK)

1. Apply migration 20261207170000_wa_go_role_screens (without it the bot falls back to the plain public /work link).
2. Publish the app (go page fallback).
3. Coordinator deploys bot v104 (whatsapp/smooth-responder-v36 on this branch).
4. Real test: send Hi from a number that has never written to the bot; tap the button; check it opens /work signed in,
   asks for a PIN once; tap the same button again after 10 minutes → /work opens (no WhatsApp bounce).
