# Entry architecture and implementation-ready patch plan (owner correction, 9 Dec 2026) — PLAN ONLY, nothing changed
Gate failure recorded: GATE 1 ENTRY = FAIL (real Android, 18:06–18:13 IST). Durable requirement: **Hi → click 1 (pick the service) → native URL button (CTA) → click 2 opens the right page.** No registration, language/name/role questions, sub-menus or loops in chat; those move into the page. Source read: whatsapp/smooth-responder-v36 (bundle v106). Live = v107, NOT in repo → live behaviour inferred.

## 1. Where today's entry breaks the rule (from source)
| # | Finding | Source | Effect |
|---|---|---|---|
| E1 | "Hi" first shows the **Work** menu ("Which one is you? … ➕ Other services: send 0") — an extra step (typing 0) before the role list | entry.ts:67 | Hi → Work default conflicts with "Hi → click 1 service". Must be decided explicitly (below) |
| E2 | Role list (homeMenu) already does click 1 → CTA for most rows (ROLE_SCREENS / roleScreen) | homemenu.ts:103-118 | Correct pattern; keep |
| E3 | Temple words (ENTRY: temple/దేవాలయాలు/గుడి/దర్శనం) and row hm.temple start the LEGACY Doorway chat flow: language → name → Watcher/Uploader → "all set" → list menu, no CTA | temple.ts:105, 340-380 | The failure the owner hit |
| E4 | Legacy menu has 10 rows; the app row td:web is last and labelled "Sanatana AI" | temple.ts:204-220 | Hidden, old name |
| E5 | Service and sub-service navigation (temple list, visits, poojas, blessings…) is done as chat lists | temple.ts:483+ | Menu convergence/loop |
| E6 | Other roles (jobs, chemist, patient, business, youth) use CTA rows but several rows still open chat sub-flows (classes, circles, family) | homemenu.ts LEGACY_ROWS | Same class of defect |

## 2. Target architecture
1. **Bot = doorbell only.** Hi → ONE native list of services/roles (rows named by service). Tap → ONE message with a single URL CTA button (one-time link, 15 min) to the right page. No further questions in chat for any role.
2. **First-time identity in the page.** Language, display name and role (watcher/uploader) are asked on the page after the CTA opens it. The CTA's one-time code (temple_web_claim / wa_go_claim, already existing) proves the WhatsApp number; the page creates/updates the profile and stores the device key. No Supabase Auth email needed (existing design).
3. **Returning user = same two clicks.** Identity is reused from the number: the CTA code is minted for the number every time (webLink / wa_go_create), so a returning user lands signed in without registration. If the link has expired the page shows ONE button "Get a new link in WhatsApp" (wa.me with the service word) — never a dead end.
4. **Legacy chat flows frozen:** ENTRY words and old rows no longer start the Doorway chat; they answer with the same CTA (E3). Chat registration code stays in the repo, unused (rollback by flag).
5. **Work default (E1) — decision needed from owner:** (a) Hi shows the role list directly (Work becomes one row; 0 extra clicks → matches "Hi → click 1"), RECOMMENDED; or (b) keep Work as default for first-time users only. Not silently retained.

## 3. Implementation-ready patch plan (needs owner approval + coordinator deploy process; NOT done)
**Bot (whatsapp/smooth-responder-v36, rebased on v107 by the coordinator):**
- entry.ts: Hi → homeMenu directly (option a) or flag ENTRY_WORK_DEFAULT=false.
- temple.ts: on ENTRY words and td:* taps → `[cta(webLink(m.from,"space"))]` with label "Temple Circles తెరవండి / Open Temple Circles"; registration path (regLang/regName/regRole) behind flag LEGACY_DOORWAY=false; fallback text + menu if webLink is null.
- homemenu.ts: LEGACY_ROWS that open chat sub-flows → CTA rows; rename "Sanatana AI" labels to Temple Circles.
- Tests: temple_test.ts, homemenu_test.ts, entry_test.ts (Hi shows role list; each row yields exactly one CTA; no `registration` call; no medicine words; old-name label test).
**App (this repo):**
- /temple/space first-visit card (language → name → role, 3 big buttons) after temple_web_claim returns `{registered:false}`; saves via an existing temple_space_do op if present, else a NEW additive RPC (needs SQL approval; see below). Skippable; never blocks viewing.
- Expired/used link screen: single "Get a new link in WhatsApp" button (wa.me/917842449808?text=<service word>), no loop.
- Tests: bun tests for the first-visit gating + expired-link copy; browser script scripts/temple-entry-check.cjs extended (stand-in RPCs).
**SQL (needs separate approval):** possibly one additive function to store language/name/role from the page for a claimed number (temple_bot_users already has columns display_name, language, role, registered_at). No change if an existing RPC covers it — to be confirmed from v107/RPC list.

## 4. Test matrix (for Y: click count and latency)
New user / returning user / expired link / used link (second tap) / link opened in a different browser / offline / Telugu & English. Record clicks from "Hi" to the page (target 2), seconds from tap to page, and that no registration question appears in chat. Real Android required (Gate 1); stand-in browser runs are not evidence of the phone.

## 5. Source access and dependencies (for Z) and exact approvals needed
- v107 source: coordinator export OR owner-approved read-only SELECT on bot_code_store (id v107_b64) OR redacted screenshots. Not done.
- Deploy: coordinator only (loader pin, bot_code_store row, byte-check, 403/401/403); owner approval for one deploy; rollback v107.
- App publish: owner's explicit word; SQL only if §3 requires it, dry-run first, separate approval.
- Decision E1 (a or b). No spending.
