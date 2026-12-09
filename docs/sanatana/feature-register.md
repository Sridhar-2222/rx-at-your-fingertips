# Temple Circles feature register — v7 (8 Dec 2026)

Durable, versioned list of every Temple Circles / Sanatana AI feature that was planned, built, missed or deferred.
**Nothing here is deleted silently.** A feature leaves this list only by a new version that records why.
Requested by the supervisor in PR #743 (round #1 addendum). Docs only: no code, no database, no deploy.

- **Sources:** issues #537 (first launch), #560 (master mandate + 12 comments, 3–4 Dec), #593 (installable app and
  Temple Space); `docs/requirements/APPROVED.md` (సనాతని AI section); `docs/sanatana/requirements-status.md` (7 Dec);
  `docs/sanatana/knowledge-library.md`; `docs/ops/issue-560-status.md`; AGENTS.md and HANDOVER log (to 8 Dec);
  the code on `main` @ `2893fc0`; the entry audit in PR #743 comment 7532448219.
- **Status:** LIVE (in production, phone not verified unless said) · BUILT (merged, not live) · PARTIAL · NOT STARTED · BLOCKED.
- **Decision:** KEEP (works, keep as is) · BUILD (next) · DEFER (later, kept here) · REJECT (with reason).
- **Cost:** ₹0 = existing free stack; "owner" = needs an account, licence, person or money the owner must approve.
- **Frequency:** how often a typical person would use it (daily / weekly / occasional / rare).
- **Priority:** P1 (next 2 weeks) · P2 (this quarter) · P3 (later).

## 1. పూజారి వేదిక (Pujari Space) — first heading by owner priority

| ID | Feature | Source | Status | User benefit | Evidence | Dependencies | Risk | Cost | Freq. | Pri. | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PJ-01 | Pujari Control in four groups (today, devotees, my temple, helpers) | #537, SX 7–8 Dec | LIVE | the Pujari runs the temple page alone, from the phone | `space-pujari.tsx`, `PUJARI_GROUPS` in `src/lib/pujari-circle.ts` | an approved Pujari | none until one is approved | ₹0 | daily | P1 | KEEP |
| PJ-02 | Verified archaka on top; administrators; committee label | #593 | LIVE / committee PARTIAL | clear authority, no outsider edits | `temple_member_roles`, `temple_web_roles_do`, `RolesPanel` | approval process | wrong person approved | ₹0 | rare | P1 | KEEP; BUILD the **first Pujari approval** (owner, WAITING-OWNER) |
| PJ-03 | Delegation of one tool until an end date | SX 7 Dec | LIVE | Pujari shares load without giving full control | `DelegatesTool`, `temple_space_delegates` | PJ-02 | none | ₹0 | occasional | P2 | KEEP |
| PJ-04 | Pujari devotee circle (join/leave/members) | owner 8 Dec | LIVE | Pujari knows and reaches his own devotees | `pujari-circle.ts`, `temple_space_circle_do` | PJ-02 | duplicate circle engines (see CI-04) | ₹0 | weekly | P1 | KEEP |
| PJ-05 | Pujari group (Pujaris only) | owner 8 Dec | LIVE | peer support between Pujaris | `GroupsView kind=pujari`, `temple_group_do` | approved Pujaris | low | ₹0 | weekly | P2 | KEEP |
| PJ-06 | Voice-drafted announcements, confirmed before publishing | #560 | LIVE | elders announce by speaking | `draftFromSpeech`, `PostsTool` | phone speech | wrong transcript (confirm step) | ₹0 | daily | P1 | KEEP |
| PJ-07 | Recurring programmes entered once | #560 | LIVE | no re-typing daily timings | `RepeatsTool`, `temple_space_repeats` | — | — | ₹0 | weekly | P1 | KEEP |
| PJ-08 | "Is this still correct?" reconfirm of stale items | #560 | PARTIAL (labels only) | devotees never see old timings | stale labels (#562) | — | none (read-only first) | ₹0 | weekly | P1 | BUILD (no DB, read-only list + Edit) |
| PJ-09 | Devotee requests / corrections / help queue | #537, #560 | LIVE | one place for the Pujari to answer | `temple_space_help`, `correctionBody` | — | — | ₹0 | daily | P1 | KEEP |
| PJ-10 | Home boxes the Pujari decorates | SX 7 Dec | LIVE | temple identity without design skills | `HomeDecorTool`, `temple_space_home` | — | — | ₹0 | rare | P3 | KEEP |
| PJ-11 | Sponsorship box with approval and expiry; money outside the app | SX 7 Dec | LIVE | temple revenue without payment risk | `SponsorsTool`, `temple_commercial_ok` | committee OK | misleading ads (approval) | ₹0 | rare | P3 | KEEP |
| PJ-12 | WhatsApp-only temple admin approving content for ONE central Instagram account | #560 (4 Dec) | NOT STARTED / BLOCKED | reach without per-temple accounts | — | Meta business account + app review | policy, privacy of family content | owner | weekly | P3 | DEFER (Meta set-up) |
| PJ-13 | Bot Pujari row opens the OLD screen `/temple?p=1` | entry audit | LIVE (wrong) | — | `homemenu.ts:57` | coordinator | confusion | ₹0 | — | P1 | BUILD compatibility redirect R1 + bot R5 |

## 2. మా గుడి (My Temple)

| ID | Feature | Source | Status | User benefit | Evidence | Dependencies | Risk | Cost | Freq. | Pri. | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| MT-01 | Temple page (deity, timings, festivals, about, map, directions) | #537 | LIVE | find and reach the temple | `TemplesView`, `temple_space_public` | — | stale data (PJ-08) | ₹0 | weekly | P1 | KEEP |
| MT-02 | Live darshan (authorised YouTube), recorded fallback labelled | #537, #560 | LIVE | darshan from home | `LiveView`, `temple_events` | temple's own YouTube | presenting recorded as live (labelled) | ₹0 | daily | P1 | KEEP |
| MT-03 | Daily programmes / nitya sevas | #537 | LIVE | know today's schedule | `DailyView` | PJ-07 | — | ₹0 | daily | P1 | KEEP |
| MT-04 | Special programmes: bhiksha, seva, mala deeksha, annadanam, special pooja, with RSVP | #537 | LIVE | join special days | `SpecialView`, `temple_space_posts`, `temple_space_rsvp` | — | — | ₹0 | weekly | P1 | KEEP |
| MT-05 | Seva / volunteers | #560 | LIVE | help the temple | `seva` view | — | — | ₹0 | occasional | P2 | KEEP |
| MT-06 | Devotee photos/videos with Pujari approval and photo rights | #537 | LIVE | share temple moments safely | `temple_space_media` | PJ-02 | private photos (approval) | ₹0 | weekly | P2 | KEEP |
| MT-07 | Temple stories (history needs a source) | #560 | LIVE (0 stories) | heritage told correctly | `temple_space_story` | sources | invented history (source required) | ₹0 | rare | P3 | KEEP |
| MT-08 | Visitor + official updates (crowd, wait, expiry, moderation) | #560 4 Dec | LIVE | avoid crowds | `TempleUpdates`, `temple_space_reports` | moderation | false reports (3 reports hide) | ₹0 | weekly | P2 | KEEP |
| MT-09 | Private home-pooja invitations (TD codes) | #560 | LIVE (old screen) | invite family to a pooja | `temple-screen.tsx`, `temple_invites` | — | stays on old `/temple` | ₹0 | occasional | P2 | KEEP; migrate into Temple Circles later |
| MT-10 | Temple group (circle + Pujari; devotee posts need Pujari OK) | owner 8 Dec | LIVE | temple community | `GroupsView kind=temple` | PJ-02 | — | ₹0 | weekly | P2 | KEEP |
| MT-11 | Ask the temple (cited answers from the temple's public page only) | owner 8 Dec | LIVE (one test) | quick answers, no guessing | `space-ask.tsx`, `/api/temple-ask` | free Google model | wrong answer (citation check) | ₹0 (free tier) | weekly | P2 | KEEP; verify with real model |
| MT-12 | Temple context in the URL (`?t=`), resume after sign-in | entry audit | NOT STARTED | links open the right temple | `space-screen.tsx:119,145` | — | — | ₹0 | — | P1 | BUILD (R3, R4) |

| MT-13 | Shared temple homepage controlled by Pujari + delegated managers (logo, cover, photos, themes, festival banners, official announcements, pinned updates, timings) | OWNER REQUIREMENT 8 Dec (comment 7532614735) | PARTIAL (`temple_space_home` boxes/tone/greeting, delegation decorate/sponsors) | one trusted official face of the temple | `HomeDecorTool`, `temple_space_home`, `temple_space_delegates` | PJ-02 | — | ₹0 | weekly | P1 | BUILD slices F0, F5, F6 (`temple-home-and-feed.md`) |
| MT-14 | భక్తుల వేదిక common feed per temple: posts without prior approval, types (update/seva/question/discussion), comments, voice, video, report + moderation with reasons and audit, official vs community labels, explicit public visibility | OWNER REQUIREMENT 8 Dec (comment 7532614735); supersedes the 8 Dec "devotee posts need Pujari OK" rule pending confirmation | PARTIAL (temple group: text+photo, pending approval, 3 reports hide) | devotees talk to each other freely, safely | `temple_group_do`, `temple_group_posts`, `temple_group_reports` | circle membership | abuse, privacy (reasons, audit, visibility default members-only) | ₹0 (media: storage) | daily | P1 | BUILD slices F1→F2→F4→F3; reuse the temple-group engine, no new circle system |

| MT-15 | Permanent ప్రత్యేక కార్యక్రమాలు / Special Events & Announcements section right after పూజారి వేదిక: public, upcoming by default, neutral empty state, create/edit/publish/schedule/pin/reorder/banner/archive by Pujari or delegate, share links, optional reminders | OWNER REQUIREMENT 8 Dec (comment 7532665317) | PARTIAL (`temple_space_posts` specials/notices + RSVP on a separate screen) | devotees never miss a festival or seva | `SpecialView`, `PostsTool`, `temple_space_posts` | PJ-02, R4 (temple in URL), push keys for reminders | fake/stale events (empty state, auto-archive) | ₹0 | weekly | P1 | BUILD slices E0→E1→E2→E3→E4 (`temple-home-and-feed.md`) |

## 3. భక్తుల వేదిక (Devotees' space) — independent of the Pujari

| ID | Feature | Source | Status | User benefit | Evidence | Dependencies | Risk | Cost | Freq. | Pri. | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| DV-01 | Bhaktula Vedika reachable without a temple | SX 7 Dec, APPROVED | LIVE | devotees take part on their own | `DevoteesView` | — | — | ₹0 | weekly | P1 | KEEP |
| DV-02 | Open devotee groups (bhajan, parayanam, satsang) | owner 8 Dec | LIVE | community without priest approval | `GroupsView kind=devotee` | — | abuse (3 reports hide, names only) | ₹0 | weekly | P1 | KEEP |
| DV-03 | Independent devotee uploads/events/seva without priest approval | #593, OWNER REQUIREMENT 8 Dec | PARTIAL | full independence | uploads go to Pujari | MT-14 | conflicted with the approval rule | ₹0 | — | P1 | BUILD via MT-14 (community feed without prior approval); official homepage stays Pujari-controlled |
| DV-04 | One identity with role switching (temple key ↔ app account) | #560 | PARTIAL | sign in once for everything | `role-shell.ts`; separate `rxf-temple-key` | auth design | account mix-ups | ₹0 | — | P2 | DEFER (design first) |
| CI-04 | One circle engine on `gr_*` (G5) vs `temple_groups*` + Pujari circle | APPROVED G5 | CONFLICT | simpler code, one way to join | three engines | owner decision | data migration risk | ₹0 | — | P2 | OWNER DECISION — proposal first, no change |
| DV-05 | Family space; children (guardian-supervised), youth, seniors | #537, #560 | PARTIAL | the whole family takes part | `/family`, Kids' Corner, Learn & Teach kids rules; no temple kids circle | guardians | child safety | ₹0 | weekly | P2 | KEEP family; DEFER temple kids circle |
| DV-06 | Ananda Vedika (100-game catalogue, first 10 live) | #560 | LIVE (two-phone test not reported) | joy and family bonding | `src/components/ananda/*`, bot v79/v80 | — | — | ₹0 | weekly | P2 | KEEP; do two-phone test |
| DV-07 | Consent-based live location (15/60/240 min) | #593 | LIVE | find each other at festivals | `LocationShare` | — | privacy (consent, expiry) | ₹0 | rare | P3 | KEEP |

## 4. తీర్థయాత్రల సహాయం (Pilgrimage help)

| ID | Feature | Source | Status | User benefit | Evidence | Dependencies | Risk | Cost | Freq. | Pri. | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PG-01 | Multi-stop plan kept on the phone + WhatsApp share + Maps route | #560 4 Dec | LIVE | plan a yatra in minutes | `/temple/yatra`, `src/lib/yatra.ts` | — | — | ₹0 | occasional | P1 | KEEP |
| PG-02 | Nearby temples (within 100 km) | #560 | LIVE | discover temples on the way | `NearbyTemples` | temples with location | — | ₹0 | occasional | P2 | KEEP |
| PG-03 | Yatra groups (code, organiser accepts, location only on trip days) | owner 8 Dec | LIVE | keep the group together | `GroupsView kind=yatra` | — | location privacy (rounded, expires) | ₹0 | occasional | P1 | KEEP |
| PG-04 | Pilgrimage help request | #537 | LIVE | ask for help | help queue | someone answering | unanswered requests | ₹0 | rare | P2 | KEEP |
| PG-05 | Famous kshetras (jyotirlingas, pancha bhuta, char dham) | SX 8 Dec | LIVE | know the great places | `TEMPLE_FACTS`, `sanatana-kshetras.ts` | — | — | ₹0 | occasional | P2 | KEEP |
| PG-06 | Nationwide searchable directory from Wikidata (CC0) + OSM (ODbL) | #560 4 Dec | NOT STARTED | find any temple | — | download + licence check + table | licence errors, duplicates | ₹0 (owner time) | weekly | P2 | DEFER (owner set-up) |
| PG-07 | Lodging / food / transport / accessibility info | #560 4 Dec | NOT STARTED | practical trip planning | — | verified sources or visitor reports | stale or wrong info | ₹0 | occasional | P3 | DEFER → now part of PG-10 topics (stay, food, transport, accessibility) as community reports + PG-11 verified contacts |
| PG-08 | Local guides / purohits (opt-in, verified) | #560 4 Dec | NOT STARTED | trusted local help | consultants cover advisors only | verification | scams | ₹0 | rare | P3 | DEFER → local helpers via PG-10 help offers + PG-11 verified contacts |
| PG-09 | Pilgrimage transport booking / payment | #560 | NOT STARTED | — | — | — | money handling; owner rule "no booking/payment" | — | — | — | REJECT for now (owner rule: no booking/payment); Travel module paused (RTA) |

| PG-10 | Open cross-temple pilgrimage space: public reading without sign-in; signed-in posts (updates, experiences, questions, help offers/requests) without Pujari approval; place boards per sacred place | OWNER REQUIREMENT 8 Dec (comment 7532637827) | PARTIAL (`/temple/yatra` public plan + help queue; per-temple updates) | pilgrims help each other across temples | `/temple/yatra`, `temple_space_reports`, `temple_groups` | moderation (scoped Pujari + central editors) | misinformation, privacy (official vs community labels, dates, audit, no phones) | ₹0 | weekly | P1 | BUILD slices P0→P1→P2→P3 (`pilgrimage-space.md`) |
| PG-11 | Verified pilgrimage contacts (lodges, annadanam halls, transport desks, helplines) with source + checked date | OWNER REQUIREMENT 8 Dec | NOT STARTED | trustworthy numbers | — | central editors | stale/wrong numbers (checked date) | ₹0 | occasional | P2 | BUILD slice P4 |

## 5. సనాతని (knowledge, practice, guidance)

| ID | Feature | Source | Status | User benefit | Evidence | Dependencies | Risk | Cost | Freq. | Pri. | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SN-01 | జీవనం: life lessons, dinacharya, festivals, customs, daily practices, prayers (Nitya Bhakti) | #560, SX 8 Dec | LIVE (fixed content) | daily guidance in Telugu | `sanatana-content.ts`, `NityaBhakti` | — | wrong attribution (reviewed lists) | ₹0 | daily | P1 | KEEP |
| SN-02 | జ్ఞానం: scriptures, puranas, darshanas, poet-saints, gurus/philosophies/history | #560 | LIVE (links + fixed text) | learn from trusted sources | `sanatana-content.ts` | — | — | ₹0 | weekly | P2 | KEEP |
| SN-03 | Verified knowledge library (5 statuses, released passages only) | #560 4 Dec | LIVE tables, 0 released | answers with real sources | `sanatana_lib_*`, Gita 706 rows "collected" | **named scholar** | unverified text shown (blocked by status) | owner (scholar) | weekly | P2 | BUILD when a scholar is named |
| SN-04 | Rituals / pooja methods (kratuvu, puja) | #560 | PARTIAL (consultants + content) | do rituals correctly | consultations categories | verified sources | wrong procedure | ₹0 | occasional | P2 | KEEP via consultants; DEFER content |
| SN-05 | Yoga · meditation · bhajan | #560 | LIVE | daily practice | `SadhanaView`, `space-sadhana.tsx` | — | — | ₹0 | daily | P2 | KEEP |
| SN-06 | Panchangam: five angas, sunrise/sunset, Rahu/Yamaganda/Gulika, Durmuhurtham/Varjyam, Telugu calendar, Ekadashi, festivals, muhurtam conventions | #560, supervisor addendum 8 Dec | PARTIAL (sunrise/sunset/moon only, `sky.ts`) | plan the day by the calendar | `src/lib/sky.ts` | astronomy-engine (MIT), named scholar, reference panchangam | invented values (only tested calculations, method shown) | ₹0 | daily | P1 | BUILD in slices S1–S2 (`traditional-sciences-library.md`); festivals/varjyam deferred to scholar |
| SN-07 | Astronomy (science): today's sunrise/sunset/moon phase | owner 8 Dec | LIVE | real sky facts | `/temple/jyotisha` | — | — | ₹0 | daily | P2 | KEEP (labelled science) |
| SN-08 | Astrology / Jyotisha (horoscope, birth chart, predictions, consultation category) | owner 8 Dec (included), then OWNER CORRECTION 8 Dec comment 7532553919 (excluded) | LIVE as consultants list (0 consultants) | — | `/temple/jyotisha`, consultations `jyotisha` | — | predictions, remedies | ₹0 | — | — | **EXCLUDED (v2)**: not in active scope, navigation, consultations or new content; existing data/code kept, nothing deleted; removal from navigation = later code slice S5 after confirmation |
| SN-09 | Palmistry (traditional lines, mounts, shapes, fingers, glossary) | supervisor addendum 8 Dec (7532527690), kept by owner correction | NOT STARTED | learning a tradition | — | reviewer, own drawings | lifespan/health/future claims | ₹0 | occasional | P2 | BUILD as educational lessons only (PL-rule); see `traditional-sciences-library.md` |
| SN-10 | Vastu / construction | consultations | LIVE (consultants, 0) | home planning advice | consultations `vastu` | consultants | structural safety claims | ₹0 | rare | P3 | KEEP; label "traditional advice — follow an engineer for structure" |
| SN-11 | Sanatani Consultations (13 categories, bookings, circle posts, AI assistant with limits) | owner 6 Dec | LIVE (0 consultants) | reach dharmic professionals | `/temple/consult`, `consultations.ts` | consultants joining | fraud (3 reports pause, no in-app money) | ₹0 | occasional | P2 | KEEP |
| SN-12 | Dharmic professional directory (purohits, scholars, musicians) | APPROVED | PARTIAL (= consultants) | find professionals | SN-11 | — | — | ₹0 | occasional | P2 | KEEP via SN-11 (no second directory) |
| SN-13 | Mahadev home | #537 | LIVE | devotional anchor screen | `MahadevView` | — | — | ₹0 | daily | P3 | KEEP |
| SN-14 | Conversational Sanatana AI (sourced, uncertainty, te/hi/en) | #560 4 Dec | PARTIAL | ask questions in Telugu | `sanatana-ask.ts` rules; Edge Function `sanatana-ask` deployed but source missing from repo | SN-03, source in repo | invented scripture | ₹0 | daily | P2 | DEFER until SN-03; bring the function source into the repo |
| SN-15 | Charity / donations | supervisor inventory | NOT STARTED | — | — | — | money handling; #560 "no payments or donation handling initially" | — | — | — | REJECT for now (owner rule #560) |
| SN-16 | "Every Dharma" (other faiths) | supervisor inventory | NOT STARTED, no source found in repo | inclusion | none | owner spec | scope creep | ₹0 | — | P3 | DEFER — ask the owner for the spec |

## 6. Shared: access, voice, help, operations

| ID | Feature | Source | Status | User benefit | Evidence | Dependencies | Risk | Cost | Freq. | Pri. | Decision |
|---|---|---|---|---|---|---|---|---|---|---|---|
| SH-01 | WhatsApp entry (SANATANA/TEMPLE words → one-time button → device key) | #537 | LIVE | no passwords | `temple.ts:113`, `temple_web_claim` | bot | expired button shows signed out (bug E10) | ₹0 | daily | P1 | KEEP; BUILD fix R2 |
| SH-02 | Old Temple Doorway screen `/temple` alongside Temple Circles | history | LIVE (duplicate) | — | `temple-screen.tsx` | — | duplicate landing | ₹0 | — | P1 | KEEP for TD events/cards; redirect the rest (R1); never delete data |
| SH-03 | Installable PWA + Android Sanatani test APK | #593 | LIVE / BUILT | app-like use | `role-devotee.webmanifest`, `android-sanatani/` | — | — | ₹0 | daily | P2 | KEEP |
| SH-04 | iPhone app / store | #593 | BLOCKED | — | — | Apple membership | — | owner | — | P3 | DEFER |
| SH-05 | Telugu-first elder voice commands that act | #593 | LIVE | elders use it by speaking | `VOICE_RULES`, `VoiceBar` | phone speech | misheard command (confirm) | ₹0 | daily | P1 | KEEP |
| SH-06 | Telugu audio (read-aloud of content) | supervisor inventory | PARTIAL (programme audio, speech) | listen instead of read | `programmeAudio`, browser speech | device voices | — | ₹0 | daily | P2 | BUILD read-aloud on జీవనం/జ్ఞానం (browser speech, no cost) |
| SH-07 | Help button, ticket id, central complaint queue | #537, #560 | LIVE | always a next step | `ticketId`, `temple_central_help` | — | — | ₹0 | rare | P1 | KEEP |
| SH-08 | One exception dashboard for the founder | #560 | NOT STARTED | less founder time | separate pages exist | — | — | ₹0 | daily (founder) | P2 | DEFER |
| SH-09 | Heritage imagery with licence/provenance | #537 | NOT STARTED | beauty with honesty | drawn shapes only | licensed sources | copyright | ₹0 | — | P3 | DEFER |
| SH-10 | 100-day demo, ₹100 lifetime membership | #537 | PARTIAL (payment OFF) | — | `temple_space_since`, `PAYMENT_ACTIVE=false` | owner approval | money | owner | — | — | DEFER (owner) |
| SH-11 | Instagram/Facebook view-only links | #560 4 Dec | NOT STARTED | see temple posts | — | configured links | invented handles (hide when unset) | ₹0 | weekly | P3 | DEFER |
| SH-12 | Pilot 3 temples / 10 families; founder minutes measure | #560 | NOT STARTED | proves real use | — | approved Pujari | — | ₹0 | — | P1 | BUILD after PJ-02 |

| SH-13 | Direct Temple entry from the first WhatsApp Hi menu (native URL button), canonical home, temple-specific when known, no landing/role pick/PIN for public browsing | OWNER PRIORITY 8 Dec (comment 7532690397) | PARTIAL (Hi → list → devotee row → button: 3 taps; Pujari row to old screen) | one tap from Hi to the temple | `homemenu.ts:56-57,103,112` | coordinator bot release; WhatsApp limits (list ≠ URL button) | — | ₹0 | daily | P1 | BUILD: web W1–W5 now; bot B1–B3 via coordinator (`temple-entry-plan.md`) |

| SH-14 | Golden/maroon temple-gateway design reused for the Temple Circles home (ChatGPT reference images + PR #544 golden scene), with Pujari-first order and obstacles removed | OWNER DESIGN REQUIREMENT 8 Dec (comment 7532716370) | PARTIAL (golden arch/pillars live in code; the two ChatGPT images NOT FOUND) | a temple that feels like a temple | `docs/evidence/537/home-412-gold.png`, PR #544, `space-screen.tsx` | the missing images from the owner | inventing a design (forbidden) | ₹0 | daily | P1 | BUILD restyle of the same screen after the images are supplied; until then keep the PR #544 language (`temple-design-sources.md`) |

## Proposed home hierarchy (owner priority: Pujari first)

```
Temple Circles (/temple/space)
├─ 1 పూజారి వేదిక      → Pujari Control: ఈ రోజు · నా భక్తులు · నా గుడి · సహాయకులు · పూజారుల సమూహం
│                         (not a Pujari yet → "how to join" 3 steps)
│  then on every temple home: ప్రత్యేక కార్యక్రమాలు (upcoming official events, pinned first; empty state if none)
├─ 2 మా గుడి           → temple page · ప్రత్యక్ష దర్శనం · కార్యక్రమాలు (నిత్య + ప్రత్యేక) · సేవలు · గుడి సమూహం · Ask the temple
├─ 3 భక్తుల వేదిక       → భక్తుల సమూహాలు · కుటుంబం · ఆనంద వేదిక · యోగా · ధ్యానం · భజన
├─ 4 తీర్థయాత్రల సహాయం  → యాత్ర ప్రణాళిక · దగ్గరి గుడులు · ప్రసిద్ధ క్షేత్రాలు · యాత్రా బృందాలు · సహాయం
└─ 5 సనాతని            → జీవనం · జ్ఞానం · పంచాంగం · ఖగోళం (science) · హస్తరేఖలు · వాస్తు (tradition) · సంప్రదింపులు · మహాదేవ్
Always: Help · WhatsApp · Back
```

Rules for the hierarchy: at most 5 doors on Home and at most 7 items per door; every item opens an existing screen or
shows nothing (never a dead "coming soon" link on Home); science and tradition are separate items with their labels;
the current four doors (`DOORS` in `src/lib/sanatana.ts`) map to this as: పూజారి స్పేస్ → 1, మన గుడి → 2 + 3 (split),
తీర్థయాత్రలు → 4, సనాతని → 5. Changing the doors is a code change for a later round (separate branch, owner sees screenshots).

## Next build order proposed (all ₹0, no database change unless marked)
1. R2 expired-link fix + R1 compatibility redirects (entry audit) — P1.
2. PJ-08 reconfirm list (read-only) — P1.
3. R3/R4 resume after sign-in + temple in URL (MT-12) — P1.
4. Home hierarchy with పూజారి వేదిక first (doors split) — P1, screenshots before merge.
5. SN-06 Panchangam slices S1–S2 (calculation, method shown) + palmistry/Vastu lessons — see `traditional-sciences-library.md`.
6. SH-06 read-aloud — P2.
Owner decisions needed: first Pujari approval (PJ-02), one circle engine (CI-04), devotee upload approval (DV-03),
scholar for the library (SN-03), "Every Dharma" spec (SN-16).

## Version history
- v7, 8 Dec 2026 — SH-14 design sources (owner design requirement, comment 7532716370, awaiting label confirmation); ChatGPT reference images reported missing.
- v6, 8 Dec 2026 — SH-13 direct entry from the first Hi menu (owner priority, comment 7532690397, awaiting label confirmation); plan in `temple-entry-plan.md`.
- v5, 8 Dec 2026 — MT-15 Special Events section after పూజారి వేదిక (owner requirement, comment 7532665317, awaiting label confirmation).
- v4, 8 Dec 2026 — PG-10 open cross-temple pilgrimage space + PG-11 verified contacts (owner requirement, comment 7532637827, awaiting label confirmation); PG-07/PG-08 folded in; plan in `pilgrimage-space.md`.
- v3, 8 Dec 2026 — MT-13 shared homepage + MT-14 community feed (owner requirement, comment 7532614735, awaiting label confirmation); DV-03 now BUILD via MT-14; plan in `temple-home-and-feed.md`.
- v2, 8 Dec 2026 — astrology EXCLUDED (owner correction, comment 7532553919, awaiting label confirmation); palmistry BUILD (lessons); Panchangam expanded; new `traditional-sciences-library.md`.
- v1, 8 Dec 2026 — first register (Claude, supervisor round #1 addendum, PR #743).
