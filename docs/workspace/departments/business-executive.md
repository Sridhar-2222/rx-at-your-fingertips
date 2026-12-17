# 🟩 BX — Business Executive department: handover

Prepared 7 Dec 2026, about 20:00 IST, for the Bharose AI common workspace consolidation. Facts were checked against
main at fd04d98, the live database (read-only) and the bot source. Nothing in this file has been tested on a real phone,
except the one live call noted below. Status words: Built = merged on main and tested; Live = in production; Partial; New = not built.

Full operational journey (16 screens, audit, compliance, costs, open decisions):
https://claude.ai/artifact/KG3o1BTPPdcvgyneoFRMex

---

## Lane (owner, 7 Dec 2026 19:51 IST: "approve lane map")

BX owns **the shared AI Executive engine**. Hospital use of it is now steered by 🟩 Bharose Health, and the Surya
Hospital front desk (/talk) moves to Health (handover below). BX keeps building the engine for every establishment
type and supplies it to Health, Department 02 and any other lane, without redesigning their screens.

### Handed to 🟩 Bharose Health: Surya Hospital front desk

| Item | State on 7 Dec 2026 ~20:00 IST |
| --- | --- |
| Business row | `bz_businesses` word `surya`, kind hospital, live calls ON, 20 a day, not held, 5 facts, **no owner account linked** |
| Where customers reach it | `/talk/surya` (page, keyword answers, callback, live voice); WhatsApp `BIZ surya` / `HOS surya` (bot bizvoice, switch on) |
| Open risks | Google free tier may use call content (paid tier needs owner approval); page callbacks are stored but no screen or alert shows them; facts are thin |
| What Health decides | Who links the hospital's owner account, which facts to collect, whether live calls stay on before the paid tier, the hospital's own questions (doctors, emergency, consultation fee) |
| What BX still supplies | The engine: Training Centre questions, live voice, controls, and the Enquiries / unanswered / results screens once approved |

## 1. Purpose and participant roles

The owner gave this purpose on 7 Dec 2026 at 18:20 IST. BX builds one reusable customer communication and
assistance engine, the **AI Executive**. It understands what a customer needs, answers only from verified business
facts, explains the options, records the enquiry and connects the customer to the establishment. When the owner
authorises it, it can also mention special offers and help with sales enquiries.

It never invents prices, availability, discounts or commitments. Voice is one channel; text, WhatsApp and web use the
same knowledge. The measure of success is a customer's purpose completed, not a question answered.

| Role | Who | What they get |
| --- | --- | --- |
| Customer | Anyone with the link, a QR code or the WhatsApp word; no sign-in | Answers by voice or text, a callback, a request recorded |
| Establishment owner | Signed-in account linked to the establishment | Registers, trains the AI, switches live calls on and off, shares the link and QR |
| Staff *(proposed)* | Account the owner adds | Sees and follows up enquiries; cannot change facts or switches |
| Platform owner | Sridhar | Watches every establishment; can hold, rename, set limits or remove |

Establishments served: hospitals, clinics, diagnostic centres, hotels and function halls, restaurants, chemists (no
medicine talk), retail, education, real estate, automobile showrooms and service providers.

## 2. Features and sub-features

| Feature | Sub-features | Status |
| --- | --- | --- |
| Establishment registration | Register by name and type, link word made automatically, at most 2 per account | Built (live database) |
| Owner verification | Code sent to the establishment's own number, or the platform owner verifies | New |
| AI knowledge (training centre) | Type-specific questions for 9 types; speak or type; check before saving; private escalation contact; change or remove any answer | Built |
| Menu or price-list upload | Photo, PDF or Excel turned into drafted answers that the owner checks | New |
| Customer talk page `/talk/<word>` | Telugu/English, tap and talk (browser speech), keyword answers, callback form, 108 button | Built (live) |
| Live voice call | Gemini Live, Telugu/Hindi/English, interruptions, up to 30 minutes with 2 automatic reconnects, locked one-time token | Built; one real call made by the owner on /talk/demo |
| Request recording | Callback from the page saved | Partial: nothing is saved from a live call; page callbacks are not shown to anyone |
| Human assistance | Talk to a person, human hours | New on the page (the bot already offers a human) |
| Unanswered questions | List of what customers asked that had no answer, most asked first, answered back into training | New (the grouping rule exists in code) |
| Enquiry follow-up | Inbox with New / Contacted / Confirmed / Not possible and an alert | New |
| Customer feedback | Helpful / Not helpful + one line | New |
| Results | Calls, minutes, requests, confirmed, unanswered, feedback | New |
| Selling help | Authorised offers; negotiation guard (lowest allowed price, never reveal the limit) | Guard built and tested; not connected to any channel |
| Cost and usage controls | Per-establishment switch, daily call cap counted before any token, platform hold, call length | Built; minutes, per-customer limit and monthly budget are new |

## 3. Visual screen gallery

These pictures come from phone-size browser checks with stand-in data (no live data, no real AI call), except where
a caption says otherwise.

| Screen | Picture |
| --- | --- |
| Journey: three lanes, 16 screens | ![journey](bx/bx-00-journey.png) |
| Customer talk page (Telugu) | ![talk page](bx/bx-01-talk-page.png) |
| Live call in progress | ![live call](bx/bx-02-live-call.png) |
| Call ended | ![ended](bx/bx-03-call-ended.png) |
| Daily limit reached: callback offered | ![limit](bx/bx-04-daily-limit.png) |
| Callback form | ![callback](bx/bx-05-callback-form.png) |
| Talk page in English | ![english](bx/bx-06-talk-english.png) |
| Owner: register my business | ![register](bx/bx-07-register.png) |
| Owner: AI asks one question at a time | ![train](bx/bx-08-train-question.png) |
| Owner: live calls on, link and QR | ![owner live](bx/bx-09-owner-home-live.png) |
| Owner: Training Centre home | ![owner home](bx/bx-10-owner-home.png) |
| Platform owner: setup and watch (🆕 self-registered, ⏸️ held) | ![admin](bx/bx-11-platform-setup.png) |

## 4. WhatsApp entry and navigation

The bot itself belongs to the coordinator. BX only uses its entry words. Live bot: v103 (docs/RELEASE-REGISTER.md).

| Customer sends | Bot replies | Then |
| --- | --- | --- |
| `BIZ <word>`, for example `BIZ demo` | "Welcome to <name>. Ask about timings, address, services or a booking." For a health establishment it adds "Please type your question and do not write health details here." It comes with a **Talk** button | The Talk button opens `/talk/<word>`; typed questions are answered in chat from the same facts (bizvoice, since v84) |
| `CH <name>` / `HOS <name>` / `HO <name>` | Same as above, for a chemist, hospital or hotel of that kind | Same |
| A registered owner or staff number sends `BIZ <word>` | Owner/staff mode: report an expense, collection or issue by voice or text; `SUMMARY`; owner adds facts with `KB hours: …` | Saved after YES |
| Hi → Business door (v101/v102, Department 02) | Business menu in chat | Department 02's flow, not the AI Executive |

The feature switch `temple_flows.bharose_voice_ai` is **on** in the live database.

## 5. Operational journeys

1. **Establishment prepares**
   - Register (E2), then verify the owner (E3, new).
   - Answer the type-specific questions (E4) or upload a menu or price list (E5, new).
   - Switch live calls on (E1). This works only when profile, address, hours, contact, services, prices and the private escalation contact are saved, and the platform owner has not held the establishment.
   - Share the link and QR code.
2. **Customer asks**
   - Open the link, QR code or `BIZ <word>` (C1), then talk or type (C2, C3).
   - A verified answer comes from facts only. With no verified answer, a person or a callback is offered (C5, new) and the question is kept for the owner (E6, new).
   - The customer makes a request (C4), and the AI reads it back before saving.
3. **Establishment follows up**
   - The request reaches Enquiries with an alert (E7, new). Staff call and confirm.
   - The customer gives feedback (C6, new), and Results show measured value (E9, new).

Today the journey breaks at step 2's request:
- A live call cannot save anything.
- One callback from a real customer is stored in the live database (`bz_leads`, 1 page callback of 8 leads in total), but no screen or alert shows it to the establishment.

## 6. Interactions with other departments

| Department | Interaction | Boundary (owner, 7 Dec 18:20 IST) |
| --- | --- | --- |
| Business & Employment (Department 02, Jobs/architecture) | Offers, clearance stock and promoters belong there. The AI Executive would only *read* offers that department marks as authorised for customers | No feed exists yet (registry gap G1) |
| 🟩 Bharose Health | Steers hospital use of the engine and owns the Surya front desk (lane map). Chemist establishments use it for timings, services and callbacks only. Open with Health: whether chemist enquiries run on this engine or on Health's Rx Desk shop AI / Patient Connect (Admin finding) | Never reads stock, records or the Bharose Store; never names a medicine or a medicine offer |
| Coordinator (సూత్రధారి) | Bot entry words, bot versions, release register | BX never deploys the bot; it hands over bundles |
| Sanatani | None today. The engine could serve temple enquiries later | — |

## 7. Common facilities used

- Sign-in: Supabase auth, the `/auth?next=` return path, the PIN gate on private pages.
- `platform_owners` and `is_platform_owner()`.
- Bot-only mode: `/biz-exec` is in KEPT_SECTIONS; the private paths are in auth-content.
- Shared parts: the speech hook (`useListen`, `OnlineAsk`), net-status (Loading, LoadFailed), the Telugu/English language hook, SiteShell.
- Google key (GEMINI_API_KEY) on the server only; ephemeral Live tokens.
- `bz_*` tables, shared with the bot's bizvoice: the same facts serve chat, the page and live voice.

## 8. Existing working functionality (with evidence)

| What | Evidence |
| --- | --- |
| Live call, end to end | The owner's own call on /talk/demo, 7 Dec ("It has gone well") |
| Database checks for registration, go-live, hold and remove | SQL tests 99zzg (10), 99zzh (39), 99zzi (37) pass on the local suite; migrations live and verified |
| Owner and platform screens | Browser check scripts/biz-train-ui-check.cjs 18/18 (stand-in data) |
| Talk page and live-call screen | scripts/live-call-ui-check.cjs 10/10 (stand-in socket) |
| Live establishments (database, 7 Dec ~20:00 IST) | demo, hoteldemo, surya: live, 20 calls a day; rxdemo, shopdemo, suryapharmacy: off; none has an owner account linked |
| Live calls counted so far | 1 (counter in `bz_live_usage`) |

Not phone-verified: registration, training, go-live, hold and remove.

## 9. Proposed functionality

Proposed build order, once approved:
1. Enquiries inbox with alerts (E7).
2. Saving requests from live calls (C4).
3. Unanswered questions (E6).
4. Results (E9).

After that: owner verification (E3), upload of menus and price lists (E5), the staff role, the Talk to a person button,
feedback, minute counting, a per-customer limit, a monthly budget, and one engine for every channel (see 10).

## 10. Pending development and unresolved issues

- **Duplicated engines.** Four entry paths use three answer rules:
  - the bot's bizvoice (v84);
  - Department 02's chat Business menu (v102);
  - the talk page's keyword desk;
  - live voice.

  The coordinator's open PR #577 (voice engine milestone 1) and issue #673 (shared live voice engine) plan yet another engine. These should become one.
- **Privacy.** Google's free tier may use call content to improve its products. Real hospital or pharmacy callers need
  the paid tier first, which needs approval. Surya is live on the free tier with 5 facts.
- **Cost.** About ₹3.5–6 per 3-minute call on the paid tier; ₹0 on the free tier. Which tier the key runs on is not
  confirmed.
- **Screens break newer rules.** They predate the 7 Dec screen rules (APPROVED.md §3): they are light teal, not dark;
  there is no header photo space, no Suggest a change box and no numbered tree.
- **Identity.** `bz_businesses` is separate from the business identities in customer_vault and bs_shops (registry gap G4).
  A Business-door owner has to register again for the AI Executive.
- **Publication not verified.** PR #697 is merged and its migration is live. The release register says the 18:45 and
  18:50 publishes carried it, but BX has not checked the live site itself.

## 11. Decisions

**Approved by the owner**

| Date (IST) | Words | Decision |
| --- | --- | --- |
| 7 Dec | "apply" (PR #679) | Live voice daily cap migration |
| 7 Dec | "go" | Live voice settings in code |
| 7 Dec | "we are working with app, not bot — cancel all restrictions" | Live voice in the app for every type, pharmacies included (with the no-medicine rules) |
| 7 Dec | "build it" + "apply" | Per-establishment switch and limit, owner sign-in, Training Centre |
| 7 Dec | "build self-service" + "Apply merge PR 697 and publish" | Owners register, train and go live themselves |
| 7 Dec 18:20 | BX job card | Purpose and boundaries (section 1, section 6); commercial model undecided; no deployment; complete journey before further development |
| 7 Dec 19:51 | "approve lane map" | BX = shared AI Executive engine; hospital use steered by Health; Surya front desk moves to Health |

**Awaiting approval**

| Decision | Who decides |
| --- | --- |
| Bot entry words and whether bizvoice (v84), v102-biz and PR #577 call the one engine | Coordinator, with BX |
| Owner verification method | Owner |
| Paid Google tier for real health callers | Owner |
| Customer call length (proposal: 5 minutes) | Owner |
| Surya front desk pilot | 🟩 Bharose Health (lane map) |
| Build order starting with Enquiries (section 9) | Owner |
| Add an AI Executive section to docs/requirements/APPROVED.md §6 with the 18:20 words | Owner / architecture session |

## 12. Branches, PRs and deployment status

| PR | Branch | What | State |
| --- | --- | --- | --- |
| #670 | claude/business-executive-core | Training questions, negotiation guard, owner voice updates | Merged |
| #671 | claude/bx2-live-voice | Locked Gemini Live token with daily cap | Merged |
| #675 | claude/bx2b-live-call | Live call on the talk page | Merged |
| #679 | claude/bx2-applied | Cap migration live; demo hospital only | Merged |
| #683 | claude/bx-live-test-on | First live test on | Merged |
| #686 | claude/bx-more-demos | Hotel, shop and pharmacy demos; 30-minute calls | Merged |
| #690 | claude/bx-training-centre | Switch and limit per establishment, Training Centre | Merged |
| #697 | claude/bx-self-service | Self-service registration and go-live | Merged; migration live |
| #704 | claude/bx-journey-record | Docs: publication unverified, journey link | Open, not merged |
| this PR | claude/bx-master-workspace | This handover and pictures | Open, not merged |

Live migrations from BX:
- 20261207062444_bz_live_voice_usage
- 20261207112123_bz_app_owners
- 20261207122452_bz_self_service

Earlier `bz_*` migrations, 20261204200000_bharosa_voice_ai and 20261206091000_biz_talk_page, came from the voice-AI
work before BX.

No deployment has been started by BX since the owner's 18:20 instruction.

## Overlaps and contradictions seen from BX (for every department)

1. **Resolved by the lane map (19:51 IST):** BX owns the shared AI Executive engine; hospital use is steered by Health.
   The register's lane table is the Coordinator's to update; APPROVED.md §9 is recorded by the architecture lane (PR #717).
2. **Registry row BIZ-1 / 5** ("AI front desk … move off the ordinary path") versus the owner-approved self-service, where
   any owner registers. This needs alignment, not an override.
3. **Registry PH-5 / pilot 2** (Surya front desk LIVE) is correct about the page. But Surya has no owner account and no
   enquiry inbox, and the free-tier privacy issue above applies.
4. **Three or four answer engines** for the same facts (section 10).
5. **Four business identities**: bz_businesses, customer_vault businesses, bs_shops and the Business door.
6. **BX screens do not follow APPROVED.md §3** (dark colours, header photo space, Suggest a change box, numbered tree).
   BX will fix this within its own screens after the acceptance examination agrees the layout.

BX has read docs/requirements/APPROVED.md, docs/RELEASE-REGISTER.md, docs/architecture/registry/ and the Screens / Business
offers handover with its overlaps list (PR #712). Answers to that list:

- **Overlap 1 (four business models):** agreed. BX's `bz_businesses` should hang off the one shared business identity
  once it is agreed; BX will not add another business table. Until then, a Business-door owner registers again for the AI Executive.
- **Overlap 5 (offers feed vs BX lead capture):** proposed split. The Business & Employment department owns offers and
  Today's Spotlight across shops. BX owns the conversation for one establishment, answers from that establishment's facts,
  reads only offers that department marks as authorised for customers, and records the enquiry for that establishment.

BX will read each further handover as it arrives before making further design decisions.

## Notes on the Admin Master Workspace (read 7 Dec ~20:05 IST)

- The BX card says "AI Training Centre (now owner-gated by #703)". Only the **setup page** `/biz-exec/admin` is
  platform-owner-gated. The Training Centre `/biz-exec` stays open to signed-in owners, as self-service needs.
- Its pending line "register each business (bz_businesses + bz_staff) and add facts with KB lines" is out of date:
  since PR #697, owners register and train themselves in the app.
- Admin finding "AI front desk overlap (BX engine vs Health's Rx Desk shop AI / Patient Connect)" is open for BX and Health.
