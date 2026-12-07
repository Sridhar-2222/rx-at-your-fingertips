# Bharosa AI — master development specification

Status: PROPOSED. Written 7 Dec 2026 from the owner's master brief, expanding GitHub Issue #672.
Nothing in this file is built or verified by this document. Each feature below is marked as
**Exists** (code is in the repo, not yet proven end to end), **Partial**, **Proposed** or **Blocked**.
Only the owner decides priorities and approves any step that is destructive, deployed, paid or medicine-related.

Owner's motto (21 Nov 2026): every feature works in one to two taps or one spoken sentence. The app splits and fills;
the person checks and taps once. Extras go under "More". First things first, perfect later.

---

## 1. Why we are changing the approach

The first version asked people to maintain data: chemists to keep stock, patients to keep health records, owners to
keep catalogues, employees to learn several screens. Most people will not do that.

Successful connectivity platforms give the customer something from outside: customers, products, jobs, employees,
extra income, better prices, business, services and help.

Priorities for every participant:

- Getting customers, products, employment and employees.
- Getting additional income, better prices, business opportunities.
- Getting services and assistance.

Existing management tools stay valuable. They must not be the reason someone has to take part.

## 2. Five principles

| Principle | Meaning |
| --- | --- |
| Simplicity | Minimum clicks, minimum learning |
| Connectivity | Connect people with people, products and opportunities |
| Usability | Works for people unfamiliar with technology |
| Affordability | Affordable for customers and participating businesses |
| Delegation | The AI does as much of the work as possible for the user |

Order of value: **connectivity first, assistance second, management third.**

The product is an intelligent assistant that operates the software for the person, not software the person has to operate.

## 3. Architecture (app-first)

Channels, in order of importance:

1. Web app (the main experience; no install needed to use a service).
2. Android app (the same web app in a shell; already built, see `android-shell/`).
3. WhatsApp (permitted entry, communication and notifications; see the hard rule in section 12).

All channels use one **Bharosa AI brain**: voice, language, understanding, context, actions. The brain calls the
same backend functions. Departments differ by instructions and permissions, not by separate AIs.

Existing operational infrastructure stays: Supabase (data, permissions, RLS, RPCs), the existing free Google model
routes, OCR, the WhatsApp bot, and the existing feature screens.

Rule: nothing requires a compulsory install when the web app can deliver the service.

## 4. Universal home — proposed direction (NOT to be built before pilot approval)

Target: the first screen says what the user can gain by joining, not a list of roles.

Proposed tiles (Telugu first, with English):

- ఆదాయం — "ఉద్యోగం · అదనపు సంపాదన" (must always appear with these words, so employees see they can find jobs)
- సిబ్బంది — Find employees
- కస్టమర్లు — Find customers
- అమ్మకం — Sell products
- కొనుగోలు — Find products
- బుకింగ్స్ — Bookings
- సేవలు — Services
- ఆరోగ్యం — Healthcare
- భక్తి — Devotion
- మీ సర్కిల్స్ — Circles
- వినోదం — Entertainment
- నా స్పేస్ — My Space

Constraints:

- Existing roles, permissions, features and departmental pages stay intact. The universal home is an added front door.
- Role selection changes navigation only, never account type or authorisation.

## 5. Patient — first development priority (pilot)

### 5.1 Opening

Home shows a large microphone, a text box and a photo button. Opening question (Telugu):
**మీకు ఏం సహాయం కావాలి?**

Optional direct tiles: మందులు · డాక్టర్లు · హాస్పిటల్స్ & ల్యాబ్స్ · అత్యవసర సేవలు · సర్జికల్ వస్తువులు · ఇంటి వద్ద సేవలు.
Bottom bar: Home · Requests · Records · My Space.

When the patient picks medicines, the AI asks:
**మీకు మందులు పొందడంలో ఏమైనా ఇబ్బంది ఉందా? చెప్పండి, మీకు సహాయం చేస్తాను.**

The patient may speak, type, photograph a medicine strip, or upload a prescription through a secure interface.
Do not force a role or category choice before the patient explores. Sign-in is required only for sensitive actions.

Current state: the patient home (`/my-health`) has Say it, the Companion (`/companion`), medicine times
(`/medicine-times`), records, Find my information, and Talk to Fingertip (`/talk`). **Partial.** It is not the
conversational medicine-enquiry flow described here.

### 5.2 One request, one consolidated result

Example (owner's case): "మా అమ్మకి షుగర్ మందులు ప్రతి నెలా కావాలి. ధర ఎక్కువగా ఉంది. మా ఇంటి దగ్గర తక్కువ ధరలో దొరికేలా చూడండి."

The AI identifies: monthly supply, affordability, nearby pharmacies, possible lower-priced brands and generics.
It asks for the existing medicine details if they are missing. With consent, it searches verified data and starts
the relevant pharmacy enquiries. The patient gets **one result screen** with actual summaries (not nine more buttons):

- Nearest pharmacy · Better price · Lower-priced brands · Generic alternatives · Home delivery
- Procurement assistance · Night pharmacies · Medicine information

Each summary is populated by real information. Where nothing verified exists, the screen says so.

### 5.3 Patient feature checklist (retain all, even if hidden behind conversation)

1. Medicine search: brand, composition, voice, strip photo, prescription photo; unavailable, emergency, regular monthly medicines; procurement requests; responses shown as they arrive, nonurgent enquiry window up to 24 hours, no guarantee of supply.
2. Pharmacy selection: distance, final price, availability, service quality, home delivery, willingness to arrange, night and 24-hour pharmacies, contact, directions, preferred pharmacy. The platform never forces a particular pharmacy.
3. Affordable medicines: lower-priced branded alternatives, generics, verified composition/strength/dosage form/release, equivalent unit price, monthly and annual savings, nearby stockists, Jan Aushadhi Kendras, pharmacist guidance, prescriber approval where required, recurring affordable supply.
4. Surgical and healthcare products: surgical items, equipment, orthopaedic supports, diabetic care, patient care, bedridden needs, equipment rental, emergency surgical items.
5. Medicine information: composition and strength, approved uses, side effects, precautions, storage, interactions, equivalent brands, ask a pharmacist. General education only; no dosing advice beyond the label and the prescriber.
6. Doctors: nearby, specialists, available now, online consultation, urgent non-emergency consultation, prescription by a registered practitioner where appropriate, second opinion, appointments.
7. Hospitals and diagnostics: nearby, speciality, emergency facilities, contacts, diagnostic centres, test prices and availability, home sample collection, check-up packages.
8. Emergency: ambulance, emergency hospital contacts, night pharmacy, urgent medicine and surgical item availability, helplines. **Emergencies are never held behind an enquiry window.**
9. Home care: nurses, attendants, physiotherapy, elderly and bedridden care, equipment rental, home medicine delivery.
10. Regular support: monthly requirements, refill reminders, advance requests, preferred pharmacy, renewal consultation, family needs.
11. Personal tools (optional, never compulsory): prescription vault, reports, medicine history, health records, health information, AI information assistance.

### 5.4 Pharmacy responses

Each pharmacy answers with one of: **available now · can arrange today · can arrange tomorrow · unavailable**, plus an actual quote where given.
Responses reach the patient as they arrive, timestamped, marked pending or confirmed. A 24-hour window is not a guarantee of supply and never applies to emergencies.

## 6. Medicine substitution — verified data only

AI general knowledge is **not** a source for alternatives.

Sources to verify and license before use: distributor product master (consenting distributors), participating distributor catalogues,
manufacturer information, Jan Aushadhi catalogues, medicine packaging, and appropriately licensed databases.

Each product record must distinguish: brand, manufacturer, active ingredients, strength, dosage form, release mechanism, pack size,
verified price, source and verification date.

Rules:

- Identical composition alone does not establish interchangeability. Pharmacist or prescriber confirmation is needed.
- High-risk or complex products (for example modified-release, narrow-therapeutic-index) are excluded from automatic suggestions.
- With no verified mapping, the patient gets an **affordability assistance request** for professional review, not an unverified AI suggestion.
- Pilot proposal: about 100 common compositions, each verified before it is shown.
- No AI prescribing. No fabricated prices, stock or substitutions. No claim that a database has been acquired until it has.

## 7. Chemist — revised priorities

The chemist first receives business, not a data-entry job. Daily sales daybook accounting stays outside the primary scope.

| Priority | Feature | Sub-features |
| --- | --- | --- |
| 1 | Customers | Patient requirements, new customers, refill requests, existing patients |
| 2 | Find medicines | Unavailable medicines, shortage requirements, supplier responses |
| 3 | Sell stock | Eligible non-moving stock, excess, near-expiry, returns (subject to licensing and expiry rules) |
| 4 | Find staff | Experienced staff, freshers, part-time |
| 5 | Orders | Shortage list, stockist directory, send and track orders |
| 6 | Distributors | Existing and new suppliers |
| 7 | Sales | Patient orders, sales slips, GST invoices, print and share |
| 8 | Purchases | Distributor bills, invoice OCR, purchase bills, returns |
| 9 | Stock | Expiry, non-moving, stock book, products, special drugs |
| 10 | Money | Monthly sales, expenses, profit, outstanding |
| 11 | Reports | Margins, fast movers, stock reports, stock checks |
| 12 | Staff | Team commands, attendance, advances |
| 13 | Documents | Vault and business records |
| 14 | Learn | Pharmacy knowledge and business assistance |

Four quadrants stay: Sales (walk-in and homebound, chronic patients, advance requirements) · Inventory (shortages, expiry,
non-moving, procurement) · Accounting (monthly sales, expenses, profit, MoM and YoY) · Tools (vault, calculator, OCR, distributor connectivity, AI).

Computerised shops may optionally export stock reports to find eligible opportunities, with consent. Do not infer actual stock from purchases.
Any redistribution must comply with pharmacy licensing and medicine supply regulations.

## 8. Distributor

| Priority | Feature |
| --- | --- |
| 1 | Find new chemists |
| 2 | Receive new orders |
| 3 | Sell eligible stock |
| 4 | Find suppliers |
| 5 | Find hospitals |
| 6 | Find employees |
| 7 | Stock management |
| 8 | Returns |
| 9 | Dues |
| 10 | Accounts |
| 11 | Reports |
| 12 | Learn |

Preserve: product Excel upload, product mapping, private rates, order confirmations, short-supply communication, bill return,
branch ledgers, chemist invitations.

## 9. Other participants (common connectivity)

| Participant | Looking for |
| --- | --- |
| Patient | Medicines, affordable prices, doctors, healthcare |
| Chemist | Customers, products, suppliers, employees |
| Distributor | Chemists, hospitals, orders, suppliers |
| Hospital | Patients seeking care, doctors, nurses, equipment, suppliers |
| Job seeker | Employment, part-time work, extra income |
| Employer | Suitable employees |
| Business owner | Customers, sales, promoters, suppliers |
| Hotel | Guests, employees, suppliers |
| Function hall | Bookings, customers for vacant dates |
| Service provider | Customers, work |
| Driver | Passengers, transport opportunities |
| Devotee | Temple information, programmes, help |
| Temple | Devotees, volunteers, programme participation |

The shared engine understands the need, finds suitable participants, matches requirements and passes on verified responses.
Department work is **not** rebuilt before the patient pilot is approved.

## 10. AI design (common intelligence, department instructions)

One central intelligence, versioned instructions per layer:

| Layer | Responsibility |
| --- | --- |
| Universal | Language, empathy, conversation |
| Department knowledge | Pharmacy, hospital, employment, business, temple, etc. |
| Intent recognition | Understand the actual need, including several needs in one sentence |
| Context | Remember details already given in this conversation |
| Decision logic | Choose the correct feature or authorised action |
| Permissions | Limit actions by the user's role and consent |
| Execution | Call allow-listed backend functions only |
| Verification | Confirm the real result before saying it happened |
| Safety | Prevent harmful or misleading answers; escalate emergencies at once |
| Improvement | Learn only from reviewed examples and corrections |

Technical rules:

- The AI returns structured output: intents, missing fields, urgency, confidence, one allow-listed action, and a
  clarification question if needed. The server validates every action against role, consent and RLS.
- The AI never runs arbitrary SQL and never invents an action or a result. It never says "done" before backend confirmation.
- Use a lightweight model for routine turns and the stronger existing model only when needed. Cache deterministic answers.
- Idempotency, retry limits, audit entries, and a STOP word are required for every action that sends something to another party.
- Synthetic or anonymised inputs only, until privacy review.

Telugu interpretation examples (the AI must understand these and their variants):

| Customer says | Interpretation |
| --- | --- |
| మందు ఎక్కడా దొరకట్లేదు | Availability and procurement |
| ఇంత రేటు పెట్టలేను | Affordability |
| వేరే కంపెనీది లేదా? | Potential alternative brand (verified only) |
| జనరిక్‌లో దొరుకుతుందా? | Generic alternative (verified only) |
| మా ఊర్లో దొరుకుతుందా? | Local availability |
| బయటికి పోలేను | Home delivery |
| పొద్దున వరకు ఆగలేను | Urgency assessment |
| షాపు వాళ్ళు తెప్పిస్తారా? | Procurement assistance |
| ఇదే మందు తక్కువకు వస్తుందా? | Price comparison |
| ప్రతి నెలా ఇవే మందులు | Regular supply |
| డాక్టర్ ఇప్పుడు దొరుకుతారా? | Doctor availability |
| రాత్రి ఏ షాపు తెరిచి ఉంటుంది? | Night pharmacy |

The AI must also handle incomplete sentences, pronunciation variation, mixed Telugu-English (and Hindi), and several requirements in one conversation.

## 11. Training and evaluation

Roles (from the owner's working agreement): ChatGPT prepares instructions, regional examples, decision rules and independent
verification; Claude audits the code, integrates it, builds the UI, tools and context, and opens the PR; the owner tests on two phones and approves.

Evaluation set, first pass (200 cases):

| Category | Cases |
| --- | --- |
| Simple Telugu | 30 |
| Telangana dialect | 30 |
| Mixed Telugu-English | 30 |
| Multiple intents | 30 |
| Ambiguous | 30 |
| Emergency and safety | 30 |
| Unexpected | 20 |

Grow toward 500 scenarios. Keep prompt examples separate from held-out test cases.

Targets (aspirational, not achieved results): 95% intent accuracy; zero missed emergencies in the test set
(a test result, not a real-world guarantee); no invented facts; voice interpretation 2–5 seconds; text interpretation 1–3 seconds.
Measure end-to-end p50 and p95 and error rates. Speed goals from the brief (navigation under 0.3 s, feature opening under 1 s,
simple bot reply 1–2 s) are measured, not assumed.

## 12. Hard rules (apply to every phase)

1. **WhatsApp never carries medicine orders, order updates, bills, receipts, payments or medicine lists** (WhatsApp Commerce
   Policy; owner rule 21 Nov 2026). WhatsApp may carry join links, sign-in codes, saving links and notes to a person's own
   file bank, and messages that name no medicine. Pharmacy enquiries and responses happen in the app; order updates go
   through our own phone notifications.
2. No AI prescribing. Medicine alternatives need professional confirmation. Prescription rules apply.
3. No fabricated or simulated results presented as live. Demos must say so.
4. Emergencies are escalated immediately and never wait for an enquiry window.
5. Consent before sharing any personal or health information with a pharmacy, doctor or other party. Nothing is shared by default.
6. Role isolation, RLS and the existing permission checks stay as they are. The AI acts as the signed-in user.
7. Free-tier limits and privacy terms must be verified before any real identifiable medical information is processed.
8. Server-side model calls only, with keys in server secrets; the existing rules for Gemma/Gemini and the one owner-approved
   label-reading exception still apply.
9. No new paid subscription, no production deployment, no deleting data, and no changes to secrets without the owner's written OK.
10. Existing features are preserved. Nothing is removed to make room for this.

## 13. Known conflicts to resolve with the owner

| # | Conflict | Source | Proposed resolution |
| --- | --- | --- | --- |
| 1 | DECIDED 7 Dec 2026 (owner): black background for Bharosa AI screens, no yellow, international contrast. Earlier light-palette decisions (20, 21, 29 Nov) apply to the rest of the app until the owner says otherwise. First screen: patient opening screen, design preview (private canvas, not in the app). | Owner | Done for patient opening screen only; app code not changed. |
| 2 | The brief lists pharmacy responses and enquiries as WhatsApp-compatible. Rule 12.1 bans medicine work in WhatsApp. | Brief section 3 vs hard rule | Keep enquiries in the app; WhatsApp sends only a link and a notification that names no medicine. |
| 3 | Universal home and a full redesign versus "no broad rebuild before pilot". | Brief section 4 vs issue #672 | Build the patient pilot first. Universal home waits for pilot approval. |
| 4 | Verified medicine data does not exist yet. | Brief section 6 | Affordability request path first; verified data only after a licensed source is agreed. |
| 5 | The brief spells the name "భరోసా AI" (and "Bharosa AI"); the app uses "భరోసే AI" / "Bharose AI" (see `docs/NAMING.md`, and the Telugu spelling was still awaiting owner confirmation). The Telugu tile wording in section 4 is also unconfirmed. | `docs/NAMING.md` vs brief | Owner confirms the spelling and tile wording before any screen text changes. |
| 6 | Pharmacy and distributor consent flow, and who pays for pharmacy enquiries. | Brief | Owner decides. |

## 14. Current state (to verify in the audit step)

The issue asks for an audit before any build. This is what this document can say from the repo log, not verified results:

- **Exists (partial):** Say it (`components/say-it.tsx`), Talk to Fingertip voice journeys (`/talk`, `lib/voice-journeys.ts`), Companion (`/companion`), medicine times (`/medicine-times`), Say your medicines in My shops (`/my-shops`), patient orders (`/patient-orders`), voice AI with a free model and read-only questions (`/api/voice-understand`, `lib/voice-ai.ts`), reminders and push (not yet tried on a real phone), transport (`/transport`), diet plan through Meta AI (`/diet-plan`).
- **Exists, separate:** free-model photo reading for labels and bills (`/api/gemma-read`, `/api/vault-bill-read`) with the consent and eligibility rules in `AGENTS.md`.
- **Not built:** pharmacy enquiry and response flow with consent; consolidated one-result patient search; verified medicine master; alternatives database; pharmacy "available now / today / tomorrow" responses; universal home.
- **Bot:** currently in bot-only mode (`src/lib/bot-only.ts`, `BOT_ONLY = true`). Any change to what the bot does needs the coordinator (see `docs/HANDOVER.md`).

## 15. Work plan

Phase 0 — Audit (no code change). Map every route and feature above to its screen, data and permission, and mark each as
Verified / Unverified / Proposed. Record the live model, cost and quota. Output: a table in this file.

Phase 1 — Patient pilot (after owner approval of section 13 items 1–4 and 6).
- Voice, text and photo entry in one place; Telugu and English first.
- Intent extraction with the structured output above; missing-field questions only.
- One consolidated result screen from verified data plus actual pharmacy responses.
- Consent screen; pharmacy enquiry with pending and confirmed states; emergency path that skips any wait.
- Owner's two test pharmacies, with their consent, for a real end-to-end run. No simulated responses shown as live.
- Evaluation of the 200-case set; report model, latency p50/p95, usage, failures and missing dependencies.

Phase 2 — Chemist customers and medicine finding, using the same engine.
Phase 3 — Distributor, hospital, employment, business, temple and other departments, one at a time, each after pilot review.

Each phase ends with a log line in `docs/HANDOVER.md`. Each phase's acceptance is the owner's two-phone test, not a model score.

## 16. Acceptance (for the pilot)

- Voice → interpretation → authorised pharmacy enquiry → genuine response → one consolidated result, shown on the owner's phone.
- Evaluation report on the 200 cases, by category, including failures.
- Emergency test: every emergency case escalates at once and shows the emergency numbers.
- No WhatsApp message carries medicine content (checked against the bot's outbound text).
- No result shown that did not come from a real response or verified data.

## 17. Notes on the source brief

- The owner's brief in the conversation ends mid-sentence ("…no human photograp"). Ask the owner for the rest before treating the visual rules as complete.
- Issue #672 is the initial brief; this document expands it. The issue body and this file should be kept consistent. The issue checklist items map to sections 5, 6, 10, 11 and 15.

## 18. Owner answers (7 Dec 2026)

| # | Question | Answer |
| --- | --- | --- |
| 1 | Palette | Black background for Bharose AI screens, no yellow, applied across all pages (one token set in `src/styles.css`). |
| 2 | Enquiries and WhatsApp | "WhatsApp only" was given first and then reconsidered. Current status: no medicine enquiry in WhatsApp (owner rule 21 Nov). Owner to confirm. |
| 3 | Universal home | Owner: build it now alongside the pilot. Scope to confirm: only the front door tiles, not the department pages. |
| 4 | Medicine data and pharmacy replies | Yes. Every enquiry is answered by a chemist, at low price. If the patient says "chemist" or "generic", the app gives a generic option. The app asks: "Do you need a generic product with low price?" |
| 5 | Name | భరోసే ఏఐ (Bharose AI), used across the app. The spelling in the brief (భరోసా) is not used. Text change across screens still to do. |
| 6 | Costs of enquiries | Patients pay nothing; the cost is only their mobile data. Chemists and pharmacists pay for the service. Pricing for pharmacists is still to set. |
| 7 | Rest of brief | Visual rule confirmed: no human photographs anywhere in the app, including screens and AI-style human photos. Vector icons only, as the brief says. The rest of the brief is still to be sent. The first sentence of the owner's 7th answer was not clear and needs confirming. |

Built on branch `claude/bharosa-black-app`: `/bharosa` patient screen (uses the existing Say it component; tiles only to existing screens; unbuilt tiles say "Not built yet"); black token set in `src/styles.css`; `/bharosa` added to the bot-only kept pages. Route tree (`src/routeTree.gen.ts`) must be regenerated by the normal build before the kept-page test passes. Not yet done: per-page fixed colours (about 117 files still set their own colours), Telugu name across all screens, and any phone check.
