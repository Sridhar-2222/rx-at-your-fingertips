# Temple Circles entry plan: WhatsApp Hi → temple home, v1 (8 Dec 2026)

Docs only. Sources: entry audit (PR #743 comment 7532448219) and comment 7532690397 ("OWNER PRIORITY", no
`[SUPERVISOR→CLAUDE]` label; recorded, awaiting confirmation before code). Bot facts from the repo copy
`whatsapp/smooth-responder-v36/` (live bot v107 is held by the coordinator and may differ; not compared).

## Requirement
Direct Temple entry from the FIRST bot menu after "Hi", with a native URL button (or the shortest supported interaction).
No legacy page, universal landing, role selection, PIN or return to WhatsApp for public temple browsing. Open the
canonical Temple Circles home; open the right temple when it is known. Pujari Vedika first, Special Events visible.
Sign in only for protected actions, then resume. Test new/returning users and Android; keep other roles unchanged.

## Today (repo bot)
| Step | Code | Taps |
|---|---|---|
| "Hi" → one native **list** "Pick your role" | `homeMenu()` `homemenu.ts:112` | 1 (open list) |
| pick 🛕 devotee row | `HOME_ROWS["hm.r.devotee"]` | 2 |
| reply = **cta_url** button (with poster) to `https://rx-fingertip.lovable.app/temple/space` — public, no sign-in code | `roleScreen()` `homemenu.ts:103`, `ROLE_SCREENS` `:56` | 3 (tap button) |
| pick 🙏 pujari row → button to **`/temple?p=1`** (old screen) | `ROLE_SCREENS` `:57` | 3, wrong screen |
| typed TEMPLE / సనాతన → one-time sign-in button `/temple/space?c=` | `temple.ts:113`, `handler.ts:1383` | 1 after typing |

## WhatsApp platform limits (Cloud API interactive messages)
- A **list** message has rows only; it cannot carry a URL button.
- A **cta_url** message carries exactly **one** URL button (optional header image) and nothing else.
- Reply buttons (max 3) cannot open a URL.
So "Temple inside the first Hi menu" with one tap is only possible by sending the Hi answer as **two messages**:
first a cta_url "🛕 Temple Circles" (poster image), then the role list. Everything else stays as today.

## Plan
| ID | Change | Where | Owner of change |
|---|---|---|---|
| B1 | Hi answer = cta_url "🛕 Temple Circles" → `/temple/space` (public, no code) **then** the role list. Option: send the Temple button first only for new users and people whose last role was devotee/pujari (keeps G3 "last-used role first" for others) | bot `homeMenu()` | coordinator (సూత్రధారి) bundle |
| B2 | Pujari row → `/temple/space?v=pujari`; Nitya → `/temple/space?v=jeevana`; "Temple screen" → `/temple/space`; button text "Temple Circles" (not Sanatana AI / Temple Doorway) | bot `homemenu.ts:45,56-57,121,164`, `temple.ts:448` | coordinator |
| B3 | Temple-specific entry: when the bot knows the person's temple (circle member, TD code, temple word), the button URL carries `?t=<temple id>` | bot + web R4 | coordinator + web |
| W1 | `/temple?p=1`, `/temple?tab=nitya`, bare `/temple` forward to the right Temple Circles screen; event/card links stay (R1) | `temple-screen.tsx` | web (Claude branch) |
| W2 | Expired code keeps the saved sign-in (R2) | `space-screen.tsx` | web |
| W3 | `?t=` read and kept; protected action → sign in via WhatsApp → resume same view + temple (R3, R4) | `space-screen.tsx`, `space-app-tools.tsx` | web |
| W4 | Home order: పూజారి వేదిక → ప్రత్యేక కార్యక్రమాలు → rest (F0 + E0) | `space-screen.tsx`, `sanatana.ts` | web |
| W5 | The temple pages never show the "Back to WhatsApp" strip and never open WhatsApp by themselves (already true; add a test) | test | web |
Web slices W1–W5 need no database change and can ship before the bot; B1–B3 go to the coordinator as one note with
the exact lines above (no loader edits, no deploy by others).

## Acceptance tests
1. New user: "Hi" → first message is the Temple Circles button → one tap → Temple Circles home, logged out, Pujari Vedika first, Special Events second, no sign-in wall, no `/auth`, no PIN.
2. Returning user with a saved temple key: same tap → signed in, their temple shown.
3. Temple known to the bot → button opens `?t=<temple>` → that temple.
4. Protected action (join, RSVP, post) → sign-in via WhatsApp once → back on the same screen and temple.
5. Old links (`/temple?p=1`, `/temple?tab=nitya`, `/temple`) → right Temple Circles screen; `/temple?e=` / `?d=` unchanged.
6. Android: link opens in Chrome / installed PWA / Sanatani test app and keeps the sign-in; Back never returns to WhatsApp unless the person leaves the browser.
7. Other roles: Hi list rows for chemist, jobs, business, youth unchanged (bot tests `homemenu_test.ts`, `entry_test.ts`).
