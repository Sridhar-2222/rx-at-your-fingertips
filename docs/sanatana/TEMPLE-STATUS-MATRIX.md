# Temple status matrix, one row per feature (CLAUDE X, 12 Dec 2026; supervisor 7642975295)

Every row is **unaccepted**. "Code found" means a file names the feature; it does not mean it works end to end. Commit = last commit touching that file. Live evidence: only what is written; "none" means not checked. Scope labels follow 7615459032 (proposed / later).

| # | Feature | Code (last commit) | Backend | Tests | Live evidence |
| --- | --- | --- | --- | --- | --- |
| 1 | Entry: WhatsApp /go to Temple | `src/routes/go.$code.tsx` (b525a9a7) | wa_go_* (live) | 99zp, 99zq; handler tests | endpoint 403/401 only; loader v113 read from production |
| 2 | Entry: Hi → Temple row → /temple/space | `whatsapp/smooth-responder-v36/handler.ts` (946b9cb8) | bot v113 (live, version 175) | handler tests (exact path) | none on a phone |
| 3 | /temple/space home, four doors | `src/routes/temple_.space.tsx` (9efe7583) | temple_space_* (live) | sanatana.test.ts | none |
| 4 | Pujari permissions | `src/components/temple/space/space-pujari.tsx` (1d67074e) | temple_space_do re-checks every action | 99zx_temple_pujari.sql | none |
| 5 | Pujari profile | `src/components/temple/space/space-pujari.tsx` (1d67074e) | temple_space_* | 99zx | none |
| 6 | Pujari committee | `src/components/temple/space/space-app-tools.tsx` (6471d970) | temple_space_* | not found | none |
| 7 | Pujari editor (central editors) | `src/components/temple/space/space-views.tsx` (47256f21) | temple_space_editors | 99zze_temple_central_help.sql | none |
| 8 | Temple details page | `src/components/temple/temple-place.tsx` (0bb1733e) | temple_* (live) | 99zv_temple_screen.sql | none |
| 9 | Temple photos | `src/components/temple/space/space-pujari.tsx` (1d67074e) | storage (temple) | 99zv | none |
| 10 | Programmes: six categories | `src/components/temple/space/space-updates.tsx` (ed445a33) | temple_space_* | not found per category | none |
| 11 | Ritual records | `src/lib/sanatana.ts` (b525a9a7) | not found | not found | none |
| 12 | Ritual schedules | `src/components/temple/temple-store.tsx` (0bb1733e) | temple_* | not found | none |
| 13 | Darshan: photo | `src/components/temple/space/space-views.tsx` (47256f21) | storage | not found | none |
| 14 | Darshan: video | `src/components/temple/temple-share.tsx` (0bb1733e) | temple_* (TD code events) | 99zv | none |
| 15 | Darshan: live | `src/components/temple/temple-share.tsx` (0bb1733e) | temple_* (YouTube link) | 99zv | none |
| 16 | Darshan: archive | `src/components/temple/space/space-views.tsx` (47256f21) | temple_space_* | not found | none |
| 17 | Darshan: timings | `src/components/temple/temple-place.tsx` (0bb1733e) | temple_* | not found | none |
| 18 | Pilgrimage searchable directory | `src/components/temple/discover.tsx` (c6e43aa9) | none (static, gate OFF) | temple-discovery.test.ts (14), gate CI | none (not merged) |
| 19 | Pilgrimage individual records | `src/lib/temple-discovery-data.ts` (519a2a1b) | none (static) | temple-discovery.test.ts | none |
| 20 | Traveller uploads | not found | not found | not found | none |
| 21 | Traveller help | `src/lib/sanatana.ts` (b525a9a7) | not found | not found | none |
| 22 | Dharma tile | `src/components/temple/space/space-views.tsx` (47256f21) | static topics | sanatana.test.ts | none |
| 23 | Jeevana tile | `src/components/temple/space/space-sadhana.tsx` (a235a347) | static | not found | none |
| 24 | Granthalu tile | `src/components/temple/space/space-views.tsx` (47256f21) | static | not found | none |
| 25 | Yoga (knowledge) | `src/lib/sanatana-topics.ts` (47256f21) | static; scope: later | not found | none |
| 26 | Astrology / Jyotisha | `src/lib/sanatana-topics.ts` (47256f21) | consultations (sc_*) | 99zzf_sanatani_consultations.sql | none |
| 27 | Palmistry | `src/lib/sanatana-topics.ts` (47256f21) | static; scope: proposed | not found | none |
| 28 | Vastu | `src/lib/consultations.ts` (b15533dd) | consultations (sc_*) | 99zzf | none |
| 29 | Astronomy | `src/lib/sanatana-topics.ts` (47256f21) | static; scope: proposed | not found | none |
| 30 | Panchangam | `src/lib/sanatana-content.ts` (220e7e45) | static | not found | none |
| 31 | Temple circle: create | `src/components/temple/space/space-groups.tsx` (b962730c) | temple_group_do (live) | 99zzk_temple_groups.sql | none |
| 32 | Temple circle: join | `src/components/temple/space/space-groups.tsx` (b962730c) | temple_group_do | 99zzk | none |
| 33 | Temple circle: feed | `src/components/temple/space/space-groups.tsx` (b962730c) | temple_group_do | 99zzk | none |
| 34 | Temple circle: moderation (Pujari OK) | `src/components/temple/space/space-groups.tsx` (b962730c) | temple_group_do | 99zzk | none |
| 35 | Pilgrimage (yatra) circle: create/join/feed/moderation | `src/components/temple/space/space-groups.tsx` (b962730c) | temple_group_do | 99zzk | none |
| 36 | Personal/devotee circle: create/join/feed/moderation | `src/components/temple/space/space-groups.tsx` (b962730c) | temple_group_do | 99zzk | none |
| 37 | Pujari circle | `src/components/temple/space/space-groups.tsx` (b962730c) | temple_group_do | 99zzj_temple_pujari_circle.sql | none |
| 38 | Circles from the bot | `whatsapp/smooth-responder-v36/tgroups.ts` (dc862762) | temple_group_wa (live) | 99zzl; tgroups tests | none |
| 39 | Ma Gudi UI (మా గుడి – మా దైవం – మా అనుభవాలు) | `src/lib/temple-discovery.ts` (c6e43aa9) | none | label test only | none: UI NOT BUILT |
| 40 | Directory categories beyond 3 lists | not found | none | none | none: NOT BUILT |
| 41 | Directory record fields: coordinates, photos, timings, official links | not found | none | none | none: NOT BUILT |

Next action for every row: an acceptance walk on the published site and Android, by the owner; rows marked NOT BUILT or not found need a build slice first.
