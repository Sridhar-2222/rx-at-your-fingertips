# Temple Circles register — atomic rows (proposal v0, 9 Dec 2026)

Evidence base: bot bundle `whatsapp/smooth-responder-v36` (live v107 pin), `src/lib/sanatana.ts`, `pujari-circle.ts`, `consultations.ts`, `src/components/temple/space/*`. Live evidence column is **none** for every row (no device trace yet).

## A. WhatsApp entry
| ID | Parent | Label | Click/action | Next screen | Source | Status | Test | Live | Blocker | Next |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-E01 | — | "Hi" | user sends Hi | role list (owner screenshot 9 Dec showed Work submenu) | bot homemenu | implemented | bot tests | none | discrepancy D1 | reviewer trace |
| TC-E02 | E01 | "0" | send 0 | back to role list | bot | implemented | unverified | none | no evidence | trace |
| TC-E03 | E01 | 🛕 సనాతన AI / Sanatana AI (`hm.r.devotee`) | tap | one-time /go → `/temple/space` | bot, wa_go | implemented | wa-go.test | none | label ≠ page brand (D2) | owner naming |
| TC-E04 | E01 | Pujari row (`hm.r.pujari`) | tap | `/temple?p=1` (OLD screen) | bot | implemented | — | none | D3 | redirect R1/R5 (#745) |
| TC-E05 | E01 | 🛕 గుడి వాకిలి / Temple (`hm.temple`) | tap | `/temple` (old) | bot | implemented | — | none | D3 | same |
| TC-E06 | E01 | "Temple Circles" entry | — | — | absent from bot | missing | — | — | D2 | supervisor decision 7540681359 |
| TC-E07 | E03 | login | /go code → verifyOtp | signed-in page; PIN set once | `/api/go`, `/api/pin` | locally tested | 99zp, 99zq | none | live untried on Android | device evidence |

## B. Temple Circles home (`/temple/space`)
| ID | Parent | Label | Action | Next | Source | Status | Test | Live |
|---|---|---|---|---|---|---|---|---|
| TC-H01 | — | four doors grid "నాలుగు ద్వారాలు" | view | doors | space-screen.tsx | implemented | sanatana tests | none |
| TC-H02 | H01 | సనాతని / Sanatani | tap | door list | DOORS | implemented | yes | none |
| TC-H03 | H01 | తీర్థయాత్రలు / Pilgrimage | tap | door list | DOORS | implemented | yes | none |
| TC-H04 | H01 | మన గుడి / My Temple | tap | door list | DOORS | implemented | yes | none |
| TC-H05 | H01 | పూజారి స్పేస్ / Pujari Space | tap | Pujari Control (items empty, opens space) | DOORS | implemented | yes | none |
| TC-H06 | — | Ask (temple) | tap | /api/temple-ask, cited facts only | space-ask.tsx | locally tested | temple-ask tests | none |
| TC-H07 | — | notifications | — | — | not found in source | missing | — | — |
| TC-H08 | — | profile | — | "my details" in My Temple only | source | partial | — | none |
| TC-H09 | — | language | — | Telugu-first; toggle location unverified | source | unverified | — | none |
| TC-H10 | — | Back / Home / Help | — | shared shell | space-ui.tsx | implemented | — | none |

## C. Door items (from `DOORS`; each opens a view)
**Sanatani:** SN1 జీవనం (jeevana) · SN2 జ్ఞానం (knowledge) · SN3 సంప్రదింపులు → `/temple/consult` · SN4 ఖగోళం · జ్యోతిష్యం → `/temple/jyotisha` · SN5 మహాదేవ్ (mahadev). Voice, location, living: only via జీవనం/sadhana views — exact separate screens **unverified**.
**Pilgrimage:** PG1 తీర్థయాత్రల సహాయం → `/temple/yatra` · PG2 ప్రసిద్ధ క్షేత్రాలు (kshetras) · PG3 యాత్రా బృందాలు (ygroups).
**My Temple:** MT1 నా గుడి పేజీ · MT2 ప్రార్థన (live) · MT3 కార్యక్రమాలు (daily) · MT4 ప్రత్యేక, పవిత్ర ఘట్టాలు · MT5 యోగా · ధ్యానం · భజన · MT6 సేవలు / వాలంటీర్లు · MT7 విశ్వాసులు · స్నేహ వలయం · MT8 గుడి సమూహం · MT9 భక్తుల సమూహాలు.
**Pujari Space (PUJARI_GROUPS):** today {live, daily, notice, special, help} · devotees {circle, updates, sponsors} · temple {details, story, media, decor, programme, repeats} · helpers {delegates}.
All above: status **implemented**, test evidence = existing unit tests only, live evidence **none**. Consultation categories (13) match SQL `sc_cats()` by test: vastu, jyotisha, khagola, muhurta, panchanga, kratuvu, puja, yoga, yatra, dharma, jeevana, sangeetha, other.

## D. Discrepancies
- D1 (corrected per supervisor 7540940261) "Hi" shows the Work card by design (deliberate v101 Work card), not a remembered role. Hi policy preserved; no bot change.
- D2 Bot says "Sanatana AI"; page brand is "Temple Circles"; no bot entry for it.
- D3 Two entrances: `/temple` (Doorway) and `/temple/space`; bot Pujari/Temple rows use the old one.
- D4 v7 register (`docs/sanatana/feature-register.md`) is coarse (PJ/MT/DV/PG/SN/SH); this file is atomic and does not replace it.
- D5 Notifications and a dedicated language switch not found in source.

## E. Supervisor rulings and owner sequencing (7540940261)
- Propose a visible Temple Circles row and aliases; converge legacy `/temple`; keep the Pujari door distinct inside the common app. No bot implementation or deploy yet.
- Owner order: navigation and operations first, security/control later, Pujari control last — design/test sequencing only, NOT permission to expose unsafe writes or unverified "official" claims.
- Until authority is verified: neutral community/unverified attribution; Pujari label only where the role is established. **Release blockers for official publishing:** reported `added_by` privilege issue and the duplicate-temple issue.
- Alerts: in-app update view first; web push later (identity + consent); no paid alerts; no payments.
- One composer with explicit destination and audience scope; one deduplicated feed that never leaks private circle posts; follow and join are distinct.
- Event lifecycle and pilgrim assistance stay in the full register even if deferred. Assisted pilot and voice card are proposals, not owner commitments.

## F. Owner screenshot evidence, 9 Dec 2026 10:35–10:37 IST (supervisor 7541034708; no raw images, no phone numbers stored)
| Ref | What the screenshots show | What it proves | Does NOT prove |
|---|---|---|---|
| S1 | WhatsApp: Sanatana AI row selected, native CTA button visible | live entry row and CTA exist | tapped URL, container (WhatsApp browser vs Chrome) |
| S2 | Temple Circles four-door home (10:36) | page renders live with four doors (matches TC-H01…05) | route string, build version |
| S3 | Sanatani inner menu (10:36) | door list renders (NAV-001 children) | Back/Home targets |
| S4 | Jeevana Vidhanam daily reflection, day 6/15, completion count 1/15, previous/next and completion buttons (10:37) | the screen and its buttons are visible | that completion persists (where it is stored) |
| S5 | Header: notification badge "1", profile, Telugu and settings icons; Back/Home/Help; Lovable edit overlay | shell UI visible | that any of them works; overlay means a Lovable preview/edit context, not necessarily the published site |

**Reconciliation (corrects D5):** the header icons come from the shared `SiteShell` (`temple_.space.tsx` wraps Temple Circles in `SiteShell`), not from Temple Circles code. Source shows `ShopInboxBell` there, which counts **chemist shop pre-orders** (`list_shop_preorders`) — so a badge "1" is a shop-inbox count, not a temple notification, and should not be read as a Temple alert feature. The language button is `useLang().toggle` (shell, real function, site-wide). Profile = `AccountMenu`. So: notifications for Temple = still missing; language = exists (shell); profile = exists (shell). D5 is amended accordingly. Risk to log: a medicine-shop badge shown on a devotee page is confusing and may be an unrelated-feature leak for non-chemist accounts (code filters to chemist shops, so the "1" suggests the signed-in account owns a chemist shop — likely the owner's own test account).
**Open:** the "day 6/15 / 1/15" reflection screen was not located in static source (searched space-sadhana, space-reference, sanatana-content): its storage and the label "Jeevana Vidhanam" need a source trace; marked unverified. The Lovable overlay suggests the shots may be from a preview build; confirm published vs preview.
