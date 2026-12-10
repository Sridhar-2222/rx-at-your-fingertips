# Temple Circles — read-only functional inventory (proposal v1, 9 Dec 2026)
Method: static reading of `src/components/temple/space/*`, routes `temple_.*`, and a local run of the existing tests (`bun test` on sanatana/temple/consultations/pujari-circle/sadhana/yatra/sanatani-app: **166 pass, 0 fail, 17 files**). No production query, no device, no deploy. Classes: **W** working operation (writes/reads server through a checked function) · **R** read-only server data · **S** static content (fixed text in code) · **L** local-only (phone storage) · **P** proposed, no screen. "Evidence" is local-test only; **live evidence = none for every row** except the owner's S1–S5 visible-screen screenshots.

| ID | Feature / screen | Click → result | Class | Actor | Local evidence | Live evidence | Missing / note |
|---|---|---|---|---|---|---|---|
| FN-01 | జీవనం Jeevana (JeevanaView) | open → reflection / tithi festivals / daily routine / fun activities | S + L (3 localStorage uses) | any | `sanatana-content.test.ts` | S4 visible (day 6/15, 1/15) | day-counter source not located (see §F); no sharing |
| FN-02 | జ్ఞానం Knowledge (KnowledgeView) | open → reference lists, Gita seed, kshetra info | S | any | `sanatana-content`, `sanatana-kshetras` tests | none | static; no search/bookmarks; Vedas/Sanskrit rule applies only to consultations |
| FN-03 | సంప్రదింపులు → /temple/consult | find by 13 categories, book, My circle, consultant desk | W (every change via `sc_do`) | devotee / consultant | `consultations.test.ts`, SQL 99zzf, `sanatani-consult-ui-check.cjs` (stand-in data) | none | live DB state unverified |
| FN-04 | ఖగోళం · జ్యోతిష్యం → /temple/jyotisha | today's sky + advisers | R/S (route exists) | any | no dedicated test found | none | astronomy accuracy source ? |
| FN-05 | మహాదేవ్ (MahadevView) | open → rows to Temple Home, live darshan, daily programmes, and (admin) Pujari entrance | navigation hub, no own data | any / admin | `sanatana.test.ts` (partial) | none | **it is a shortcut page to other views, not a content page** |
| FN-06 | Voice (VoiceBar) | speak → opens a view; TTS te-IN | L (browser speech) | any | no test found | none | needs browser speech support; no stored audio |
| FN-07 | తీర్థయాత్రల సహాయం → /temple/yatra | plan, nearby temples, help | W/R (`yatra.test.ts`) | any | pass | none | accommodation/transport = guidance only; verify no booking claims |
| FN-08 | ప్రసిద్ధ క్షేత్రాలు (kshetras) | open → lists (jyotirlinga, panchabhuta, char dham) | S | any | `sanatana-kshetras.test.ts` | none | static |
| FN-09 | PilgrimageView (help_add "pilgrimage") | submit help request | W | signed-in | none specific | none | no pilgrim-help circle; no response SLA |
| FN-10 | యాత్రా బృందాలు (GroupsView yatra) | create/join by code, organiser accepts, trip-day location | W | signed-in | `temple-groups.test.ts` | none | location-consent flow unverified |
| FN-11 | నా గుడి పేజీ (TemplesView, local/national tabs) | choose temple → page, map, directions | R + W (suggest/add) | any / signed-in | `temple.test.ts` | none | duplicate-temple issue = release blocker |
| FN-12 | ప్రార్థన (LiveView) | open → live darshan or labelled recorded | R | any | `temple.test.ts` | none | authorised-source check by Pujari |
| FN-13 | కార్యక్రమాలు (DailyView) | read recurring programmes | R | any | `temple-updates.test.ts` | none | no alert; no cancel notice |
| FN-14 | ప్రత్యేక, పవిత్ర ఘట్టాలు (SpecialView) | read special events; rsvp/unrsvp (`act("rsvp")`) | R + W | signed-in for RSVP | `temple-updates.test.ts` | none | **no event circle, archive, alerts**; mala dharana / Karthika Pournami / annadanam have no dedicated type ? |
| FN-15 | యోగా · ధ్యానం · భజన (SadhanaView) | timer, mala counter | L (localStorage `SADHANA_KEY`) | any | `sadhana.test.ts` | none | not shared; no mala dharana/deeksha tracking beyond counter |
| FN-16 | సేవలు / వాలంటీర్లు (SevaView) | list needs, volunteer | W (via `act`) | signed-in | none specific | none | no coordination circle |
| FN-17 | విశ్వాసులు · స్నేహ వలయం (DevoteesView / circle) | join/leave circle, members | W | signed-in | `pujari-circle.test.ts` | none | **no "follow"**; two circle engines (CI-04) |
| FN-18 | గుడి సమూహం / భక్తుల సమూహాలు (GroupsView) | read/post in groups, report | W (`temple_group_do`) | signed-in; Pujari OK gate for temple | `temple-groups.test.ts` | none | audience labels not unified; no one composer |
| FN-19 | పూజారుల సమూహం (pgroup) | Pujari-only group | W | approved Pujari | `temple-groups.test.ts` | none | first Pujari approval pending (owner) |
| FN-20 | Ask the temple | question → cited answer or refusal | W (/api/temple-ask) | any | `temple-ask`, `sanatana-ask` tests | none | needs server key; unverified live |
| FN-21 | Pujari Control: today/live/daily/notice/special/help | create and publish updates, programmes, answer help | W (`temple_space_do`) | approved Pujari/admin | `temple-pujari`, `temple-updates` tests | none | additional controls last, per owner |
| FN-22 | Pujari: media (photo / video / YouTube via `media_add`) | add media | W | Pujari/admin | `temple-pujari.test.ts` | none | consent for people in photos not enforced in UI ? |
| FN-23 | Pujari: delegates, circle, sponsors, decor | delegate tool, devotee circle, sponsor box, home boxes | W | Pujari/admin | `pujari-circle`, `temple-decor`, `temple-home` tests | none | `added_by` privilege = release blocker |
| FN-24 | Membership / Family / Others / Support | static info + help request | S + W (`help_add` other) | any | partial | none | purpose of membership text unverified |
| FN-25 | Notifications (temple) | — | **P** | — | — | — | no screen; shell bell = shop pre-orders |
| FN-26 | Follow a temple, My feed, universal Community posts, event circle, archive, alerts, help/emergency circle | — | **P** | — | — | — | proposals only |
| FN-27 | Sharing, profile, language | share on Share tab / shell AccountMenu / shell language toggle | W/shell | any | none | S5 visible icons | shell features, not temple-specific |

## Counts (27 rows; FN-25/26 are proposals)
- By class: working operations (W or R+W) **14**; read-only server data (R) **3**; static (S) **4** (FN-01, 02, 08, part of 24); local-only (L) **2** (FN-06, 15); navigation hub **1**; proposed (no screen) **2**; unclassified/unverified route (FN-04) **1**.
- Evidence: local tests exist for **19** rows, none for **8** (FN-04, 06, 09, 16, 25, 26, 27 and part of 22). Live-verified: **0**. Owner-screenshot visible only: **FN-01, FN-27**.
- Release blockers recorded: `added_by` privilege; duplicate temples; official-claim wording.

## Next single feature to examine
**FN-14 Special Events (SpecialView + `temple_events`)** — it is the owner's central requirement (daily poojas vs special events, mala dharana, Karthika Pournami, annadanam, RSVP), has working RSVP but no lifecycle states, and decides the event-circle design. Examination will be static plus the existing tests; no owner test needed.
