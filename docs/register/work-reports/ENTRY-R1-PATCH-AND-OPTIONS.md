# Entry R1 — smallest isolated correction, proof and click options (supervisor #7554142379) — PREPARATION ONLY
Branch `claude/temple-entry-r1` (cut from the frozen candidate branch; the candidate 798cfa81 is untouched). NOT merged, NOT deployed, no bundle rebuilt, no Meta/DB change. Source basis: bot v106 in this repo; **v107 is not available, so the junction is verified against v106 only — a v107 diff by the coordinator is a prerequisite before any deploy.**

## 1. The patch (4 lines changed + 1 new module)
- `whatsapp/smooth-responder-v36/newcomer.ts` (new): `newcomerTempleButton(m, lang, ops)`. Only for a number with **no finished chat registration** and an **exact devotee Temple word** (SPACE or ENTRY: Sanatana, temple, గుడి, దేవాలయం, దేవాలయాలు, సనాతన…). Returns the EXISTING `roleScreen("hm.r.devotee")` plain button: one `cta_url` message to the canonical public `https://rx-fingertip.lovable.app/temple/space` (no code, no claim, no phone, no query). Clears only that number's temple waiting step (`reg_*`), nothing else. Anything else → `undefined` (old behaviour).
- `handler.ts`: import + 3 lines calling it **immediately before `handleTemple`** (the exact junction: temple step previously answered the language question first). The result is returned directly = terminal: no further hook, menu, AI or bot question runs.
- `temple.ts`: `SPACE` exported (one word).
- Untouched on purpose: registered numbers (their signed-in SANATANA/TEMPLE SCREEN button), the **Pujari path** (TEMPLE SCREEN / WEB words are excluded, so Pujari keeps its existing strong sign-in: device key + per-action database check `temple_space_can`), invite codes `TD-…`, media, Flow replies, menu ids, STOP/START/ENGLISH/TELUGU (they never reach the hook chain, bot.ts:396-399), "Hi", Work, every other role.
- Label stays "సనాతన AI స్క్రీన్"/"Sanatana AI screen" (renaming to Temple Circles is a separate text change, not bundled).

## 2. Synthetic proof (local, mocked, no real sends) — whatsapp/smooth-responder-v36/newcomer_test.ts, run with scripts/bot-test.sh
Result: **409 passed, 0 failed** (404 before + 5 new).
- Stage 1 (direct cta_url): for 7 words, a new number gets exactly ONE message; payload via the real `outBody` is `interactive.type "cta_url"`, `action.name "cta_url"`, url exactly `https://rx-fingertip.lovable.app/temple/space` (no `?`/`#`), label ≤20, no list/buttons/flow, no state written.
- Stage 2 (stale state): number with `reg_name` + invite code state + name: the button wins; the only write is `{state:null,state_data:{}}` (no name/role/language/registered_at touched); control: the OLD `handleTemple` for the same input does NOT give the plain button.
- Stage 3 (boundaries): registered number untouched; TEMPLE SCREEN, గుడి స్క్రీన్, PUJARI, TD- codes, td: ids, hm.r.devotee id, Hi, 0, STOP, ENGLISH, TELUGU, free text, JOBS, SHOP, media, Flow reply all return `undefined`.
- Precedence: `planEntry` (Work/jobs/home/chemist) and `homeTap` do not claim any of the Temple words, so they reach the new step; `roleFromWords("Hi Sanatana AI")` = hm.r.devotee.
Not proven here: the full `handle()` pipeline with a real Hi-list tap, live Meta delivery, v107, any phone.

## 3. Public route check (local browser, Chromium Pixel 7 profile, stand-in network) — actual vs expected
Opening `/temple/space` with no stored key: navigation chain = `["/temple/space"]` (1 navigation, **no redirect, no loop**), final path `/temple/space`, no key in storage, page title "Temple Circles", no keyed/personal RPC called (a stand-in blocks the backend; public browse reads only). Expected = same. Earlier run of scripts/temple-entry-check.cjs (43/43, simulation) also covers the home showing a sign-in button instead of private data when signed out. Not tested: the live site, the Android shell, the WhatsApp in-app browser.

## 4. Click-by-click options (tap counts from the structure; none measured on a phone)
| Option | Steps for a NEW number | Taps after "Hi" | Status |
|---|---|---|---|
| A. Hi-list row (today's UI) | Hi → open list → tap "🛕 సనాతన AI" → button message → tap button → public Temple home | **3** (open list, row, button) | Works only after this patch (row path calls the same junction via SANATANA); unverified end-to-end |
| B. Typed word | type "సనాతన" / "temple" / "దేవాలయాలు" → button → tap | **1 tap after typing** | Works after this patch for NEW numbers; REGISTERED numbers: SANATANA/temple already give their signed-in button, "దేవాలయాలు" still opens the chat services list (unchanged; owner may want it mapped too) |
| C. Reply-button menu (≤3 roles) | Hi → tap role → button → tap | 2 | Not built; covers 3 roles only |
| D. QR / direct address | scan or open `/temple/space` → page | 0 bot taps | Page already public (§3); needs a QR and install note only |
Device-only profile: acceptable for browsing/private preferences only; public posts/join/bless need an abuse/privacy review first (not built).

## 5. Done / remaining / blockers / owner actions
Done: R1 patch + 5 tests + public-route check + this note (branch claude/temple-entry-r1).
Remaining: Y independent review (new/returning users, stale state, role selection, tap count, public/private boundary); v107 diff and rebase by the coordinator; bundle rebuild + byte-check (not done, repo bundles stay v106); real-Android retest of A and B; optional label rename; mapping of దేవాలయాలు for registered users; Pujari new-number path remains the old chat registration (no regression, no improvement).
Blockers: v107 artifact; Cloudflare logs; deployment is a bot code change + coordinator deploy even though no Meta/DB change.
Owner actions: (1) approve Y's review result; (2) later, separate approvals: coordinator bot deploy of a rebased v108, then app/merge decisions; (3) decide about registered-user "దేవాలయాలు" and the label rename. This note authorises none of them.
