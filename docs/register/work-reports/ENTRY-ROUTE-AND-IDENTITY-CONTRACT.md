# Route and identity contract for the two-click entry (PLAN ONLY — no code, SQL, deploy or spend) — 9 Dec 2026
Baseline (owner/supervisor): Hi → click 1 = a role/service row → ONE URL button → click 2 opens the correct page, for EVERY role. Work-first card removed (E1 = direct role list). The post-registration-only CTA patch is rejected as insufficient and is superseded by this contract. Basis: bot v106 source and migrations in this repo; live v107 unverified.

## 1. WhatsApp list capacity (verified rule + source count)
A WhatsApp interactive list allows at most 10 rows in total. HOME_ROWS in v106 has 8 rows (chemist, my chemist, Sanatana/temple, pujari, jobseeker, employer, business, youth) → 2 spare. Roles needing a row but not yet on the list: Doctor, Hospital, Distributor, Patient, Kids, Papers/Vault, Learn&Teach, Groups. That is MORE than 2, so **overflow exists**. Options, none silently adding clicks: (O1) pick the 10 most-used rows and make the rest reachable by typed word/voice (0 extra clicks for people who type, text shown under the list: "Other: send DOCTOR, HOSPITAL…"); (O2) last row "More services" opening a second list = **+1 click for those roles (owner must accept explicitly)**; (O3) two Hi messages by role family (person / business) = +1 click. Recommended: O1 for the top 10 + O2 only for the remainder, with the extra click written in the owner-approved click table. Owner decision needed on which 10 rows.

## 2. Identity systems that already exist (reuse, do not invent)
| System | Mint | Claim | Lifetime | Used by |
|---|---|---|---|---|
| T: Temple device key | temple_web_link_svc(number) → 24-hex code (bot webLink) | temple_web_claim(code) → device token | code hashed (temple_hash), single use (used_at), expires_at; device token hashed, max 10 devices/phone, 90-day, temple_web_signout | /temple, /temple/space, /ananda |
| G: Go link | wa_go_create(number, path) service role, path ∈ GO_PATHS | /api/go → wa_go_claim → one-time magiclink token → verifyOtp | SHA-256 only stored, single use, 10 min, max 5 open per number | all other roles (Supabase session) |
Both: number proven by WhatsApp itself (bot sends the link to that number); no password/OTP typed.

## 3. Per-role contract (row → one URL button → page; identity; registration in app)
| Role (Hi-list row) | Row id | URL button opens | Identity | First-visit registration IN THE APP | Expired / used link |
|---|---|---|---|---|---|
| Devotee / Temple Circles | hm.r.devotee | /temple/space | T | language → name → role (Watcher/Uploader) card, 3 big buttons, skippable; saves to the same user row (temple_bot_users columns exist) — needs an additive RPC or existing op (TBD) | page button "Get a new link in WhatsApp" (wa.me/917842449808?text=TEMPLE) |
| Pujari | hm.r.pujari | /temple/space?v=pujari | T | none (admin rights checked by the database) | same, word PUJARI |
| Chemist AI | hm.r.chemist | /rx-desk | G | existing shop/team setup in app | same, word CHEMIST |
| My chemist (patient) | hm.r.mychemist | /my-shops | G | existing | same |
| Job seeker / Employer | hm.r.jobseeker / employer | /jobzone (Jobs doors are on hold by owner: contract only, no build) | G | existing | same |
| Business | hm.r.business | /business-app | G | existing create-business step | same |
| Youth | hm.r.youth | /screens | G | existing | same |
| Remaining roles (doctor, hospital, distributor, patient, kids, vault, learn&teach, groups) | to be assigned a row/word per §1 | their existing GO_PATHS pages | G | existing | same |
Rule for every row: bot reply = exactly ONE message with ONE URL button, no questions, no sub-menu; bot never asks language/name/role; language defaults from the WhatsApp profile/saved language and is changeable in the page.

## 4. Claim security contract (existing primitives; additions marked NEW)
- Single use + short life: T code 15 min, G code 10 min; both hashed at rest; used_at set atomically in the claim UPDATE (race-safe).
- Bound to number: code row stores the phone; claim returns that number's identity only. NEW (verify): page shows "signed in as ••••1234" (last 4) after claim so a forwarded link is noticed.
- No GET side effects: link previews must not claim (G does this: page POSTs to /api/go; T: confirm the claim is POST/RPC from the page, not on GET) — verify.
- Replay: second use → bad_code → new-link button. Cross-user: another person tapping a forwarded link claims it ONCE and gets the sender's identity — **residual risk of a forwarded link**; mitigation: 10–15 min life, one use, "signed in as ••••" line, one-tap "This isn't me" (signs out + revokes the new device). Owner to accept or require more.
- Expiry: expired code → bad_code → page shows the new-link button, never a dead end or a registration loop.
- Device tokens: hashed, max 10/phone, 90 days; sign-out must retry/revoke (open residual from the D-batch).
- Returning user: bot mints a new code for the number each tap; app reuses the existing profile (no registration card if already registered).
- Rate limits: max open codes per number (G has 5; T: confirm and add if missing) and bot-side per-number tap rate.

## 5. Test plan (plan only; to be built after owner approval)
SQL (dry-run first, separate approval): T and G claim — valid, expired, used, wrong number, malformed, concurrent double-claim, 11th device pruned. Bot (Deno): Hi shows role list (no Work card); every row returns exactly one message with one URL button and no registration call; fallback text when link minting fails; overflow rows follow §1; no medicine words. App (bun + browser): first-visit card shows only when unregistered, skip works, registered user never sees it; expired/used link shows the new-link button; "signed in as" line; "This isn't me". Real Android (Y): click count and seconds per role, new and returning, expired, used, forwarded link; screenshots labelled ACTUAL vs PLANNED.

## 6. Unknowns / access
v107 source (read-only export; no production SELECT without approval), Cloudflare logs, the exact first-visit RPC, whether T claim is POST-only. No implementation until source is verified and the owner approves a bounded implementation; merge and deploy are separate approvals.
