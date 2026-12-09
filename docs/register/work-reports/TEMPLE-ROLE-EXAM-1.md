# Temple role examination 1 (supervisor directive 7556387255, 9 Dec 2026)

Evidence types: **B** = browser observation (Chromium, Pixel 7 profile, local vite dev, every temple_* RPC answered by a stand-in; no live project, no WhatsApp, no real phone), **S** = simulated bot test (`bash scripts/bot-test.sh whatsapp/smooth-responder-v36`, 412 pass @ 49292e71), **I** = source inspection. **No real Android evidence exists.** Defects below were recorded, not changed.

| # | Role / auth | Entry | Click / ID | Expected → actual | Type | Result |
|---|---|---|---|---|---|---|
| 1 | new devotee, no account | WhatsApp "Hi" | tap "Open Bharose AI" | one cta_url → /screens, no Work card → matches (stale jobs step too) | S | PASS (local only; live v107 showed Work card per owner screenshot) |
| 2 | new devotee | word దేవాలయాలు / row `hm.r.devotee` | CTA | one public button → /temple/space, no registration question → matches | S | PASS (local) |
| 3 | registered devotee | same word/row | CTA | signed-in one-time link; link failure → public button → matches | S | PASS (local) |
| 4 | any | /temple, /temple?p=1, ?tab=nitya, ?legacy, ?e=, ?t= | page load | redirects to /temple/space(+view) or stays for legacy params → matches | B | PASS |
| 5 | saved key | /temple?p=1 | load | pujari view, key kept | B | PASS |
| 6 | code | /temple/space?c=<code> | load | claim → key stored; expired code keeps old key / clear message | B | PASS |
| 7 | devotee | home doors sanatani, yatra, gudi, pujari | click each; Back | same temple kept (?t=), reload keeps view, Back returns home | B | PASS |
| 8 | devotee | Special Events, temple chooser (0/1/2 temples) | select temple | explicit pick stored, auto-pick not stored, events follow pick | B | PASS |
| 9 | any | all /temple* URLs | load | never navigates to WhatsApp | B | PASS |
| 10 | Pujari | TEMPLE SCREEN / PUJARI word | — | strong sign-in untouched; not intercepted | S | PASS (local) |

Result: 43/43 browser checks (`scripts/temple-entry-check.cjs`) + bot fixtures green.

**Not examined / blocked (precise):** real Android + WhatsApp delivery (no device); Cloudflare logs (no access); live v107 behaviour (source export pending, Z); inside-page operations needing the live database (posting an event, blessing, groups, consultations) — need an isolated staging Supabase project, none provided; Pujari writes (temple_space_do) only stand-in answered here.
**Defects recorded (unchanged):** (a) live bot answers Hi with the Work card (owner screenshot 20:38) — fixed only on the dev branch; (b) sign-out does not revoke the server-side device key (≤90 days); (c) no-code event invitation fallback missing; (d) Android assetlinks.json absent.
