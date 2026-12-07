# After the first WhatsApp tap, everything happens in the app (owner, 7 Dec 2026)

Owner: "first click on WhatsApp and next activity only on app screen … after logging in to bot all features should be
operated only in app, no going back to whatsapp bot".

## Done in this branch (app side, not merged)
- Mock interview now runs in the app: Jobs › సిద్ధం అవ్వండి › మాక్ ఇంటర్వ్యూ (/work/me?p=A3.1). Sector → 5 questions
  (type or 🎤) → score, what was good, what to improve, professional speech 0–5 → Try again. Questions and scoring are the
  bot's, byte for byte (src/lib/mock-interview.ts, test compares with whatsapp/smooth-responder-v36/mock.ts).
  Nothing saved or sent. Roadmap A3.1 target changed chat → app (roadmap v2 change list item for the Jobs lane).

## For the Coordinator (bot, NOT deployed)
- MOCK / ఇంటర్వ్యూ / practice: reply with ONE signed-in /go link to /work/me?p=A3.1 instead of the chat quiz.
  /work/me is already in GO_PATHS; the query part needs either wa_go_path_ok to allow `?p=` or a plain /work/me link
  plus "tap సిద్ధం అవ్వండి → మాక్ ఇంటర్వ్యూ". The friend link (wa.me?text=MOCK) then also lands in the app.

## Still continuing in chat (break the owner rule; each needs an app screen first, then a bot change)
| Flow | Bot | App screen today |
|---|---|---|
| Resume photo & certificate (A2.2) | RESUME | none (roadmap "part") |
| Business khata / orders / catalogue menu | v102 bizmenu | /business-app exists |
| Learn & Teach classes | v43 classes.ts | /learn-teach exists |
| Chemist desk TODAY / MONEY / DUES | v35 | /today, /rx-desk exist |
| Kids riddles | v38 | /kids exists |
| Temple flows | temple | /temple exists |
Where the app screen exists, the bot change is only "reply with the /go link".
