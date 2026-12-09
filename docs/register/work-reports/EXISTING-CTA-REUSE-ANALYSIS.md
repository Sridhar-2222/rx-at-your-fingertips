# Why the existing native URL button (Meta cta_url) is not used immediately — read-only analysis (supervisor #7553082032)
No implementation, deploy, SQL or spend. All findings are from bot v106 source in this repo (whatsapp/smooth-responder-v36); live v107 is NOT verified, so nothing below is claimed as the live cause. Evidence type: SOURCE TRACE, not a phone test and not a log.

## 1. The existing helper and payload (verified in source)
- Type: `Out.cta?: { button: string; url: string; image?: string }` (bot.ts:274-275).
- Payload: bot.ts outBody (bot.ts:327-333) turns it into a WhatsApp `interactive` message of type **`cta_url`** (`action.name = "cta_url"`, `display_text` ≤20 chars, https URL only, optional image header, body ≤1024). It is a normal session message to a person who has just written to the bot — **no message template**.
- Call sites (grep `cta: {`): homemenu.ts ×5 (roleScreen :107, nitya :125, family :134, fingertip :144, screenButton :168), temple.ts ×4 (:276 Drive, :442 Ananda, :448 td:space, :454 td:web), entry.ts ×6, bizbot.ts ×2, and chemai/drivers/circles/kids/hjres/autos/bizvoice. So the button exists, works in many paths, and is already sent today.
- **Does it need a new Meta approval? Nothing in the code suggests so:** the same cta_url payload is already emitted in production-path code for other roles, and the owner reports other role buttons open pages. I cannot see the Meta console or live logs, so "no new approval" is inferred from code, not confirmed.

## 2. Availability vs invocation vs authentication (kept separate)
| Layer | Status | Evidence |
|---|---|---|
| Native CTA available | YES | bot.ts:327-333, many call sites |
| CTA invoked on the temple tap path | **NOT for a new number** | below |
| Authenticated link (one-time code) | **Cannot be minted for an unregistered number** | below |

## 3. Precedence at the temple junction (verified in source)
1. Role-row path (handler.ts:562-583): for hm.r.devotee the bot runs `hookInner({text: spec.word})` (word SANATANA) and returns the result only if it contains a cta; otherwise falls back to `roleScreen` (plain CTA).
2. That `hookInner` reaches `handleTempleMain` (temple.ts:265+). Order inside it: delete → leave/exit → report → **`if (!u) { saveUser(state "reg_lang"); return [regLang()] }` (temple.ts:306-309)** → `if (!u.registered_at) return registration(...)` (:317) → ONLY THEN `if (web) td:web`, `if (space) td:space` (:323-324).
3. Therefore for a number with no temple row (new) or an unfinished registration, the words that map to the CTA (SANATANA, TEMPLE SCREEN, గుడి, దేవాలయం…) are consumed by registration BEFORE the CTA branch is reached. The reply is a language prompt (buttons, not a list), so handler.ts:571 (`res.some(o=>o.list)`) does not discard it and the junction returns the registration prompt instead of the button. Side effect: a `reg_lang` state row is saved, which then captures typed text for up to 30 minutes (junction J2).
4. For REGISTERED numbers, "SANATANA"/"temple" reach td:space and get the CTA; but the plural **"దేవాలయాలు" is in ENTRY (menu) and not in SPACE**, so it opens the chat services list, not the button (temple.ts:105 vs :113). The owner's "దేవాలయాలు" tap/word lands here.
5. Even if the CTA branch were reached, `webLink` calls SQL `temple_web_link_svc(number)`, which **returns NULL unless the number already has a temple_bot_users row with registered_at set** (migration 20261130141821:122), and then the bot answers "not available right now". So for new numbers the authenticated link is impossible until registration is done in chat — the root dependency.
This is a trace of v106; whether v107 changed any of it is unverified.

## 4. Minimum reuse patch (NOT implemented; for owner decision) — no new architecture
- **R1 (bot, no SQL, immediate two-click for the Temple row):** for hm.r.devotee (and hm.r.pujari) do not run the temple handler at all; return the existing `roleScreen` plain CTA (homemenu.ts:103-108, URL /temple/space or /temple?p=1). The page is public, works signed-out, and has its own "Sign in with WhatsApp" button (bot-only flow). Result: Hi → row → button → page = 2 clicks, no registration in chat, no state row. Limit: opens browsing, not yet a signed-in identity.
- **R2 (bot, small):** make the CTA words win for every number — move `web`/`space` ahead of the `!u` / `!registered_at` branches only if minting works (needs R3), and add the plural దేవాలయాలు/దేవాలయాల to SPACE.
- **R3 (SQL, one additive function, needs separate SQL approval + dry run):** a variant of temple_web_link_svc that, for an unregistered number, creates a minimal temple_bot_users row (registered_at now, role watcher, display_name null, language default) and mints the code. The app then fills name/language/role with the EXISTING temple_web_profile(token, name, language, role) (already used by src/lib/temple.ts saveProfile) via a first-visit card. After R3 the signed-in button works for new numbers too.
- **R4:** CTA label "Temple Circles తెరవండి" instead of "Sanatana AI".
Order: R1 first (zero SQL, fixes the owner's reported dead end for the row), then R3 + app card for signed-in identity; R2/R4 follow. Sensitive roles still need the recipient-bound verification of the earlier contract.

## 5. Click-by-click evidence status
Planned clicks per R1: (1) "Hi" → role list; (2) tap "🛕 సనాతన AI" → message with button; (3) tap button → /temple/space. The role-list steps (1-2) already exist; step 3 is the CTA. Observed-on-phone evidence of the failing path is the owner's row table in ANDROID-ENTRY-CLICK-BY-CLICK.md. No new phone evidence exists for R1; no timing measured.

## 6. Blockers
v107 source/diff (read-only export; no production SELECT without approval), Cloudflare logs, one real-phone retest after any change. A local Deno handler test with a stand-in "new number" can confirm the trace without touching production — proposed, not run.
