# Entry R1 — next-correction proposal and option comparison (supervisor #7554507505) — PROPOSAL ONLY
Preserved: branch claude/temple-entry-r1 at f72362bb (R1 code unchanged); candidate 798cfa81 frozen. This document is docs-only, no code changes, no extension of the R1 patch. v106 source only; **v107 not available — all junction statements are v106 and unverified live.** Gate 1 stays open; R1 is narrow local proof, not completion.

## 1. Disclosure of the R1 branch patch scope (exactly)
Files: `newcomer.ts` (new), `newcomer_test.ts` (new), `handler.ts` (+4 lines: import and a call before `handleTemple`), `temple.ts` (one `export` on SPACE), `docs/…/ENTRY-R1-PATCH-AND-OPTIONS.md`. Effect: ONLY a number with no finished temple registration that sends an exact devotee TEXT word gets the plain page button. **It does not change:** registered users, the Hi list, any list-row tap id as such, Work, Pujari, other roles. The supervisor's point is right: the typed-word path alone does not meet the target.

## 2. Exact native payload (printed from the real `outBody`, number masked)
```
{"messaging_product":"whatsapp","to":"<number>","type":"interactive","interactive":{"type":"cta_url",
 "header":{"type":"image","image":{"link":"https://rx-fingertip.lovable.app/posters/sanatana.jpg"}},
 "body":{"text":"Open the Sanatana AI screen. All the work happens there."},
 "action":{"name":"cta_url","parameters":{"display_text":"Sanatana AI screen","url":"https://rx-fingertip.lovable.app/temple/space"}}}}
```
(Telugu variant: body "సనాతన AI స్క్రీన్ తెరవండి. అన్ని పనులు ఇక్కడే.", button "సనాతన AI స్క్రీన్".) So "plain link button" = a native cta_url interactive message with an image header, one body, ONE button; not a text link. Printed by a local test run only; never sent. Whether Meta accepts it live is shown only by existing production use of the same helper (unverified here).

## 3. Actual service selection IDs and what they do today (v106)
Hi list (homeMenu, 8 rows, id → role screen): hm.r.chemist → /rx-desk · hm.r.mychemist → /my-shops · **hm.r.devotee → /temple/space (word SANATANA)** · hm.r.pujari → /temple?p=1 (word TEMPLE SCREEN) · hm.r.jobseeker → /jobzone · hm.r.employer → /jobzone · hm.r.business → /business-app · hm.r.youth → /screens (word SCREEN CIRCLE).
A tap on a row is handled at handler.ts ~527-583: `roleFromWords(text) ?? text` gives the id; if the role has a `word` the bot runs that word through the hook chain (devotee: SANATANA, pujari: TEMPLE SCREEN, youth: SCREEN CIRCLE) and returns its reply only if it contains a button; otherwise the plain `roleScreen` button. So for hm.r.devotee the ID is NOT intercepted as an ID: it works only through the SANATANA word. R1 therefore also affects the row tap indirectly (the word reaches the new step), but this is unproven through the full pipeline.
Discrepancy to resolve with v107: v106 source answers a plain Hi with `planEntry` kind "home" (entry.ts:216) = ONE cta to HOME_PAGE `/work` ("భరోసే AI తెరవండి"), or the Work card in other states; the owner saw Work first. Which one runs live depends on state (jobsWaiting/pref) or on v107 — unverified.

## 4. Minimal next correction (PROPOSED, not built) for new AND returning devotees, by actual IDs
N1 (ID-level, deterministic): in the role block handle `rid === "hm.r.devotee"` directly: unregistered number → plain public button (what R1 does by word); **registered number → the existing signed-in `td:space` button directly** (call the temple ops `webLink`), skipping the legacy chat menu; both return terminal. This makes the row ID independent of the word path (reserved-ID principle) and covers returning devotees from the actual tap.
N2 (typed words for registered users): map ENTRY words (temple, దేవాలయం, దేవాలయాలు, గుడి, దర్శనం) to the same signed-in `td:space` button instead of the chat services list. Trade-off: removes the chat services list (live darshan, family poojas, blessings in chat) for registered devotees; those would exist only in the page. Owner decision.
N3: Pujari stays exactly as is (existing device key + per-action database authorization). STOP/START/language words and invite codes TD-… stay outside (verified: STOP/lang never reach the hook chain; codes keep their own path).
N4 (text only, optional): button/label "Temple Circles" instead of "Sanatana AI".
Tests to accompany N1/N2: a real-pipeline test that feeds the actual id `hm.r.devotee` (not the word) for (a) new number, (b) registered number, (c) stale reg state, asserts one cta_url, url, terminal, no state damage; plus registered ENTRY word cases.

## 5. Options compared — taps are counted with the list opener as a tap; no silent extra click
| Option | New or returning, Temple | Taps after Hi | Services reachable in 2 taps | Cost / trade-off |
|---|---|---|---|---|
| A. Native list (today) | Hi → open list → row → button | **3 (fails the 2-tap target)** | up to 10 rows but each costs 3 | Most services on one screen; the opener is unavoidable for a list |
| B. Reply buttons, max 3 | Hi → button → CTA button | **2** | only 3 services | Which 3? Today's Work card already uses all 3 for Jobs / Employers / Business, so Temple would displace one or need its own card |
| C. Two-tier reply buttons: [🛕 Temple] [💼 Work] [➕ More] | Temple: Hi → Temple → button | **2 for Temple, 2 for Work's card, 3 for its role; More → list → row → button = 4** | 2 services | Explicit extra clicks for everything under More; Work needs one more step to pick its role |
| D. Hi → ONE button to a web home (page-first; existing `HOME_PAGE` /work, button 'భరోసే AI తెరవండి') | Hi → button | **1** | all (selection happens in the page) | Moves service choice into the app (owner's earlier direction); bot has no menu; needs the page home to list roles; first-time identity in the page |
| E. Typed word → button | type word → button | **1 after typing** | any word | Needs the person to know the words; good for repeat users |
| F. QR / direct address / install | open page | 0 bot taps | all | Not a bot path; best for temples (posters) |
Overflow rule for A/C: >3 services cannot be reply buttons; the 10-row list cap applies to A (8 used today, 2 free). Any option that exceeds 2 taps for a role must be written into the approved click table as such.
My recommendation (for owner decision, not an action): D for first contact (1 tap), keep E for repeat users, keep A only as a fallback list; if the owner insists on a service choice inside WhatsApp with 2 taps, use B/C with three named services and accept the stated +1/+2 for the rest.

## 6. Owner decision needed (exact)
(1) Choose the first-contact pattern: D (Hi → one button to the web home), B/C (≤3 reply buttons, say which 3), or keep A (3 taps — fails the target). (2) For registered devotees: map ENTRY words to the signed-in page button (N2) or keep the chat services list. (3) Approve or decline N1 as the next bounded patch on claude/temple-entry-r1. Nothing here authorises code, merge, deploy, production SQL or spend. A real-Android retest only after the candidate is ready and v107 is compared.
