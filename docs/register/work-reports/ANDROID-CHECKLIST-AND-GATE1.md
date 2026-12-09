# Android test sequence, Gate 1 reconciliation, Gemini test entry (9 Dec 2026)
## #745 vs #747 (exact candidates)
- #747 merged = main 101643e0 (live). #745 head 45234e74, based on OLD main 2893fc0b, still open, 9 files (temple-entry.ts + tests, space-screen.tsx, sanatana.ts, temple.tsx, space-app-tools.tsx, check script).
- Dry merge of #745 onto current main: AUTO-MERGES cleanly (space-screen.tsx, sanatana.ts, space-app-tools.tsx). On that merged tree: bun test src/lib 1964 pass / 0 fail; tsc 0 errors. Nothing was committed or pushed to main. #745 is NOT independently reviewed yet and is not in the live site.
- So the live site (#747) lacks #745's entry fixes (old /temple bot links forwarding, saved key kept on expired code, ?t= kept, Pujari-first home). The Android sequence below therefore tests LIVE behaviour first; #745 items are expected to fail until it is reviewed and merged.
## Android sequence (owner phone, Chrome, about 10 minutes; no credentials to anyone)
1 WhatsApp: tap the bot's temple link (or Hi -> Temple). Expect: opens https://rx-fingertip.lovable.app/temple... . Note the exact URL shown and whether it lands on /temple/space or old /temple (expected on live: old screen for ?p=1/?tab=nitya, fixed only by #745).
2 Press Back once, then the on-screen Home. Expect: Back returns to WhatsApp or previous page, no loop; Home shows Temple Circles.
3 Tap a temple, then reload the page. Expect: same temple still shown.
4 Seva tab -> help tab; Mahadev -> a sub-page -> Back. Expect: no loop.
5 Yatra page: tap 108 and 102 (dial screen opens, do not call). Expect: no /transport link.
6 Sign in from WhatsApp (Pujari or devotee). Expect: return to the same temple page; the Pujari door shows tools only after sign-in.
7 Mic: tap the voice button and say "శివ"; then say "ఆపండి". Expect: opens the page then stops. Note if no voice or mic prompt appears.
8 Share-to-app: share a photo from Gallery to the app (APK only). Record result; expected unknown (no SEND filter in APK).
9 Offline: airplane mode, open /temple/space. Expect: a message, not a blank page.
Record for each: pass/fail, screenshot, phone model, Android and Chrome version, how you arrived (WhatsApp in-app browser or Chrome).
## Safe Gemini test entry (existing key, synthetic text, nothing personal)
On the owner phone, signed in: Temple Circles -> "Ask the temple" -> type "What are the darshan timings?" (synthetic, public) and send. Record the exact outcome: an answer with numbered sources, or the exact error text (not set up / limit / provider error). Do not paste any key. The same screen uses the existing Google free key; no paid fallback and no new billing is touched. Result goes to WORK-STATUS as provider/model if shown, else "answered/not answered".
## Reviewer verdict on PR #745 exact head 45234e74 (9 Dec 2026): PASS
Scratch merge into main 101643e0 (aborted): bun test 1964/0, tsc 0. 12-check browser walk passed: old /temple links forward; ?legacy=1 and ?tab=store stay on old screen; sign-in code carried through redirect, claim made, code then removed from the address; ?t= kept; no open redirect; trace redacted and local. Not merged.
Notes: (1) Pujari door now first for every devotee: owner decision (narrower option: only for Pujaris or the ?v=pujari link). (2) With no temple chosen, special events say "no events announced"; should say "choose a temple" (fix held).
## Android sequence additions
10 Location: deny then allow the permission; expect a calm message on deny, no crash. 11 Camera photo upload (real photo, about 300 KB check). 12 Telugu voice playback (does the phone speak Telugu). 13 .ics alarm import into the phone calendar. Step 6 (return after sign-in) is EXPECTED TO FAIL on live until #745 merges. Run the Gemini test only after a temple is chosen.
## ONE concise Android checklist (owner phone; supersedes earlier lists; Chrome; note pass/fail + screenshot + phone/Android/Chrome version)
Live now: #747 and #745 (verified signed-out by Y, desktop browser only).
1 WhatsApp Hi -> Temple link: lands on /temple/space? Note URL. 2 Open /temple?p=1 from WhatsApp: lands on the Pujari view. 3 Press Back, then Home: no loop. 4 Pick a temple, reload: same temple. 5 Yatra: 108 and 102 dial screens (do not call). 6 Sign in from WhatsApp and return: same temple page, Pujari tools only after sign-in. 7 Mic: say "శివ" then "ఆపండి". 8 Telugu voice playback. 9 Location deny then allow. 10 Camera photo upload (about 300 KB) and a Gallery photo. 11 Share from Instagram/Gallery to Fingertip Vault (APK is expected not to be listed). 12 Airplane mode on /temple/space: a message, not a blank page. 13 Gemini: Ask the temple, choose a temple first, ask "What are the darshan timings?"; note the answer or exact error text. Known/expected: Pujari door is first (D1 change held); events with no temple say "no events announced" (D2 held).
