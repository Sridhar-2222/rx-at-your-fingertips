# Spec: WhatsApp main menu opens the app; unskilled labour stays in the bot

Status: DRAFT for the coordinator (సూత్రధారి). Nothing here is built or deployed. Written 6 Dec 2026 by Claude from the owner's decisions in `decisions.md` (6 Dec 2026 section). Only the coordinator edits the loader and deploys the bot; the owner gives the written OK before any deploy.

## 1. Owner decision (as stated, 6 Dec 2026)
- The bot shows only a main menu.
- Tapping a menu row goes to the matching page in the app.
- Only unskilled labour keeps its full flow in the bot (job details, voice note, summary check, proof).
- Other edits to the bot can wait.
- Owner question still open: skilled and qualified job seekers. Default in this spec: they go to the app (JobZone / Fingertip Pages), not the bot.

## 2. What changes in the bot (v36 code, as read on 6 Dec 2026)
- `homemenu.ts`: the "Hi" list (`HOME_ROWS`, `ROLE_SCREENS`) becomes the main menu. Rows that open a chat flow are removed from the menu. Keep the words in `roleFromWords` so typed words still work.
- Each menu row sends one message: the row's title plus ONE link to its app page (table in section 3). No sub-menus, no step-by-step flows, except the labour flow.
- Labour flow kept in chat: only the "Daily work & home help" category in `jobcats.ts` (construction helper, cook / kitchen helper, and the other unskilled subcategories there). Its steps stay as they are today (`hjres.ts`). Its known faults (experience years in the workplace line, "/month" added) are NOT fixed in this step, per the owner.
- Skilled, qualified and other job-seeker categories: one message with the JobZone link (`/jobzone`) and no chat steps.

## 3. Menu row → app page (targets as they are in code today; confirm each)
| Menu row (v36) | App page | Source |
|---|---|---|
| Chemist (`hm.r.chemist`) | `/rx-desk` | `ROLE_SCREENS` |
| Job seeker, unskilled (`hm.r.jobseeker`) | bot flow (labour) | this spec |
| Job seeker, other | `/jobzone` (+ `/p/<word>` when a page is named) | `ROLE_SCREENS` |
| Employer (`hm.r.employer`) | `/jobzone/employer` | `entry.ts` |
| Patient / family | `/my-health` | role-vault PAIRS |
| Doctor / clinic, Hospital | `/doctor`, `/hospital-desk` | role-vault PAIRS |
| Business / shop (owner) | `/business-app` | role-vault PAIRS |
| Customer | `/customer-app` | role-vault PAIRS |
| Driver / passenger | `/transport` | role-vault PAIRS |
| My papers | `/vault/documents` (File Bank) | role-vault PAIRS |
| Temple, Kids, Nitya Bhakti, Circles, Family safety | keep today's page or remove the row (owner to choose; see section 7) | `homemenu.ts` |

## 4. Blocker: our links are cut by the bot
- `chatonly.ts` (v36) removes every link to our hosts UNLESS its path starts with an entry in `KEPT_PATHS` (today: `/whatsapp-link`, `/temple`, `/driver`, `/circle`, `/ananda`).
- Paths the menu needs (`/rx-desk`, `/jobzone…`, `/my-health`, `/business-app`, `/customer-app`, `/transport`, `/vault…`, `/go/<code>`) are NOT on that list, so their links would be removed before sending.
- Options, coordinator to choose and test:
  a. Add the menu's page paths to `KEPT_PATHS` (simplest; keeps the safety net for every other page).
  b. Send the link as a button URL (as `entry.ts` already does for `/jobzone/employer`), if the sender does not apply the cut to button URLs. Verify on a test number first; do not assume.
- Whichever is chosen, a test must fail if a menu link is cut.
- Signed-in `/go/<code>` links (one-time, 10 minutes) are only needed where a page must open already signed in. Public role pages need no sign-in.

## 5. Rules that still apply
- WhatsApp Commerce Policy: no medicine orders, medicine lists, prescriptions or medicine payments in chat. Menu rows and links must name no medicine. Patient and chemist rows send a link only.
- Bot only sends links; the app does the work.
- Wording: say "page", "account" or "store", not "app", in new text (owner rule, 29 Nov 2026).
- Telugu first, English second, as the menu already does.

## 6. Tests (before any deploy)
- Every menu row maps to exactly one page or to the labour flow; no row has a dead link (checked against `routeTree` and `GO_PATHS` where used).
- A link to every menu page survives `stripPageLinks` (section 4).
- No menu or link text contains a medicine word (existing test pattern).
- Labour flow: unchanged output for its existing test cases (`hjres_test.ts`).
- Non-labour job categories: one JobZone link, no chat steps.
- Deno tests run with `npx -y deno@2.5.6 test` in the bot folder.

## 7. Decisions (taken by Claude on the owner's delegation, 6 Dec 2026; owner to say yes or no)
1. Menu rows: keep every row as it is today (Temple, Kids, Nitya Bhakti, Circles, Family safety, Language). Each one links to its existing page. Trim the menu after the phone test, not before.
2. Skilled and qualified job seekers: app (`/jobzone`). Bot does not ask them any questions.
3. Labour: voice notes stay in the bot. No voice input in the app for now.
4. Workers land on `/jobzone`. `/p/<word>` only when a page word is named.

## 7a. Earlier open choices (kept for reference)
1. Which menu rows stay (Temple, Kids, Nitya Bhakti, Circles, Family safety, Language)?
2. Skilled and qualified job seekers: app or bot? (Default: app.)
3. Labour flow: keep the voice note in the bot (default yes; app voice not decided).
4. Which page a worker lands on after the bot: JobZone (`/jobzone`) or Fingertip Pages (`/p/<word>`)?

## 8. Deploy and rollback
- Coordinator picks the version number and checks `bot_code_store`, the live loader and `main` before deploy (per HANDOVER). Next free version was v65 on 1 Dec 2026; re-check.
- Owner gives one written OK before deploy.
- Rollback: the currently live version, recorded before deploy.
- After deploy, on a test number: "Hi" → each menu row → link opens the page → labour flow works end to end.

## 9. Not in this spec
- Fixes to the job summary (workplace years, "/month"). Owner: later.
- Voice input in the app. Owner: not decided; keep voice in the bot for labour.
- Any change to the app pages themselves.
