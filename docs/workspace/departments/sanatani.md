# 🟤 సనాతని AI (Sanatani AI) — departmental handover

Session: SX · సనాతని AI (Sanatana AI Department Head). Prepared 7 Dec 2026 for the common acceptance examination.
Facts checked against main (after #705), the live database and the live bot code (whatsapp/smooth-responder-v36, live v102).
Status words follow the participant registry: **LIVE** (in production, NOT phone-verified unless stated), **BUILT**
(merged but not live), **PARTIAL**, **MISSING**, **BLOCKED**. No సనాతని AI journey has passed on a real phone yet.

**Live numbers today (7 Dec, read-only):** 1 temple · **0 approved Pujaris** · 1 central editor · 0 consultants ·
0 released library passages (706 Gita rows collected) · 0 sponsor cards. Everything below is ready to be used, but
nobody outside the team uses it yet.

The detailed requirement-by-requirement table stays in [`docs/sanatana/requirements-status.md`](../../sanatana/requirements-status.md)
(sections A–K). This file is the summary every department reads. **Every part in detail** (screen, buttons → destination,
data and permission, status, picture): [`sanatani-parts.md`](sanatani-parts.md).
**Pujari at the centre (plan, 8 Dec):** [`sanatani-pujari-plan.md`](sanatani-pujari-plan.md), bugs circled in red in `../gallery/sanatani/bugs/`.

---

## 1. Purpose and participant roles

**Purpose [Confirmed, 7 Dec, APPROVED.md §6]:** Pujari-controlled temple homepages; independent devotee participation
(Bhaktula Vedika); outside participation; pilgrimage assistance; temple development; advertisements and sponsorships;
dharmic professionals; institutions; personal participation; Jeevana Vidhanam; verified knowledge. Sources: issues
#537 (first launch), #560 (master mandate), #593 (installable app). Name: **సనాతని AI** (6 Dec, #665).

**Why each participant comes on their own:**

| Role (registry id) | Their own problem | What they get | Opportunity they create for others | Status |
| --- | --- | --- | --- | --- |
| పూజారి · Pujari (SAN-1) | Programmes known only by word of mouth | Own temple page, daily/special programmes, live darshan link, home-page boxes, sponsor box, delegates | Devotees, sponsors, volunteers, local businesses | PARTIAL — 0 approved |
| ఆలయ కమిటీ · Temple management (SAN-2) | Coordination of seva and events | Delegated activity until a date; **commercial OK** for ads | Sponsors, devotees | PARTIAL — "committee" label only |
| భక్తుడు · Devotee (SAN-3) | No reliable temple info; answers without sources | Today at my temple, Bhaktula Vedika, prayer, Nitya Chintana, referenced knowledge | Temples, consultants, sponsors | LIVE |
| యాత్రికుడు · Pilgrim (SAN-4) | Plans, stay, timings | Help request, multi-stop yatra plan, nearby temples | Local guides (future), shops near temples | PARTIAL |
| ధార్మిక నిపుణులు · Dharmic professional (SAN-5) | Reaching families | Consultant desk, public page /temple/c/&lt;word&gt;, bookings, circle, AI assistant | Devotees | LIVE — 0 signed up |
| సంస్థలు · Institutions (SAN-6) | Visibility, volunteers, donors | Institution page (approved, **not built**) | Devotees, volunteers | MISSING |
| Sponsor / advertiser (devotee, outsider, business, artist, institution) | Wants to support or reach devotees | Text card on a temple page after Pujari approval | Temple revenue (paid directly, never through the app) | LIVE (batch 4) |
| Central editor | Complaints with no temple; pilgrimage list | Central help queue, kshetra list editing | Everyone | LIVE — 1 editor |
| Knowledge verifier (PLT-3) | — | Releases library passages | Devotees | MISSING — none named |

## 2. Features and sub-features

| Feature | Sub-features | Status |
| --- | --- | --- |
| Temple home (సనాతని AI) | Temple-shaped home, A and I of real buttons, two pillars (జీవనం, జ్ఞానం), tiles, voice bar, location share (15/60/240 min), demo footer, Other services | LIVE |
| మన గుడి · Temple page | Pick temple, details/timings/festivals, Pujari-decorated home boxes + greeting + colour, sponsor box + approach form, history vs legend (sources), live updates (crowd/wait, official vs visitor), Tell others, Suggest a correction, repeating programmes, nearby temples, map + directions | LIVE |
| ప్రత్యక్ష దర్శనం · Live darshan | Authorised YouTube embeds, recorded label | LIVE |
| నిత్య / ప్రత్యేక కార్యక్రమాలు · Daily and special programmes | Daily timings, specials with RSVP (bhiksha, seva, mala deeksha, annadanam), voice-drafted announcements, weekly/monthly repeats | LIVE |
| సేవలు / వాలంటీర్లు · Seva | Seva list, volunteering | NOT BUILT (volunteer sign-up; Seva tabs show devotee pictures, Special, complaint form — T4.7) |
| దైవ కార్య వేదిక · Sadhana | Yoga, dhyana, bhajan programmes with audio/video and location | LIVE |
| తీర్థయాత్రల సహాయం · Pilgrimage | Kshetra list (built-in + editors), help request, yatra plan (≤10 stops, WhatsApp text, Maps route), nearby temples (100 km, straight line) | LIVE / PARTIAL (no lodging, food, guides) |
| కుటుంబం · Family | Family pooja invites, links to Groups/Circles | PARTIAL |
| భక్తుల వేదిక · Bhaktula Vedika | Devotees' own space, always reachable (never a home box) | LIVE |
| జ్ఞానం · Knowledge | Fixed content + free links, library search (released passages only), Gita pilot | LIVE (0 released) |
| జీవనం · Jeevana Vidhanam | Daily routine, festivals, rituals, Nitya Chintana (15 days), Ananda Vedika games | LIVE |
| సంప్రదింపులు · Consultations | 13 categories, consultant desk (profile, services, charges, appointments, videos, circle posts, promote, AI assistant 20/day), bookings with phone swap after confirm, 3 reports pause, Vedas/Sanskrit/Agama refused as topics | LIVE (0 consultants) |
| మహాదేవ్ · పూజారి → పూజారి నియంత్రణ · Pujari Control | 15 tools: details, daily, live link, sadhana, photos/videos (approve devotees'), history, notices, specials, devotees' requests, home decoration, sponsors, delegates, weekly/monthly repeats, approve visitor updates, roles (archaka → admins, delegate rights) | LIVE |
| Help / support | Help button, ticket id SA-XXXXXXXX, privacy-safe error note, central queue for no-temple complaints | LIVE |
| Safety | Distress guard (Tele-MANAS 14416 + 108, no model call), text checks (no phones/links in public text), 3 reports hide | LIVE |
| Temple Doorway (/temple) | Older screen: darshan events, TD codes, blessings, my store; same sign-in key | LIVE (kept) |
| Installable app | PWA (role-devotee manifest), Android test APK com.rxfingertip.sanatani (debug), iPhone config | BUILT / BLOCKED (Apple) |

## 3. Visual screen gallery

29 images in [`../gallery/sanatani/`](../gallery/sanatani/). **live** = rx-fingertip.lovable.app as a visitor (mostly
empty because no Pujari is approved; 02, 08, 11, 18, 19 retaken 8 Dec with the real public answers read by SQL and fed
to the page, because this container cannot reach the database host). **standin** = local copy with stand-in data (signed-in Pujari, fake temple
"శ్రీ రామాలయం", no live data touched). **wa** = mock-up built from the bot's own text, not a phone capture.
Phone width 390 px.

| Screen | File |
| --- | --- |
| Home (temple, A and I, pillars, tiles) | ![](../gallery/sanatani/01-live-home.png) `01-live-home.png` |
| Temples (visitor) | ![](../gallery/sanatani/02-live-temples.png) `02-live-temples.png` |
| Live darshan | ![](../gallery/sanatani/03-live-live.png) `03-live-live.png` |
| Daily programmes | ![](../gallery/sanatani/04-live-daily.png) `04-live-daily.png` |
| Special programmes | ![](../gallery/sanatani/05-live-special.png) `05-live-special.png` |
| Seva / volunteers | ![](../gallery/sanatani/06-live-seva.png) `06-live-seva.png` |
| Sadhana (దైవ కార్య వేదిక) | ![](../gallery/sanatani/07-live-sadhana.png) `07-live-sadhana.png` |
| Pilgrimage (kshetras, help, yatra plan) | ![](../gallery/sanatani/08-live-pilgrimage.png) `08-live-pilgrimage.png` |
| Family | ![](../gallery/sanatani/09-live-family.png) `09-live-family.png` |
| Bhaktula Vedika | ![](../gallery/sanatani/10-live-devotees.png) `10-live-devotees.png` |
| Knowledge (జ్ఞానం) | ![](../gallery/sanatani/11-live-knowledge.png) `11-live-knowledge.png` |
| Jeevana Vidhanam (జీవనం) | ![](../gallery/sanatani/12-live-jeevana.png) `12-live-jeevana.png` |
| Other services | ![](../gallery/sanatani/13-live-others.png) `13-live-others.png` |
| Membership (demo, payment off) | ![](../gallery/sanatani/14-live-membership.png) `14-live-membership.png` |
| Support / help | ![](../gallery/sanatani/15-live-support.png) `15-live-support.png` |
| Mahadev · Pujari entrance | ![](../gallery/sanatani/16-live-mahadev.png) `16-live-mahadev.png` |
| Pujari (not signed in) | ![](../gallery/sanatani/17-live-pujari.png) `17-live-pujari.png` |
| Consultations | ![](../gallery/sanatani/18-live-consult.png) `18-live-consult.png` |
| Temple Doorway (older screen) | ![](../gallery/sanatani/19-live-temple-doorway.png) `19-live-temple-doorway.png` |
| Temple page with Pujari's home boxes, sponsor card, updates, repeats, nearby (stand-in) | ![](../gallery/sanatani/20-standin-temple-page-pujari-home.png) `20-standin-temple-page-pujari-home.png` |
| Pujari Control menu, 15 tools (stand-in) | ![](../gallery/sanatani/21-standin-pujari-control-menu.png) `21-standin-pujari-control-menu.png` |
| Home decoration (stand-in) | ![](../gallery/sanatani/22-standin-pujari-decor.png) `22-standin-pujari-decor.png` |
| Sponsors: approve, management OK, end (stand-in) | ![](../gallery/sanatani/23-standin-pujari-sponsors.png) `23-standin-pujari-sponsors.png` |
| Delegates until a date (stand-in) | ![](../gallery/sanatani/24-standin-pujari-delegates.png) `24-standin-pujari-delegates.png` |
| Weekly / monthly repeats (stand-in) | ![](../gallery/sanatani/25-standin-pujari-repeats.png) `25-standin-pujari-repeats.png` |
| Approve visitor updates (stand-in) | ![](../gallery/sanatani/26-standin-pujari-updates-queue.png) `26-standin-pujari-updates-queue.png` |
| WhatsApp: Hi role list (wa) | ![](../gallery/sanatani/wa-01-hi-role-list.png) `wa-01-hi-role-list.png` |
| WhatsApp: సనాతన keyword → one-time link (wa) | ![](../gallery/sanatani/wa-02-sanatana-keyword.png) `wa-02-sanatana-keyword.png` |
| WhatsApp: 🪔 Pujari row (wa) | ![](../gallery/sanatani/wa-03-pujari-row.png) `wa-03-pujari-row.png` |

**Earlier approved designs and pictures, preserved where they are (not copied):**
- Home design rounds for #537: `docs/evidence/537/` (home-360, home-412-gold, home-412-model2, home-412-scene, home-1024,
  temple-412, family-412, screens-412).
- Posters: `public/posters/sanatana.jpg`, `public/posters/pujari.jpg` (#609, #613); monogram `public/sanatana-monogram.jpg`;
  priest image `public/sanatana-pujari.webp` (rule: never put a control under it).
- Android icons/splash: `android-sanatani/assets/`. Temple card fonts: `assets/temple-card/`.
- Owner's reference mock-up "Sanatani temple" (ChatGPT, 7 Dec) is listed by the Screens session; it is not in this repo.

## 4. WhatsApp entry and navigation

Bot code: `whatsapp/smooth-responder-v36/homemenu.ts` (role rows) and `temple.ts` (keywords, links). Live bot v102.

| In the chat | Bot answer | Opens |
| --- | --- | --- |
| **Hi** | Work card (Jobs / Employers / Business) since v101; the role list is behind **0** (overlap 9) | — |
| 0 → **🛕 సనాతన AI** row, or words సనాతన / sanatana / భక్తులు / గుడి / temple / భక్తుల స్థలం | "🙏 సనాతన AI — గుడి స్థలం తెరవడానికి కింద నొక్కండి. ఈ బటన్ 15 నిమిషాలు, ఒక్కసారే పనిచేస్తుంది." + button | `/temple/space?c=<code>` → device key on the phone (no email, no password) |
| 0 → **🪔 పూజారి** row, or TEMPLE SCREEN / గుడి స్క్రీన్ | Same one-time link ("సనాతన AI స్క్రీన్") | `/temple/space` → 🔱 మహాదేవ్ · పూజారి → పూజారి నియంత్రణ (only for an approved Pujari of that temple). `/temple?p=1` only as fallback |
| TD-ABC234 (event code) | Temple Doorway event, praying/blessing | `/temple` event |
| Drive words | Signed-in link to `/sanatana-drive` | Drive |
| Ananda Vedika words | One-time link | `/ananda` |
| Temple registration flows in chat (v48+) | Add a temple with name, town and optional details | Same `temple_temples` |

Rule: the link is single use and lasts 15 minutes; only its hash is stored. Medicine words never appear here.

## 5. Feature-by-feature operational journeys

1. **Devotee, first visit:** Hi → 0 → 🛕 → tap link → home (signed in) → మన గుడి → pick temple → today's programmes,
   updates, sponsor cards → ✋ RSVP to a special / 🙋 Tell others / ✏️ Suggest a correction. Outcome: active devotees per
   temple per week.
2. **Pujari onboarding:** Pujari registers a temple in chat or on the screen → central editor / platform owner approves
   the Pujari (`temple_pujaris`, **0 approved today — the blocker**) → Pujari Control → details, daily timings, live link.
3. **Pujari daily:** notices by voice (draft, confirm) → specials with RSVP → approve devotees' photos and visitor updates →
   answer devotees' requests.
4. **Home decoration:** 🎨 → greeting, colour, choose/reorder fixed boxes → Save → the temple page shows them at once.
5. **Sponsorship:** anyone → "ప్రకటన / స్పాన్సర్‌షిప్ కోసం ఆలయాన్ని సంప్రదించండి" (name, kind, title, ≤200 letters, no phone or
   link, max 3 open) → Pujari or sponsors-delegate approves with dates (≤90 days) → an ad or business item also needs
   **temple management OK** (top person or 'committee'; who and when recorded) → card shows (≤6) → ends on its date.
   Money is settled directly with the temple; the app never handles it.
6. **Delegation:** Pujari → 👥 → number (must have used సనాతని AI on WhatsApp), activity decorate|sponsors, end date
   (≤180 days) → that person sees "నాకు అప్పగించిన పనులు" on the Pujari screen.
7. **Pilgrim:** pilgrimage → add stops (≤10) → share on WhatsApp / open Maps route; nearby temples; help request →
   Pujari or central queue.
8. **Consultation:** devotee → సంప్రదింపులు → category → consultant page → book → consultant confirms → phones swap.
   Consultant: desk → profile, services, charges → publish.
9. **Knowledge:** జ్ఞానం → search → only released passages with source (0 today) → or fixed content and free links.
10. **Help:** 🛟 → message → ticket SA-XXXXXXXX → temple Pujari, or central queue when no temple.
11. **Distress:** any question with crisis words → fixed reply with Tele-MANAS 14416 and 108, no AI call.

## 6. Interactions with other departments

| Department | Interaction | State |
| --- | --- | --- |
| Coordinator (bot) | Role rows, keywords, one-time links; bot wording still "సనాతన AI" | LIVE; wording issue W1 |
| Jobs / Employers | Volunteers, temple staff, purohits could post or apply; consultants are dharmic professionals (not job cards) | No connection built |
| Business (offers) | Local businesses may advertise on temple pages (sponsor box, commercial OK); businesses near kshetras could offer to pilgrims | Sponsor box LIVE; no link to Offers |
| Circles | Family view links to Groups (`gr_*`) and Youth circles (`ic_*`); consultant "circle" is a third mechanism (`sc_*`) | Overlap 8 + S5 |
| Bharose Store | Devotees' media and blessings live in temple tables, not the Store; Store showcase (G6) could hold dharmic talents | Not connected |
| Community (Kids, Learn & Teach, Ananda Vedika) | Ananda Vedika games are inside జీవనం; kids classes are under Learn & Teach | LIVE, separate |
| Health (Chemist / Hospital) | None. Rule: no health or Vault information in temple spaces | By design |
| BX AI Executive | Could answer temple enquiries later (BX §6) | Not started |
| Travel | Pilgrim → driver | Paused with Travel |

## 7. Common facilities used

Temple Doorway device key (`temple_phone`, `temple_web_devices`) instead of Supabase Auth — **separate identity (G4)** ·
bot one-time links (`temple_web_link_svc`) · `temple_text_ok` text checks · YouTube nocookie embeds · Google Maps links ·
browser speech (te-IN voice bar) and speech synthesis · location share (consent, 15/60/240 min) · free Google model
(`callBestFree`) for the consultant assistant only · Edge Functions `sanatana-library`, `sanatana-drive`, `sanatana-ask`
(source not in repo) · Groups `gr_*` · `role-shell.ts` Other services registry · PWA manifest · SiteShell header.

## 8. Existing working functionality

Everything marked LIVE in §2, published on rx-fingertip.lovable.app (last publish: deployment c8eb7a2d, 7 Dec ~18:45 IST).
Database: every temple_space_* table has RLS on and no direct client access; every change goes through
`temple_space_do` / `temple_space_home_do` / `sc_do` with the device key checked in the database. Unit tests: temple,
sanatana, temple-updates, temple-home, yatra, consultations, sanatana-ask (bun). SQL tests: 99zzf and the security audit
allowlist. **Not verified on a real phone with a real Pujari.**

## 9. Proposed functionality (not approved, not built)

- One identity: link the temple device key to the Bharose number account (with Jobs/architecture G4).
- Institution pages (SAN-6) as a kind of temple page with its own admins.
- Local guides / purohits opt-in list for pilgrims; lodging, food, transport, accessibility notes.
- Wikidata (CC0) / OSM (ODbL) temple directory import with attribution (needs owner OK for download and licence check).
- Instagram/Facebook view-only links per temple; one central account (needs Meta set-up).
- Store showcase for dharmic talents and voluntary contributions (with Store owner).
- Business offers for pilgrims near a kshetra (with Business).

## 10. Pending development and unresolved issues

| Id | Issue | Who |
| --- | --- | --- |
| S1 | **0 approved Pujaris**: nothing on the Pujari side can be used by a real temple | Owner approves first Pujari |
| S2 | No knowledge verifier named: 706 Gita rows, 0 released | Owner names a scholar |
| S3 | ~~Live /temple/space?v=temples shows "ఆలయం ఎంచుకోండి" to a visitor~~ Closed 8 Dec: caused by this container's blocked network, not the site; with the real public data the page shows "Thirumala" (gallery 02 retaken) | Closed |
| S4 | `sanatana-ask` Edge Function (v7) is deployed but its source is not in the repository; no screen calls it | SX + whoever deployed it |
| S5 | Three circle mechanisms reach devotees (gr_*, ic_*, consultant circle sc_*) | Circles owner (overlap 8) |
| S6 | Temple sign-in key is a separate identity from the Bharose number account | Jobs/architecture G4 |
| S7 | Committee is a label only; no separate services/offerings editor | SX |
| S8 | Stale information is labelled, but admins get no "reconfirm" prompt | SX |
| S9 | Complaint status, redaction, one exception dashboard, recovery drill, cost alerts: not started | SX + platform |
| S10 | Android APK is debug only; iPhone needs Apple membership | Owner |
| S11 | Heritage imagery with licence/provenance not started (drawn shapes only) | SX |
| S12 | Pilot (3 temples / 10 families) not started | Owner + SX |
| W1 | Bot still says "సనాతన AI"; approved name is "సనాతని AI" (6 Dec) | Coordinator (next bot release) |
| W2 | Hi hides 🛕 and 🪔 behind 0 (overlap 9) | Coordinator, owner approval |

## 11. Decisions

**Approved by the owner (with words and date):**
- Name సనాతని AI (6 Dec). Only the Bharose Store keeps Bharose branding inside the temple screens (7 Dec).
- Pujari-controlled home page, Bhaktula Vedika always reachable, sponsorship box, revenue to the temple, no money in the
  app (7 Dec, "You decide and make changes accordingly").
- Consultations Phase 2 with 13 categories; Vedas, Sanskrit and Agama Shastra refused as consultation topics (6 Dec).
- Payment stays off (PAYMENT_ACTIVE false); demo footer text is the owner's words.
- Live video only through YouTube Live, no own video infrastructure.
- Applied live with owner OK: roles/library (6 Dec), central help, consultations (6 Dec), updates/repeats (7 Dec),
  home/sponsors (7 Dec).

**Taken by SX under "You decide" (7 Dec, owner may reverse; recorded in docs/handover/decisions.md):**
- Commercial OK = temple top person (temple added_by) or an approved Pujari labelled 'committee'; who and when recorded.
- No separate "need-centric" document exists; the master plan is #537 + #560 + #593 + chat additions.
- Hospital REG bot change handed to the coordinator (only the coordinator deploys the bot).

**Awaiting the owner:**
- Approve the first Pujari(s) and the pilot temple(s).
- Name a knowledge verifier.
- Category limits for temple advertisements (e.g. no liquor, politics, paid astrology?) — raised by SX, not answered.
- Directory import, social accounts, Apple membership.

## 12. Repository branches, PRs and deployment status

| Item | State |
| --- | --- |
| PR #688 batch 1 (branding, voice announcements, status file) | Merged, published |
| PR #691 batch 2 (yatra plan, nearby temples, distress guard) | Merged, published |
| PR #694 batch 3 + migration temple_updates_repeats (ledger 20261207122229) | Merged, applied live, published (5d1b5103) |
| PR #700 batch 4 + migration temple_home_sponsors (ledger 20261207130227) | Merged, applied live, published (c8eb7a2d) |
| PR #698, #705 records | Merged (docs) |
| Earlier: #538–#568, #581–#583, #598, #599, #603–#605, #642, #648, #662, #665 | Merged |
| Open SX PRs | **None** (this workspace PR only, docs) |
| Open issues | #537, #560, #593 (master plan, kept open as the requirement source) |
| Old branches kept (not deleted): `claude/sx-batch1..4`, `-live`, `claude/sanatani-*`, `claude/sanatana-*`, `coord/sanatana-*`, `sanatana/*`, `temple-space*`, `feat/temple-screen*`, `bot/v43..v56-temple-*` | All merged or superseded; none carries unmerged live code that SX knows of |
| Release register | Both 7 Dec migrations and the publish recorded in `docs/RELEASE-REGISTER.md` |
