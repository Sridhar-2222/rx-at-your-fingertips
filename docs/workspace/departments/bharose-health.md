# 🟩 Bharose Health · భరోసే ఆరోగ్యం — departmental handover

Session lane (owner, 7 Dec 2026): **Chemist · Patient · Distributor** (Bharose pharma). Snapshot 7 Dec 2026, ~20:30 IST.
Facts were checked against main (`e03af09` + docs), the live database and the live bot loader at that time.

Status words, as in the registry: **LIVE** (in production, not phone-verified unless stated) · **BUILT** (merged but
hidden, switched off or tester-only) · **CODE ONLY** (on a branch or not published) · **DESIGN** (approved mockup, no
code) · **FROZEN** (owner's "one loop first", 7 Dec 18:12 IST) · **MISSING**. Nothing in this department is **WORKING**
yet: no complete journey has passed on a real phone.

---

## 1. Purpose and participant roles

**Purpose (owner's words).** "Chemist first; the chemist's first need is patients reaching the chemist." "Customer
connectivity first, business improvement optional." "We never sell or buy, we only create the interface." Patients pay
nothing; chemists pay later (model not final, APPROVED.md §5).

**Current focus (owner, 7 Dec 18:12 IST: "Agree — one loop first").** One loop, done fully, before anything else:
a patient asks their own chemist "Is it available?" → the chemist answers ✅ Available / 🔄 Can arrange / ❌ Not available
with a price and a collect time → the patient collects. Pilot: the owner's own shops (Mega first, Shop 33 next).
Success: about 50 regular patients use it every week. Everything else below is kept but **FROZEN** until then.

| Role | Who | Why they come | Why they return | Opportunity created for others | Registry id |
| --- | --- | --- | --- | --- | --- |
| Chemist (owner) | Local pharmacy owner | Patients ask before coming; regulars stay | New requests, refills due | Patients get a sure answer; distributor gets real demand | PH-1 |
| Pharmacy staff | Signed in to the same shop | Answer requests, bill photos in a few taps | Daily work | Owner sees the shop's numbers | PH-2 |
| Patient / customer and family | The chemist's customers | No wasted trip; reports kept safe; free | Answers, refills | Chemist keeps the customer | PH-4 |
| Distributor | Supplies chemists | Shortages turn into orders | New orders | Chemists get supply | PH-3 (FROZEN) |
| Hospital, doctor, diagnostic / other medical services | — | In the Bharose Pharma design only | — | — | PH-5…7 (shared, see overlaps H4) |
| Platform owner / testers | Owner and TEST accounts | Tester switch opens hidden screens for acceptance | — | — | — |

## 2. Features and sub-features

**A. The one loop: built and live.**

| Feature | Sub-features | Where | Status |
| --- | --- | --- | --- |
| Join my chemist | Shop join link `/join/<code>` · "Join on WhatsApp" · email backup · consent tick | `/join/$code`, `/my-shops` | LIVE (opened to all signed-in patients 7 Dec, #701) |
| Ask my shop | Say the whole list (🎤 or type) · one-by-one / prescription photo · send | `/my-shops?job=order` | LIVE |
| Shop's answer | ✅ Available / 🔄 Can arrange / ❌ Not available · price (₹) · collect time (today 6 pm, tomorrow 11 am / 6 pm, day after 11 am) · optional note | `/patient-orders` | LIVE (Stage 1, #695; DB `20261207122342`) |
| My orders | Answer, price, collect time, cancel while open | `/my-shops?job=orders` | LIVE |
| Patient Connect tile | Waiting count, arranging count, **"This week: N asked"** | `/rx-desk` (top) | LIVE (#701) |
| Shop code card | Code, share on WhatsApp, make a new code | `/patient-orders` | LIVE |
| Push to patient | "Your shop answered / is arranging" with no medicine names | web push | LIVE, not phone-verified (1 subscription on the platform) |
| WhatsApp door | 💊 My chemist row (Hi → 0) · MY CHEMIST / నా కెమిస్ట్ typed · one signed-in link to My shops | bot v104 | LIVE (v103 18:50, v104 19:32 IST) |
| Saved reports | Camera · **Photo from gallery** · PDF / other file | `/my-records?task=records` | LIVE (#692), tester-only page |
| Tester switch | Approved TEST accounts open hidden screens | `app_testers`, `am_i_tester()` | LIVE (#684; 10 testers) |

**B. Older chemist and patient work (kept, not part of the loop):** Rx Desk four quadrants and consultant
(chemist AI master structure, 5 Dec), bill photos and readers, shortage book, special drugs, stock book, GST pages,
patient companion, medicine times and reminders, caregivers, appointments, readings. These are LIVE or BUILT as recorded
in `AGENTS.md`; the Rx Desk and its quadrants stay open, the patient pages stay tester-only.

**C. Bharose Pharma architecture (owner #681, 7 Dec): DESIGN, FROZEN.** Approved mockup with 7 roles and 775 sheets:
https://claude.ai/artifact/ff1308fc-1641-445b-8dcb-bdb7ef474ca8 (gallery below).

- **Chemist (10 + optional 1):**
  1. 📲 Patient Connect (requests, refills, new/old, delivery, recorded voice)
  2. 🛡️ Special drugs
  3. 🧾 Bill status
  4. 🚚 Distributor connect
  5. 🔍 Find medicines
  6. 🏷️ Sell stock
  7. 💬 Customer support
  8. ⭕ Circles
  9. 🧑‍⚕️ Find staff
  10. ❤️ Pharmacy Health (optional: inventory, expiry, non-moving, purchases, sales & profit, expenses, staff, growth)
- **Distributor (10):** find chemists · find hospitals · orders · products & availability · bill status · schemes ·
  returns · customer support · circles · business growth.
- **Hospital (10):** patients · front desk · department services · doctors & RMPs · appointments · find staff ·
  procurement · customer support · circles · growth.
- **Other medical services (8 kinds × 6 pages):** diagnostics, pathology, surgical, equipment, home care, physio,
  ambulance, other. Each kind has: business page, catalogue, enquiries, bookings, support, circles.
- **Bharose Store, patient side (10):** find medicines · chemists · doctors · hospitals · labs · diagnostics · surgicals ·
  emergency · my connections · records.
- **Common (8):** AI voice · business AI support · AI training centre · recorded voice · circles · secure chat ·
  customer retention · personal AI help.

## 3. Screen gallery

The real screens are the live app's own pages at phone size. They were rendered locally with **synthetic data** (made-up
names and medicines) as a signed-in patient and a signed-in chemist, because live data cannot be shown. The script is
`scripts/bharose-health-gallery.cjs`. Telugu first; English versions sit beside them in the folder.

| Screen | Telugu | English |
| --- | --- | --- |
| Entry page (signed out) | ![](../gallery/bharose-health/te-01-entry-landing.jpg) | ![](../gallery/bharose-health/en-01-entry-landing.jpg) |
| Join link, signed out: Join on WhatsApp | ![](../gallery/bharose-health/te-02-join-signed-out.jpg) | ![](../gallery/bharose-health/en-02-join-signed-out.jpg) |
| Join link, signed in: consent + Join | ![](../gallery/bharose-health/te-03-join-signed-in.jpg) | ![](../gallery/bharose-health/en-03-join-signed-in.jpg) |
| My shops (three jobs) | ![](../gallery/bharose-health/te-04-my-shops.jpg) | ![](../gallery/bharose-health/en-04-my-shops.jpg) |
| Ask my shop: say the list | ![](../gallery/bharose-health/te-04c-ask-my-shop.jpg) | ![](../gallery/bharose-health/en-04c-ask-my-shop.jpg) |
| My orders: answer, price, collect time | ![](../gallery/bharose-health/te-04b-my-orders-answers.jpg) | ![](../gallery/bharose-health/en-04b-my-orders-answers.jpg) |
| My records (tester-only) | ![](../gallery/bharose-health/te-05-my-records.jpg) | ![](../gallery/bharose-health/en-05-my-records.jpg) |
| Saved reports: Photo from gallery | ![](../gallery/bharose-health/te-05b-saved-reports-gallery.jpg) | ![](../gallery/bharose-health/en-05b-saved-reports-gallery.jpg) |
| Rx Desk: Patient Connect tile + this week | ![](../gallery/bharose-health/te-06-rx-desk-patient-connect.jpg) | ![](../gallery/bharose-health/en-06-rx-desk-patient-connect.jpg) |
| Patient orders: shop code + requests + answer buttons | ![](../gallery/bharose-health/te-07-patient-orders.jpg) | ![](../gallery/bharose-health/en-07-patient-orders.jpg) |
| Patient orders after tapping Available | ![](../gallery/bharose-health/te-08-answer-price-time.jpg) | ![](../gallery/bharose-health/en-08-answer-price-time.jpg) |

**Approved Bharose Pharma design (#681)** (mockups; preserved as approved, not code):

| Pharma home | Chemist | Pharmacy Health (optional) | Chemist feature sheet |
| --- | --- | --- | --- |
| ![](../gallery/bharose-health/design-20-pharma-home.jpg) | ![](../gallery/bharose-health/design-21-chemist.jpg) | ![](../gallery/bharose-health/design-22-pharmacy-health-ai.jpg) | ![](../gallery/bharose-health/design-28-chemist-feature-sheet.jpg) |

| Bharose Store (patient) | Distributor | Hospital | Other medical services | Common facilities |
| --- | --- | --- | --- | --- |
| ![](../gallery/bharose-health/design-23-store.jpg) | ![](../gallery/bharose-health/design-26-distributor.jpg) | ![](../gallery/bharose-health/design-25-hospital.jpg) | ![](../gallery/bharose-health/design-24-other-services.jpg) | ![](../gallery/bharose-health/design-27-common-facilities.jpg) |

## 4. WhatsApp entry and navigation

These screens are drawn from the **live bot v104 reply text**. The WhatsApp frame is an illustration, not a phone
screenshot.

| 1. Hi → work card | 2. 0 → role list (💊 My chemist, row 2) | 3. Tap or type → one link |
| --- | --- | --- |
| ![](../gallery/bharose-health/te-wa-1-hi.jpg) | ![](../gallery/bharose-health/te-wa-2-list.jpg) | ![](../gallery/bharose-health/te-wa-3-mychemist.jpg) |

English: `en-wa-1-hi.jpg`, `en-wa-2-list.jpg`, `en-wa-3-mychemist.jpg`.

| From WhatsApp | Goes to | Status |
| --- | --- | --- |
| Hi → 0 → 💊 నా కెమిస్ట్ / My chemist | WhatsApp-only account if needed → one signed-in `/go` link (10 min) → `/my-shops` | LIVE v104 |
| MY CHEMIST · mychemist · నా కెమిస్ట్ · నా మెడికల్ షాప్ (end marks allowed) | same | LIVE v104 |
| "Hi my chemist" | same | LIVE v104 |
| Join page button "Join on WhatsApp" | types MY CHEMIST; the shop code waits on the phone for 1 day | LIVE |
| Hi Chemist AI · CHEMIST · 💊 Chemist AI row | Rx Desk link for a shop member (chemai.ts) | LIVE |
| TODAY · MONEY · DUES · STAFF · GST | chemist desk in chat, counts and money only | LIVE (v35+) |

Rule 00 holds everywhere: WhatsApp never carries medicine names, orders, order updates, bills or lists. The reply text
for My chemist names no medicine (Deno test).

## 5. Feature-by-feature operational journeys

| # | Journey | Steps | Status |
| --- | --- | --- | --- |
| J1 | Patient joins their chemist | Shop sends its link → patient opens `/join/<code>` → Join on WhatsApp → bot link → My shops (code waiting) → consent → Join | LIVE, **blocked for Mega**: real Mega has no join code yet (owner makes it on Rx Desk → Patient orders) |
| J2 | Patient asks "Is it available?" | My shops → Ask my shop → say the list → check → Send | LIVE, not phone-verified |
| J3 | Chemist answers | Rx Desk → Patient Connect (waiting count) → Patient orders → ✅ / 🔄 / ❌ + price + collect time → push to patient | LIVE, not phone-verified |
| J4 | Patient sees the answer and collects | Push → My orders → answer, price, time → collects at the counter | LIVE, not phone-verified |
| J5 | Owner watches the one number | Rx Desk tile "This week: N asked" | LIVE (live count today: 0) |
| J6 | Patient keeps reports | My records → Find my saved reports → Camera / Gallery / PDF | LIVE, tester-only page |

Phone acceptance tests: AT-11 (registry) and PC-1…PC-6 in the Jobs/architecture session's chemist pilot plan
(https://claude.ai/artifact/2qFqpS2wEgbpXq8gjvhwCs). We use those tests and write no second set.

## 6. Interactions with other departments

| Department | Interaction | State |
| --- | --- | --- |
| Jobs / architecture | Participant registry, APPROVED.md, release register, chemist pilot plan, Shop 33 owner fix (19:30 IST), found the Mega link blocker (#710) | Working together |
| Coordinator (bot) | Bot v103 and v104 were deployed **by this session on the owner's direct words** ("deploy the mychemist word", "approve bot v104"), recorded in whatsapp/AGENTS.md and the release register (#707, #711) | Recorded; see overlap H11 |
| Business AI Dept 02 / BX | AI Executive serves chemists and hospitals for timings, services and callbacks only; never reads stock or the Store | No overlap in code; design overlap H4, H8 |
| Screens / Business offers | Landing cards for Chemist and Hospital point to our homes | Fine |
| Sanatani | None by design (no health data in temple spaces) | — |
| Circles / Bharose Store (common engines) | Design uses Circles and Store; we build neither (overlaps H5, H7) | Waiting for the engines |

## 7. Common facilities used

- WhatsApp-only account from the number, one-time `/go` links (`wa_go_create`, `/my-shops` already allowed).
- Supabase Auth + RLS.
- The bot-only gate (`src/lib/bot-only.ts`: KEPT_SECTIONS now has `/join`, `/my-shops`).
- Tester switch (`app_testers`).
- Web push (`push_subscriptions`, `notifyPreorderPatient`).
- Speech list input (SayList, `useListen`).
- Patient vault storage.
- Rx Desk shell.
- SiteShell, language hook, net-status.
- Release register.

## 8. Existing working functionality (live, not phone-verified)

- Stage 1 answers with price and collect time: DB `20261207122342`; app published ~18:08 IST (deployment e52a8b5a).
- The one loop opened to real patients, plus the weekly count: app published ~18:45 IST (deployment 77332664, main
  4c21f08). The live bundle was checked for the new strings.
- Bot v104 is live as edge version 164. Live checks returned 403 / 401 / 403. Rollback: v103.
- Live counts at 20:30 IST:
  - real Mega: 2 members, **0 codes, 0 linked patients, 0 requests**;
  - Shop 33: 1 code, 1 link;
  - My shops links made by the bot: **0**;
  - testers: 10.

## 9. Proposed functionality (FROZEN until the one-loop target)

- Stage 1.3: one request to up to 5 consenting shops. **Needs a legal check first** (may look like e-pharmacy aggregation).
- Stage 1.4: shortage → distributor order with no patient data.
- Stage 2: shop AI tables (`rxd_shop_ai` migration, waiting for the owner), Telugu conversation, recorded voice, Store
  share.
- Stage 3: bill disputes, Pharmacy Health with saved money data, schemes and branches, surplus stock between chemists
  (legal check).
- The rest of the Bharose Pharma design in §2-C.
- **Circle features for every health page** (owner, 8 Dec 2026 10:10 IST: "remove weekly quiz, show 24 today in my circles, keep
  live talk session. Great."). Built on the common circle engine (overlap 8), after the one-loop target. Kept:
  1. 🎙️ Telugu voice posts
  2. 🩸 Blood needed alert (blood group, hospital, by when; no patient names)
  3. 🔎 Shortage radar between licensed chemists (information only)
  4. 🎪 Event poster zone
  5. ⭐ Helpful badges
  6. 🎉 Celebration cards
  7. ⏳ 24-hour shop status
  8. 🔊 "Today in my circles" read aloud in Telugu
  9. 🎤 Live talk session

  Removed: weekly quiz. Never allowed: polls or posts on selling prices or margins (competition law), and any patient
  information.

## 10. Pending development and unresolved issues

1. **Real Mega join code**: the owner creates it on Rx Desk → Patient orders. Stop sharing `/join/5XYVRFJS` (the Pilot test
   shop). *Owner.*
2. **First phone pass** of J1–J4 on two phones (owner + one regular patient); PC-1…PC-6. *Owner + this session.*
3. **PR #711** (records for bot v104) is open and ready; docs only.
4. Patient pages use the old light teal theme; Rx Desk is dark (APPROVED §3 says dark). Overlap H1.
5. `/patient-orders` title says "patients' pre-orders"; the naming rule says "customer". Overlap H2.
6. Rx Desk "⚡ Do now" (వెంటనే పని) button text is almost invisible (dark text on a dark button). Overlap H3.
7. `/my-records` and the other patient tools are still tester-only; only the join page and My shops are open.
8. Push answers are not yet tried on a real phone (1 subscription platform-wide).
9. The registry still says PH-4 "Tester-only" and the Patient department "Hidden". Since #701, `/join` and `/my-shops` are
   open. The registry owner (Jobs/architecture) to update.

## 11. Approved decisions and decisions awaiting approval

**Approved (owner's words, 7 Dec 2026 unless dated):**

| Decision | Words |
| --- | --- |
| Bharose Pharma architecture: dark, vector icons, short te/en headings, minimum clicks, no yellow; connectivity first | #681 spec |
| Tester switch + TEST accounts | "approve A and B" |
| Publish tester switch | "Approve f" |
| Stage 1 database | "approved stage 1 database" |
| Publish Stage 1 | "Approve f publish stage 1" (18:04) |
| One loop first; freeze the rest | "agree one loop first." (18:12) |
| Open the loop to real patients | "approve G, open the loop." (18:14) |
| Deploy the MY CHEMIST word (bot v103) | "deploy the mychemist word." (18:46) |
| Bot v104: My chemist button | "approve bot v104" (19:31) |
| Bot v105/v106: VOICE TEST voice clip, Indian accent | "అప్పుడు వాయిస్ టెస్ట్" (22:53), "Use indian voice" (23:00) |
| Circle features (9 kept, weekly quiz removed) | 8 Dec 10:10: "remove weekly quiz, show 24 today in my circles, keep live talk session. Great." |
| Patients pay nothing; chemists pay (model not final) | APPROVED.md §5–6 |

**Awaiting the owner:**
- Hi shows the role list with the last-used role first (G3, overlap 9). This session supports it; the coordinator plans
  it.
- Which theme the patient pages follow (H1).
- Who owns the hospital design (H4).
- Clean-up of duplicate chemist businesses (H10). Nothing is deleted meanwhile.

## 12. Repository branches, PRs and deployment status

| PR / branch | What | State |
| --- | --- | --- |
| #684, #685, #687 | Tester switch, two crash fixes | Merged, published |
| #692 | Photo from gallery | Merged, published |
| #695 | Stage 1 answers + Patient Connect tile | Merged, published |
| #701 | One loop: join + My shops open, weekly count, MY CHEMIST word source | Merged, published 18:45 |
| #707 | Bot v103 loader + records | Merged |
| #711 `claude/bot-v104-my-chemist-row` | Bot v104 loader + records | **Open** (docs/loader file only; bot already live) |
| this PR `claude/workspace-bharose-health` | This handover + 37 pictures + gallery script | Open, docs only; stacked on #716 |

| Live | Version |
| --- | --- |
| WhatsApp bot | v104 (CODE_ID v104_b64, sha e82a4e87…, client "Tg"), edge version 164; rollback v103 |
| App (Lovable) | deployment 77332664 (main 4c21f08), checked live bundle index-CJQSimeH.js |
| Database (this lane today) | `20261207092949_app_testers`, `20261207122342_preorder_responses` |
