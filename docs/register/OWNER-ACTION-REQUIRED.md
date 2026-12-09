# Owner action required — consolidated (started 2026-12-09; dated history below, never overwritten)
Rule: work continues independently on everything that does not need the owner. Each item says whether it blocks anything.

| # | Action | Why | Urgency | Where | Expected result | Blocks development? |
|---|---|---|---|---|---|---|
| O1 | One live Android screenshot after tapping Sanatana AI in WhatsApp: exact URL in the address bar, WhatsApp browser vs Chrome, phone model, Android and WhatsApp versions | Gate 1 live acceptance (exact route/container) | normal | phone | evidence for Gate 1 | No |
| O2 | Provide the Cloudflare build log for build 31b17731 | Gate 1: cloud build failure cause unknown (local build passes) | normal | Cloudflare dashboard (blocked for the agent) | cause of cloud build failure | No |
| O3 | Decide the final Telugu/English name (Temple Circles / Sanatana AI / Temple Doorway) | three names, two entrances | normal | PR #743 | one name for visible rows and bot | No (blocks bot row proposal only) |
| O4 | Approve the first Pujari (archaka) | Pujari controls cannot be used by anyone | low (Pujari control is last) | owner process | one verified Pujari | No |
| O5 | Supply approved source text for mala dharana / deeksha instructions and Shiva prayers | no approved source found; will not invent | low | PR #743 | content can be added | No |
| O6 | Decide: deity-filtered Shiva temple list; hide/relabel the shop bell on temple pages; follow vs join wording; photo-consent rule; event archive period; web push later or not | design decisions listed in the product proposal | normal | PR #743 | scope confirmed | No (items wait, others continue) |
| O7 | Separate explicit approval for any merge, publish/deploy, spend, production or settings change | standing rule | n/a | PR #743 | — | Only for those actions |

History: 2026-12-09 created from supervisor 7541559821.

## Update 2026-12-09 (later)
| # | Action | Why | Blocks development? |
|---|---|---|---|
| O8 | Name the scholar and the first 5–10 Gita verses for a pilot release (Knowledge) | search shows only scholar-released text | No |
| O9 | Approve or decline the two proposals: direct pilgrimage-help item (alt: button inside /temple/yatra) and festival detail page (front-end only first) — `docs/register/proposals/` | navigation/scope changes need approval | No (other defects continue) |
| O10 | Coordinator: confirm whether the library migrations are applied live (no production query by the agent) | whether search can work | No |
| O11 | Decide whether /transport and /ananda re-open in bot-only mode (KEPT_SECTIONS); until then both stay hidden and temple pages must not link to them | dead-end screens found by test (56d3f3f8) | No |
| O12 | Volunteer sign-up / donation / charity action for Seva (needs a migration) and a real devotee-circle feature; renaming did not close these | benefit gaps T4.7/T4.8 | No (implementation on hold anyway) |
| O13 | Provide bilingual, source-backed rows for kshetra "how to reach", stay, food, timings (no invented listings); curated rows need Telugu and Latin spellings | T3.1.4/5, T3.2.2, search scripts | No |
| O14 | Android phone test matrix for PWA/APK share, limits and push (A1.1 §5); confirm push secrets exist by NAME only; decide APK incoming-share work | A1/A1.1 | No |
| O15 | Gate 1 evidence: PR745 Cloudflare build logs and the exact real Android route/container | supervisor 7543199362 | YES — no new implementation until accepted |
| O16 | Decide retention of stale yatra coordinates (closed/hidden groups never wiped; never returned by the API) and approve the seven missing SQL tests (T3.3.4 report) after the hold | data retention + test coverage | No |
| O17 | Decide whether the main share path (/share-receive) must tell the person how many files were dropped (oversized/over count); vault path already does | silent drops, A1.1 | No |
| O18 | Approve the one-line fix: Temple Circles sign-out must also call temple_web_signout (device key currently valid 90 days after "sign out"); optionally add a confirm step — after the hold lifts | security (T1.15) | No |
| O19 | Decide: hide or relabel the shell "లాగిన్" link on /temple/space (it opens the main Supabase sign-in, not the WhatsApp device-key sign-in) | confusing entry (T1.10) | No |
| O20 | Decide Pujari verification policy: how the first temple owner is verified, how ownership is transferred or a wrong owner corrected, and the duplicate-temple rule; approve SQL tests for delegate expiry/scope after the hold | T5.11/T5.12 | No |
| O21 | Decide who may edit a temple's name, town and map location (today only the original adder via save_temple; approved Pujaris can edit deity/about/timings/festivals only) and how ownership moves when the adder leaves or is wrong | T5.11/T5.12 governance gap | No |
| O22 | Decide whether a devotee's phone number should be visible to every temple admin in the help queue (today: yes, by design) or only after the devotee agrees; also an undo for hidden devotee information and an in-app reply/note | privacy and moderation (T5 pass 3) | No |
| O23 | Devotee reports expire 6 h after creation; approving later shows nothing and gives no message. Approve a fresh expiry? Also list hidden items so a mistaken hide can be undone (server already allows it) | moderation (T5 pass 3, reviewer) | No |
| D1/D2 | DECIDED 9 Dec 2026 (owner via supervisor 7546067251): Pujari entrance side by side with the other entrance; events with no temple show "Choose a temple" then return to events. Implementation held until the gate and a new authorisation. | design | No |
