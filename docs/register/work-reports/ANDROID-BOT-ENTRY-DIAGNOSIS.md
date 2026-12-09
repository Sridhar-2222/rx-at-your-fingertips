# Android owner evidence 9 Dec 18:06–18:13 IST — bot→app entry diagnosis (READ-ONLY, no code changed)
Redacted: no name, number or token recorded. Source read: whatsapp/smooth-responder-v36/temple.ts and bundle/v106.js (latest bundle in the repo). LIVE is loader v107; its code is in table bot_code_store and is NOT in the repo, so the live behaviour below is INFERRED from v106 and is not confirmed. Gate 1 entry stays FAIL.

## What the owner saw
Hi → Work menu; separate new-user Temple Doorway flow: language (Telugu) → name confirmation → Watcher → "registration success" → services list → దేవాలయాలు → stays in WhatsApp; menu returns to the same Watcher services. Never reached the app.

## Cause (from v106 source)
1. The word దేవాలయాలు / temple / గుడి / దర్శనం matches ENTRY (temple.ts:105) and starts the LEGACY Temple Doorway chat flow, not the Sanatana/Temple Circles screen.
2. Registration completion (temple.ts:372-379) saves role+registered_at and replies "✅ … You are all set." plus menuOf(user) — a LIST menu. It sends NO app link/CTA.
3. The only route to the app is one list row `td:web` ("🖥️ స్క్రీన్‌లో తెరవండి", last of ten rows, temple.ts:208/220), which sends a one-time CTA (webLink → /temple/space?c=…) labelled "సనాతన AI స్క్రీన్"/"Sanatana AI screen" — the old name, not "Temple Circles". Row 10 of a WhatsApp list is easy to miss, and the owner's tap on "దేవాలయాలు" (td:w_temples, temple.ts:483) just lists temples inside the chat.
4. Every menu return (menuOf) is the same list, so there is no loop break and no "go to the app" nudge.
5. Distinct path: the Hi-list row hm.temple (homemenu.ts:164) goes to /temple (redirects by device state), and hm.r.devotee goes to /temple/space — these are the Sanatana CTAs and were not the path tested.

## Exact patch proposal (NOT implemented; needs owner approval and the coordinator's version/deploy process)
A. temple.ts, registration completion: after `done`, append a CTA message from `ctx.ops.webLink(m.from,"space")` with button "Temple Circles తెరవండి / Open Temple Circles" and text that the button works once for 15 minutes; if webLink returns null send the existing "not available right now" text + menu. Keep `pending` invite behaviour (invite first, CTA after).
B. menuOf: move `td:web` to the FIRST row and rename "Temple Circles (స్క్రీన్)". Keep the 10-row limit by dropping nothing else (td:lang moves to row 10).
C. Returning registered users sending ENTRY words get one CTA message (webLink) before the list, instead of only the list (so second entry reuses their existing identity — the device key is made by temple_web_claim from the number; no re-registration).
D. Rename user-facing CTA labels from "Sanatana AI" to "Temple Circles" (owner's 8 Dec naming) in temple.ts and homemenu.ts.
E. Do not change temple_web_claim / SQL / tokens.

## Test plan
- temple_test.ts (Deno shim): registration completion returns [done, cta(url matches /temple/space?c=<24 hex>), …]; webLink null → fallback text, no throw; returning user + "దేవాలయాలు" → CTA first; td:web is row 1; invite code path still opens the invite then CTA; no medicine words; label test forbids "Sanatana AI".
- bundle rebuild + byte-check by the coordinator; WhatsApp real-device walk-through on the owner's Android (Telugu, new number): Hi → దేవాలయాలు → Telugu → name → Watcher → CTA visible immediately → tap opens /temple/space signed in → return later with ENTRY word → CTA, no registration.
- Screenshots (redacted) as evidence.

## Source/access blockers and owner action
- v107 source is not in the repo (bot_code_store only). Needed: coordinator exports v107 source to a branch, OR owner approves a read-only SELECT of bot_code_store id v107_b64 (not done), OR owner sends redacted screenshots of the exact messages. Until then A–D target v106 and must be rebased on v107 by the coordinator.
- Owner approval needed before any implementation, SQL, deploy.
