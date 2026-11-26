# Fingertip plan for all roles — draft, 26 Nov 2026

Owner: "every decision is mine, and the other Claudes too". Decisions below are made by the assistant under that standing instruction and are recorded so they can be reversed. Each one lists its reason.

## 1. Principles (apply to every role and every build)
1. **Easy first.** Every task in one or two taps, or one spoken sentence. Extras go under "More".
2. **App first, WhatsApp only for what WhatsApp may carry.** Medicine, sales, bill, order, price, payment and prescription details stay in the app (Rule 00). WhatsApp gets one short line with a link to the app, or a join/sign-in code.
3. **Read, don't type.** Photos of bills, labels and lists are read by OCR and a free AI reader; the person only checks and taps once.
4. **Nothing is saved unless a person confirms it.** Readers suggest; staff confirm.
5. **Only what can be delivered.** Features needing paid services, store approvals or unproven hardware wait in the list in §5.
6. **One owner per file.** Two sessions never edit the same file; the split is in `docs/handover/decisions.md`.
7. **Keep it free by default.** Choose free tiers first; name every paid tool.

## 2. What each role gets (decided)
| Role | Core use (one or two taps / one sentence) | Voice | Photos / OCR | Shared with |
|---|---|---|---|---|
| Chemist | Sales total for 30 days; purchase bills; stock; orders | "30 days sales total" | Handwritten sales and purchase bills from gallery | Distributor (orders), patient (pre-orders) |
| Distributor | Orders, bills, dues, returns | "Dues this week" | Purchase invoices | Chemists |
| Patient | Medicines, reminders, appointments, records, order a medicine | "Remind me 9 pm" | Prescription photo into own records | Doctor, hospital, family helper |
| Hospital | OP/IP desk, prescriptions, discharge | "Admit ward 2" | Lab report photos | Patients, doctors |
| Practising doctor | Patients, prescriptions, follow-ups | "Next patient" | Lab report photos | Patients |
| Auto driver | Rides, quick messages, duty | "On duty" | — | Passengers |
| Customer / generic business | Orders, quotes, vault of papers | "Show my orders" | Papers into vault | Businesses |

## 3. Decisions made in this draft
- **D1 Bill reader covers sales and purchase bills, handwritten or printed.** Reason: the owner's chemist goal needs both. The reader returns `kind` (sale / purchase / not_a_bill). Product labels, shelves, prescriptions and anything else are `not_a_bill` and never counted.
- **D2 Bill totals keep sales and purchases apart.** Reason: they are different money directions.
- **D3 Bill photos reach Google Gemini only from bill pages.** Reason: owner decision 26 Nov 2026 (decisions.md). Shop staff must be told.
- **D4 Medicine and bill details never go to WhatsApp.** Shares point to the app (done, PRs #358–#360).
- **D5 One bill upload panel.** Owned by the phone session on `/sales-bill` and `/purchase-invoice`. PR #361 closed.
- **D6 Free tools first.** See §4.
- **D7 The driver app and the passenger PIN card wait for one merge decision.** Reason: the merge rebuilds the APK and every phone needs reinstalling.

## 4. Free tools in use or chosen
- Supabase free tier — database, storage, edge functions, auth.
- Lovable hosting for the web app (current setup).
- GitHub free — code, pull requests, Actions to build the Android app.
- Google Gemini free API key — bill and voice reading (quota limits apply).
- Browser speech recognition and speech output — voice on phones.
- Capacitor (open source) — Android shell.
- Tesseract (open source, on-phone) — label reading fallback.
- Web Push (free standard) — medicine reminders.
- Google Maps links — directions.
- WhatsApp click-to-chat links (wa.me) — no cost.

## 5. Paid items that are necessary (not yet bought — owner decides)
| Item | Why needed | Typical cost (check current price) |
|---|---|---|
| Google Play Console developer account | To publish the Android app | one-time fee about USD 25 |
| Supabase Pro (when data or usage grows past free limits) | Daily backups, more storage and function calls | monthly fee, check current price |
| Gemini paid tier (only if the free quota is exceeded) | More bill reads per day | pay per use |
| Custom domain (for the app address) | A name people remember and can trust | yearly, about ₹800–1,000 |
| WhatsApp Business messaging (Meta) | Automatic WhatsApp messages at scale | pay per conversation, check Meta rates |
| SMS gateway (if SMS reminders are chosen) | Reminders to patients without WhatsApp | per message, check provider |

Free for now: everything in §4. The app runs without any paid item except the Play Console fee when the Android app is published.

## 6. Next steps (in order)
1. Close the old test panel PR #361 (done in this session).
2. Session A (this one): finish `read-bill` for sales + purchase kinds, product rejection, and the dummy-bill test set; deploy only the function change, with the change noted in decisions.md.
3. Session B (other Claude): `claude/bill-phone` — gallery, voice, upload panel on bill pages only, per the brief.
4. Owner: test on a phone; tell staff bill photos go to Gemini; decide when to publish the Android app.

## Seva: scope and privacy limits (recorded 26 Nov 2026)
- Seva is a free, public community help board: anyone can offer or ask for a local service. It has no sign-in; each person has a code and a random phone key.
- Access today needs a smartphone or internet: the web page, or WhatsApp (SEVA / JOIN). A basic feature phone or a fixed landline can't use it.
- Feature-phone access (voice or SMS) is a separate project. It costs money per call or message and needs a provider. Not started.
- No Seva listing or request is sent to any authority. Admins can see listings in the database only, as the owner does.
- Passing any person's details to an authority needs a clear legal basis, each person's explicit consent, and a data-protection review first. Not allowed without that.
- Medicines can't be listed (database rule). Categories come from a fixed, non-medical list.
