# Bharose Business Executive — Phase 1 audit and job cards (7 Dec 2026)

Owner's master job card: "Bharosa AI — Business Executive" (pasted 7 Dec 2026). This file is the Phase 1 audit and the
build order. Branch: `claude/business-executive-core`. Nothing here touches the live database, the bot or the site.

## 1. What already exists (reuse, do not rebuild)

| Piece | Where | What it already does | Job card section it covers |
| --- | --- | --- | --- |
| Business tables | `supabase/migrations/20261204200000_bharosa_voice_ai.sql` | `bz_businesses` (word, name, kind), `bz_staff`, `bz_kb` (topic/title/body/keywords), `bz_leads` (enquiry/booking/complaint), `bz_reports`, `bz_state`, `bz_tts_usage`; service-role functions | §10 tenant tables, §3 leads |
| Bot business engine | `whatsapp/smooth-responder-v36/bizvoice.ts` (+ 246-line test) | `BIZ <word>` entry, te/hi/en, answers only from `bz_kb`, booking/complaint saved as REQUEST, staff voice reports with YES, owner SUMMARY, HUMAN escalation, medicine/symptom guards, flag `bharose_voice_ai` | §3 support, §5 WhatsApp entry, §13 restrictions |
| Bot audio replies | `whatsapp/smooth-responder-v36/tts.ts` | Sarvam audio replies with daily cap (needs SARVAM_API_KEY; owner said 6 Dec only Gemini is used) | §4 (one-way only) |
| Public talk page | `src/routes/talk.$biz.tsx`, `src/lib/talk-biz.ts`, migration `20261206091000_biz_talk_page.sql` | `/talk/<word>`: browser speech-to-text + speech out, answers only from saved `bz_kb`, callback request with rate limits | §5 web link, §4 (record-then-answer) |
| Voice libraries | `src/lib/voice-*.ts`, `/api/voice-understand` (Gemini Flash) | Speech consent, read-back + confirm, voice shortcuts | §4, §9 |
| Hospital / chemist modules | `/hospital`, `/rx-desk`, Bharose Store | Existing role screens | §7 hospital |

## 2. Gaps against the job card

| Need | Status | Note |
| --- | --- | --- |
| Continuous two-way live voice (interruptions, Gemini Live) | **Missing** | Today: record → text → answer. Needs a server route that hands the browser a short-lived Gemini Live token; the API key never reaches the phone. |
| WhatsApp → live voice context transfer | **Missing** | Plan: bot creates a one-time session token (10 min) holding business id + last 5 turns; button opens `/talk/<word>?s=<token>`. |
| AI Training Centre (AI interviews the owner) | **Started (this branch)** | Industry questions, gap finder, progress, answer placement. Screen still to build. |
| Private rules store (discount limits, escalation contact) | **Missing — needs a migration** | Must NOT go into `bz_kb`, because `biz_talk_read` shows `bz_kb` to the public. New owner-only table + RLS. |
| Negotiation within limits | **Started (this branch)** | Pure rules + leak check. |
| Voice administration ("cardiologist after 5 PM tomorrow") | **Started (this branch)** | Sentence → proposed update → read-back → owner YES. Saving needs a `bz_availability` table (migration). |
| Six-option owner screen | Missing | Customer Support, Sales & Enquiries, Retention, Bookings & Requests, AI Training, Reports. |
| Retention (reminders, follow-ups with consent) | Missing | WhatsApp templates need Meta approval; follow-ups only after consent. |
| Management reports | Partly | `bz_summary` gives daily counts; lost-business reasons and missed questions still to add. |
| Industries beyond hospital/hotel | Data only (this branch) | Diagnostic, education, real estate, automobile, retail questions written. |
| Evaluation library (500 hospital scenarios etc.) | Missing | Synthetic only; kept separate from knowledge. |
| Ordinary phone calls | Out of scope here | Separate optional telephony module (paid provider) — needs owner approval. Browser voice does not answer normal calls. |

## 3. Done on this branch (Phase 3/4 core, feature flag OFF)

`src/lib/biz-exec/` — pure logic, no screens, no database change, no AI call:

- `industries.ts` — 8 industries, one engine; 11 core owner-interview questions + 3–4 per industry in Telugu, Hindi, English; questions only, nothing pre-filled; escalation marked private; clinical guard for hospital and diagnostic.
- `knowledge.ts` — the five knowledge layers; `canLearn` (customer words never learned unless the owner verifies); `gaps` / `nextQuestion` / `progress` (business goes live only when every required question is answered); `placeAnswer` (public `bz_kb` vs private store); `missedTopics` (unanswered customer questions, most common first, to ask the owner).
- `negotiation.ts` — owner sets standard price, permitted discount, minimum price, owner-approval switch; one counter step, then accept; below the limit asks the owner and promises nothing; every agreed price is only a request the team confirms; `leaksLimit` checks no reply says the minimum, the percent or that a limit exists.
- `owner-update.ts` — Telugu/Hindi/English sentence → proposed availability change (today/tomorrow/day after, after/before/between times, closed); read-back; only an authorised owner's YES saves.
- `flags.ts` — `VITE_BIZ_EXEC=on` turns it on; off by default.

Tests: `bun test src/lib/biz-exec` → 23 pass, 0 fail, 601 checks (incl. 162 negotiation replies checked for limit leaks in 3 languages). Nearby `talk-biz` / `talk-desk` tests still pass. TypeScript check of the new files with the repo's own tsconfig settings: clean.

## 4. Next job cards (in order)

1. **BX-1 Private rules + availability tables** (migration, additive, dry run first): `bz_rules` (price rules, escalation; owner-only RLS, never readable by anon), `bz_availability` (subject, date, window). Needs owner "apply".
2. **BX-2 Live voice** — server part DONE on branch `claude/bx2-live-voice` (switched off):
   - `/api/live-token` (no sign-in for customers): checks the switch, reads the business's saved facts with `biz_talk_read`, counts the call with `bz_live_claim` BEFORE asking Google (fails closed), then gets a one-use Gemini Live token whose instructions are LOCKED server-side (facts only, booking = request, no limits disclosed, hospital: no diagnosis/medicines, emergency → 108). Pharmacies are not allowed. One token = one call of at most 15 minutes, must start within 1 minute.
   - Migration `20261207062444_bz_live_voice_usage.sql` (additive; LIVE 7 Dec 2026 on owner "apply", dry run 8/8 first): `bz_live_usage` + `bz_live_claim` (per business per India day, service role only). SQL tests `99zzg_bz_live_voice.sql` 10/10.
   - Switch (Lovable secrets, owner): `BIZ_LIVE_VOICE=on`, `LIVE_VOICE_DAILY_CAP` (e.g. 20), optional `LIVE_VOICE_WORDS` (only these businesses get tokens; first test: `demo`) and `LIVE_VOICE_MODEL`. The page shows the button only for words in `VITE_LIVE_WORDS` (.env.production: `demo`). Uses the existing `GEMINI_API_KEY` and `RXF_SERVICE_KEY`.
   - BX-2b client DONE on branch `claude/bx2b-live-call`: green "📞 లైవ్ కాల్ / Live call" card on `/talk/<word>` (only when the build has `VITE_BIZ_EXEC=on`; old tap-and-talk mic stays as the fallback). Mic → 16 kHz PCM up the socket; AI voice 24 kHz played back; the AI stops talking at once when the caller interrupts; ends at 15 minutes or when Google says goAway; one line tells the caller their voice goes to Google's AI and nothing is recorded. Pure helpers `src/lib/biz-exec/live-audio.ts` (8 tests); browser check `scripts/live-call-ui-check.cjs` with stand-in socket/mic/token: 7/7.
   - Still to do: first real call (confirms the socket address and the locked-config behaviour), then owner phone test. Not built yet: reconnect with a resume handle for calls longer than ~10 minutes (Google asks sessions to reconnect about every 10 minutes).
   Original card:  `/api/live-token` (signed-in owner or valid talk session only) issuing a short-lived Gemini Live token; rate limit per business per day; spending cap. Then `/talk/<word>` switches to continuous voice behind the flag, keeping the current record-and-answer page as fallback.
3. **BX-3 WhatsApp → page context transfer**: one-time token from `bizvoice.ts`, last 5 turns, expires in 10 min; bundle to the coordinator (సూత్రధారి) — this session does not deploy the bot.
4. **BX-4 AI Training Centre screen**: one question at a time, voice or typing, photo/PDF/Excel upload read into drafts, owner verifies each draft; progress bar; uses `knowledge.ts`.
5. **BX-5 Owner home (six options)** + voice admin using `owner-update.ts`.
6. **BX-6 Demo businesses** with synthetic data: hospital (Surya Hospital demo copy), function hall, college.
7. **BX-7 Evaluation library**: synthetic scenarios in a separate folder, never loaded as knowledge.

## 5. Running-cost estimate (to verify before switching on)

- Typed answers and the current page: free (answers come from saved text; Gemini free tier only for wording).
- Live voice with Gemini Live native audio: audio is billed at about 25 tokens per second each way. At Google's paid audio rates this works out to roughly ₹1–3 for a 3-minute call. Testing fits in the free tier. **No paid key is switched on without the owner's approval**; a daily spending cap goes in BX-2.
- Normal phone-call bot: needs a paid telephony provider — separate approval.

## 6. Waiting on the owner

- Push access granted 7 Dec 2026 (owner "Allow GitHub push").
- WAITING-OWNER: "apply" for BX-1 when ready (additive migration, rollback lines kept).
- First live test ON (owner "go", 7 Dec 2026): settings live in code (`LIVE_DEFAULTS` in live-voice.ts: on, 5 calls a day, demo only); a Lovable secret with the same name overrides (BIZ_LIVE_VOICE=off stops calls). WAITING-OWNER: phone test on /talk/demo.

## 7. First live test result and widening (7 Dec 2026)

- Owner phone test on `/talk/demo`: call worked, answered details normally (confirms the Gemini Live socket address and locked tokens).
- Owner: "we are working with the app, not the bot — cancel all restrictions": pharmacy allowed (6 Dec exclusion lifted). Kept on purpose: answers only from saved facts, orders/bookings are requests, never suggest a medicine/dose/substitute for symptoms, prescription medicines against a valid prescription, 108 for emergencies, hospital: no diagnosis.
- Demo businesses added on live (test facts marked నమూనా సమాచారం): `hoteldemo` (hotel + function hall, 7 facts), `shopdemo` (electrical/paint shop, 5), `rxdemo` (pharmacy, 5).
- Calls: up to 30 minutes, with automatic reconnect (resume handle) when Google asks; token allows 3 connections. Daily limit 20 calls across the four demos (`LIVE_DEFAULTS`); page list `VITE_LIVE_WORDS=demo,hoteldemo,shopdemo,rxdemo`.

## 8. Businesses run from the app: switch, limit, owners, Training Centre (7 Dec 2026, owner "build it")

- Migration `20261207112123_bz_app_owners.sql` (additive; pending until the owner says "apply"): `bz_businesses.live_voice` (default off) + `live_cap` (default 20 calls a day), 4 more kinds (diagnostic, education, realestate, automobile), `bz_app_owners` (business ↔ app account), `bz_private` (escalation contact etc., never public), `biz_talk_read` gains `live`, `bz_live_claim` checks the switch and the business's own limit. Owner functions `bz_my_businesses / bz_owner_save / bz_owner_remove / bz_owner_live_off`; platform owner `bz_admin_list / bz_admin_create / bz_admin_add_owner / bz_admin_set_live`. SQL tests `99zzh_bz_app_owners.sql` (39). The four demo pages are switched on by the migration.
- Screens (signed in, open in bot-only mode): `/biz-exec` (my businesses: progress, live status, link, QR, stop live calls), `/biz-exec/train/<word>` (AI asks the industry questions one at a time; speak or type; check; OK saves; change/remove any answer; private answers marked 🔒), `/biz-exec/admin` (platform owner: create business, link owner by email, live calls on/off + calls a day). Pharmacy questions added to `industries.ts`.
- Server and talk page read the database switch; until the migration is live they fall back to the four demo pages at 20 calls a day each (`liveGate`, `FALLBACK_WORDS`).
- Delivery in 24 hours: create the business on `/biz-exec/admin`, link the owner's email (they sign in once first), owner trains on `/biz-exec/train/<word>` (or we fill it), switch live calls on with a limit, share `/talk/<word>` link or QR.
- Not yet: reading a price-list photo/PDF/Excel into answers; owner's six-option home; per-business call reports.

## 9. Self-service: owners register, train and go live themselves (7 Dec 2026, owner "build self-service")

- Migration `20261207122452_bz_self_service.sql` (additive; LIVE 7 Dec 2026): `bz_businesses.created_by / self_registered / held`; `bz_register(name, kind)` — any signed-in person, at most 2 businesses per account, link word made from the name (or `biz…`), starts with live calls off and 10 calls a day, the person becomes its owner; `bz_owner_go_live(word)` — only when profile, address, hours, contact, services, prices and the private escalation contact are saved, never while held; `bz_owner_rename`; `bz_admin_remove` (hidden, calls off). Platform owner: sees every business on `/biz-exec`; admin list shows who registered it and a 🆕 badge; switching a business off holds it (its owner cannot switch it back on); create works with an empty link word. SQL tests `99zzi_bz_self_service.sql` (37).
- Screens: `/biz-exec` register form (name + type buttons) → straight to training; go-live button appears when the required answers are in; rename. `/biz-exec/admin`: labels above inputs, link word follows the name until typed by hand, rename, hold, remove (asks twice).
- Delivery now: send the owner `https://rx-fingertip.lovable.app/biz-exec`; they sign in, register, answer, switch on and share their own link/QR. We only watch the list and hold or remove anything wrong.

## 10. Operational journey and pause (7 Dec 2026, owner job card)

- PR #697 merged; its live publication is unverified. No further deployment from this department until approved.
- The complete journey (registration → verification → knowledge → enquiry → voice/text → request → unanswered → human help → follow-up → feedback → outcomes → cost controls), 16 screens with buttons, roles and destinations, the audit and confirmed gaps, compliance (WhatsApp Commerce Policy, Schedule H/H1/X advertising incl. draft G.S.R. 861(E), Gemini free-tier data terms) and voice cost estimates are in https://claude.ai/artifact/KG3o1BTPPdcvgyneoFRMex.
- Correction to section 5: a 3-minute live call is about ₹3.5–6 on Google's paid tier (not ₹1–3); free tier ₹0; ~14 MB of the caller's mobile data.

