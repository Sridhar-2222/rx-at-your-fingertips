# Temple status matrix (CLAUDE X, 11 Dec 2026, answer to supervisor review 7634853342)

Evidence levels: **test** = automated test in repo; **headless** = Chromium check in a container; **live** = checked on the published site or the live bot; **none** = nothing checked. "Not measured" means exactly that. No row is owner-accepted.

| Area | Route / place | Commit | Backend | Tests | Live evidence | Next action |
| --- | --- | --- | --- | --- | --- | --- |
| Discovery list (Jyotirlinga, Pancharama, Shakti 18) | /temple/discover | #780 draft (this branch) | none: static staged data, preview gate OFF by default | test (14), headless (gate off/on, variant, same place, Back, Home), build check `scripts/discovery-gate-check.sh` | none (not merged) | field review of records; licensed photos with attribution; Amararama district and variant sources |
| Entry from WhatsApp /go | /go/$code | main | wa_go_* (live) | test (wa-go.test.ts, SQL 99zp/99zq) | live endpoint 403/401 only; no phone journey | real Android journey by owner |
| Temple tap in bot (v113) | bot handler | main, version 175 | live | Deno handler tests | live endpoint checks only | phone test Hi → Temple → Back/Home |
| /temple/space home, doors | /temple/space | main | temple_space_* (live) | partial | none in this session | acceptance walk |
| Six bot/security fixes (7615459032) | bot | — | — | not all evidenced | none | list each with test link; still open |
| My Temple, Pujari profile/committee/editor | /temple/space | partial in main | partial | partial | none | not accepted |
| Programmes, ritual schedules, Darshan photo/video/live/archive/timings | /temple, /temple/space | partial | partial | partial | none | not accepted |
| Traveller uploads/help | — | — | — | — | none | not built |
| Dharma / Jeevana / Granthalu, knowledge scope | — | — | — | — | none | not built |
| Three circle types: create/join/feed/moderation | /temple/space groups | main | temple_group_do (live) | partial | none | acceptance walk |
| Ma Gudi (మా గుడి – మా దైవం – మా అనుభవాలు) | label constant only | #780 | none | test (label) | none | UI not built |
| History, darshan, travel, accommodation, annadanam, official links | — | — | — | — | none | not built |
| Divya Desams, Char Dham, Panchabhuta, Ashtavinayak, Navagraha, rivers, regional directories | — | — | — | — | none | not built (next source slices) |
| Voice, nearby, itineraries, save/share | — | — | — | — | none | not built |
| Discovery database and bot wiring | — | — | — | — | none | not built; needs owner OK for migration |
| Build checksum, Cloudflare check relevance | — | — | — | — | Cloudflare `Workers Builds` fails on every commit; not a required check | owner decision |

Search: haystacks are now built once per record (not per query). Measured only on 35 records in a container; no claim at scale.
