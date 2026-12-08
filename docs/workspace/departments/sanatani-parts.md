# 🟤 సనాతని AI: every part in detail

Companion to [sanatani.md](sanatani.md) (the 12-section handover). One card per part of the department.
Each card gives what the part is for, who uses it, what the screen shows, where each button goes, the data
behind it with its permission rule, its status and its picture.

Written 8 Dec 2026 from the code on `main` and the live public data. Pictures are in `../gallery/sanatani/`.
- **Live** pictures show the live public answers (1 temple "Thirumala", empty lists). This container cannot reach the database directly, so those answers were read with SQL and fed into the page.
- **Stand-in** pictures show the signed-in Pujari screens with made-up data. There are 0 approved Pujaris live, so no real Pujari screen exists yet.

**Status words:**
- **Live:** published and working.
- **Live, empty:** works, but has no content yet.
- **Live, waiting:** works, but needs an owner/Pujari action first.
- **Demo:** fixed text only.
- **Not live:** code exists but is not published or switched on.

**Common rules for every part:**
- Main address: `/temple/space?v=<view>`. Telugu comes first.
- Every part has **వెనుకకు** (Back), **హోమ్** (Home) and **సహాయం** (Help).
- If a part fails to open, it says "ఈ భాగం తెరుచుకోలేదు" (this part did not open) and offers **మళ్ళీ** (Try again) and **సహాయానికి పంపండి** (Send to help). That message sends only the page, the view and the error kind; never a name or phone (`errorNote`).
- Sign-in comes only from WhatsApp, as a one-time link (`?c=`, 15 minutes, single use). The page keeps a device key `rxf-temple-key` in this phone's storage. There is no email and no password.
- Everything a visitor sees comes from public read functions. Every change goes through a `*_do` function, and the database checks the device key on every call.
- No medicine words appear anywhere. Payment is off (`PAYMENT_ACTIVE = false`).

---

## 0. Ways in

### 0.1 WhatsApp (Bharose AI bot, live v102)
- **Who:** devotees and Pujaris.
- **Screens:**
  - "Hi" → role list with **🛕 సనాతన AI** and **🪔 పూజారి**.
  - Typing the word **SANATANA** (or సనాతన, temple words) → a signed-in link to `/temple/space`.
  - The Pujari row (word **TEMPLE SCREEN**) sends the same signed-in `/temple/space` link. The old `/temple?p=1` is only the fallback.
- **Pictures:** `wa-01-hi-role-list.png`, `wa-02-sanatana-keyword.png`, `wa-03-pujari-row.png`. These are mock-ups drawn from the bot's text, not phone captures.
- **Open issue W1:** the bot still says "సనాతన AI"; the approved name is "సనాతని AI". The change belongs in the coordinator's next bot deploy.

### 0.2 Sign-in box (SignInBox)
- **Shows when:** the person is not signed in and opens anything private.
- **Screen:** "WhatsApp లో సైన్ ఇన్ లింక్ పొందండి" (get a sign-in link on WhatsApp), a box to paste the link, and **సైన్ ఇన్**.
- **Expired link:** "లింక్ గడువు ముగిసింది — WhatsApp లో మళ్ళీ "సనాతన" అని పంపండి" (link expired, send "సనాతన" again on WhatsApp).
- **Data:** `temple_web_claim` (one-time code → device key).
- **Status:** Live.

### 0.3 Installable apps
- Android: Capacitor wrapper (Sanatani APK shell from task #2). It opens the live site.
- iPhone: config only. Universal links need the paid Apple membership, which is not set up.
- **Status:** built by CI as a debug APK; not in any store.

---

## 1. Home (`/temple/space`)
- **For:** everyone. This is the first screen after the WhatsApp link.
- **Picture:** `01-live-home.png`
- **Screen, top to bottom:**
  1. "సనాతన" heading. Signed-in people see **నమస్కారం <name> 🙏**.
  2. **సంప్రదింపులు** tile (వాస్తు · జ్యోతిష్యం · ముహూర్తాలు …) → `/temple/consult` (part 10).
  3. **Temple shape:** the letters A and I made of real buttons (`A_BLOCKS` / `I_BLOCKS`), one colour set per screen (no yellow).
     - Top: **పుణ్యక్షేత్రాలు** (Temples) → part 2, **తీర్థయాత్రలు సహాయం** (Pilgrimage help) → part 7, **మన గుడి** (Our temple: yoga · meditation · bhajan) → part 6.
     - Left pillar: **జీవనం** (Living) → part 12. Right pillar: **జ్ఞానం** (Knowledge) → part 11.
     - Row: **కార్యక్రమాలు** (Programmes, live information) → part 4, **ప్రార్థన** (Prayer, live darshan) → part 3, **సేవలు / వాలంటీర్లు** (Services / volunteers) → part 5, **ప్రత్యేక, పవిత్ర ఘట్టాలు** (Special, sacred occasions) → part 4b.
     - **ఇతర సేవలు** (Other services) → part 13. **🛡 అడ్మిన్** (Admin) → Pujari Control (part 16).
  4. A live strip "ఇప్పుడు ప్రత్యక్ష దర్శనం" (live darshan now), shown when a stream is running. Otherwise a hint: "ఈ రోజు సేవలు చూడటానికి "నిత్య కార్యక్రమాలు" నొక్కండి" (tap Daily programmes to see today's services).
  5. Voice bar (part 1.1), **మహాదేవ్ · పూజారి** (part 15), **రిఫ్రెష్** (Refresh), **సహాయం** (Help), **సైన్ అవుట్** (Sign out).
  6. FOOTER_COPY: the owner's exact footer text (a test checks it). It includes the 100-day count from `temple_space_since`.
- **Temple selector:** shown only when more than one temple exists. Today there is 1.
- **Data:** `temple_space_public`, `temple_space_home_public`, `temple_space_since`.
- **Status:** Live.

### 1.1 Voice bar (VoiceBar)
- **Screen:** "మాట్లాడండి — "లైవ్ దర్శనం", "సేవలు", "యాత్ర"" (speak: live darshan, services, pilgrimage). While listening it shows "వింటున్నాను… (ఆపడానికి నొక్కండి)" (listening, tap to stop) and repeats back "మీరు అన్నది: …" (you said …).
- **Does:** opens the matching part. Distress words show a **108** call button (the distress guard from batch 2). Words it cannot match get "అర్థం కాలేదు — మళ్ళీ చెప్పండి" (didn't understand, say again).
- **Data:** none. Speech is handled by the phone's browser; nothing is stored.
- **Status:** Live.

### 1.2 Send my location (LocationShare)
- **Screen:** "మీ స్థానం కుటుంబానికి / స్నేహితులకు పంపాలా?" (send your location to family/friends?) with **పంపండి** (Send) / **వద్దు** (No).
- **Does:** shares a map link through the phone's Share list. Nothing is saved.
- **Status:** Live.

---

## 2. Temples (పుణ్యక్షేత్రాలు, `?v=temples`)
- **For:** devotees looking for a temple.
- **Picture:** `02-live-temples.png`, showing the live temple "Thirumala".
- **Tabs:** **నా ఊరి గుడులు** (temples in my town) | **ప్రసిద్ధ క్షేత్రాలు** (famous kshetras, part 2.3).
- **Temple card:** **దర్శనం చూడండి** (watch darshan), **ఆలయ పేజీ, దారి** (temple page, directions), **షేర్** (Share).
- **Note on screen:** "ఆలయ అధికారిక కార్యాలయం నుండే తెలుసుకోండి" (confirm with the temple's official office), plus a link "యాత్ర సహాయం కావాలి" (need pilgrimage help) → part 7.
- **Data:** `temple_web_browse`, `temple_space_public`.
- **Status:** Live (1 temple).
- **Correction:** the handover's issue S3 ("ఆలయం ఎంచుకోండి" shown to a visitor) was caused by this container's blocked network, not by the site. It is closed.

### 2.1 Temple page
- **Sections:**
  - **ఆలయ పరిచయం** (introduction, the temple's own words).
  - **చరిత్ర · ఆధారాలతో సరిచూసినవి** (history checked against sources). A source is required, and it is shown as "ఆధారం: …".
  - **స్థల పురాణం · సంప్రదాయ కథనాలు** (local legend, kept apart from history).
  - Deity, timings, festivals.
  - Map and directions.
  - The temple home boxes (2.2).
  - Updates (2.4) and repeating programmes (2.5).
  - Nearby temples (2.6) and the yatra plan (2.7).
- **Empty states:** "ఇంకా ఆధారాలతో సరిచూసిన చరిత్ర చేర్చలేదు" (no checked history yet) and "ఇంకా స్థల పురాణం చేర్చలేదు" (no legend yet).
- **Data:** `temple_space_public`. History and legend are written by the Pujari (T6).
- **Status:** Live, empty.

### 2.2 Temple home boxes + sponsor box (TempleHomeTop, AskForm), batch 4
- **For:** the devotees who see the boxes; donors, businesses and organisers who ask.
- **Screen:**
  - A welcome line, then boxes in the Pujari's chosen order (T10).
  - Sponsor cards that the Pujari approved, each only within its dates.
  - The link "ప్రకటన / స్పాన్సర్‌షిప్ / కార్యక్రమం కోసం ఆలయాన్ని సంప్రదించండి" (contact the temple for an ad / sponsorship / programme).
- **AskForm:** **మీరు ఎవరు?** (who are you), **ఏమి కోరుతున్నారు?** (what do you want), the name shown on the card, a title, details, and **ఆలయానికి పంపండి** (Send to temple).
- **Rules:** business ads also need temple management's permission. The bhakta wall can never be hidden.
- **Data:** `temple_space_home_public`, `temple_space_home_do`.
- **Status:** Live, empty (0 sponsor cards).
- **Picture:** `20-standin-temple-page-pujari-home.png`

### 2.3 Famous kshetras list (KshetraList)
- **Screen:** search by temple, town, state or deity.
- **Empty state:** "పుణ్యక్షేత్రాల జాబితా త్వరలో — అప్‌లోడ్‌ల ద్వారా చేరుతుంది" (list coming, will arrive through uploads).
- **Editing:** central editors add (**కొత్త క్షేత్రం**: short English id, name, town, state, main deity, one-line speciality), edit (**మార్చు**), hide (**దాచు**) and show (**చూపించు**).
- **Data:** `temple_space_kshetras`, `temple_space_kshetra_do`. Changes are allowed only to central editors.
- **Status:** Live, empty.

### 2.4 Temple updates (TempleUpdates), batch 3
- **Screen:** **ఇప్పటి సమాచారం** (current news). Each line is marked **ఆలయం నుండి** (from the temple) or **భక్తుల నుండి** (from devotees).
- **సమాచారం చెప్పండి** (tell news): waiting time + a note, e.g. a queue up to the main gate.
- **తప్పు సరిచేయండి** (correct a mistake): goes to the Pujari.
- **Rules:** devotee news shows only after the temple approves it, and only for 6 hours.
- **Data:** `temple_space_reports`, `temple_space_report_add`; the queue is in T14.
- **Status:** Live, empty.

### 2.5 Repeating programmes, batch 3
- **Screen:** **క్రమం తప్పని కార్యక్రమాలు** (regular programmes) with the next date ("తదుపరి: …").
- **Data:** `temple_space_repeats`; set in T13.
- **Status:** Live, empty.

### 2.6 Nearby temples (NearbyTemples), batch 2
- **Screen:** **నా దగ్గర గుడులు చూపండి** (show temples near me), with a distance choice.
- **Note on screen:** "దూరం సరళ రేఖలో; రోడ్డు దూరం ఎక్కువ ఉండవచ్చు. మీ లొకేషన్ ఎక్కడా దాచము" (straight-line distance, the road may be longer; your location is not stored).
- **Data:** the temple list plus the phone's location, worked out on the phone.
- **Status:** Live.

### 2.7 Yatra plan (YatraPlan), batch 2
- **Screen:** **నా యాత్ర ప్రణాళిక · ఈ ఫోన్‌లోనే ఉంటుంది** (my pilgrimage plan, kept on this phone).
- **Buttons:** add temples in order (typed, or from the list), **పైకి / కిందికి** (up/down), **తీసివేయండి** (remove), send on WhatsApp, directions in Maps, **ప్రణాళిక తుడిచివేయండి** (clear the plan).
- **Data:** this phone's storage only.
- **Status:** Live.

---

## 3. Prayer / live darshan (ప్రార్థన, `?v=live`)
- **Picture:** `03-live-live.png`
- **Screen:**
  - **గర్భగుడి దర్శనం** (sanctum darshan): **ప్రత్యక్ష దర్శనం** (live) / **రికార్డ్** (recorded) / **ఆలయ వీడియో** (temple video) / **ఫోటో** (photo).
  - Each card has **దర్శనం తెరవండి** (open darshan) and **షేర్** (share).
  - Note: "కుటుంబ పూజలు, స్నేహితుల దర్శనాలు ఇక్కడ కనిపించవు" (family poojas and friends' darshans are not shown here).
- **Data:** `temple_space_public`; the stream is set by the Pujari (T3). Only permitted YouTube links are accepted.
- **Status:** Live, empty.

## 4. Programmes (కార్యక్రమాలు, `?v=daily`)
- **Picture:** `04-live-daily.png`
- **Screen:** **ఈ రోజు దర్శనం** (today's darshan) and daily service times.
- **Empty state:** "నిత్య సేవల సమయాలు ఇంకా ఇవ్వలేదు" (daily times not given yet).
- **Post cards:** **వస్తున్నాను / పాల్గొంటాను** (I'm coming / I'll take part) with a count ("… మంది"), and **షేర్**.
- **Data:** `temple_space_public`; set in T2.
- **Status:** Live, empty.

### 4b. Special, sacred occasions (ప్రత్యేక, పవిత్ర ఘట్టాలు, `?v=special`)
- **Picture:** `05-live-special.png`
- **Screen:** **రాబోయే ప్రకటనలు** (coming announcements), **ప్రకటనలు** (announcements), **కార్యక్రమాలు** (programmes), donation details, and a link to pilgrimage help.
- **Data:** written by the Pujari (T7, T8).
- **Status:** Live, empty.

## 5. Services / volunteers (సేవలు / వాలంటీర్లు, `?v=seva`)
- **Picture:** `06-live-seva.png`
- **Screen:** **సేవకులు** (volunteers), **దానం** (donation), **సహాయం** (help).
- **Note on screen:** "దానం వివరాలు ఇప్పుడు ఆ పేజీలో ఉన్నాయి" (donation details now sit on the Special page).
- **Payment:** none; donation is information only.
- **Status:** Live, empty.

## 6. Our temple / spiritual programmes (మన గుడి, `?v=sadhana`)
- **Picture:** `07-live-sadhana.png`
- **Screen:** **యోగా · ధ్యానం · భజన** (yoga, meditation, bhajan). Each item is **ప్రత్యక్షం** (live), **రికార్డ్** (recorded) or a 30-second audio clip, with a place and a map. Button: **కార్యక్రమం తెరవండి** (open programme).
- **Data:** `temple_space_programmes`, `temple_space_programme_audio`; set in T4.
- **Status:** Live, empty.

## 7. Pilgrimage help (తీర్థయాత్రలు సహాయం, `?v=pilgrimage`)
- **Picture:** `08-live-pilgrimage.png`
- **Screen:** one box, e.g. "శ్రీశైలం, 4 మంది, వచ్చే ఆదివారం" (Srisailam, 4 people, next Sunday), and **పంపండి** (Send).
- **After sending:** "పంపబడింది 🙏 · సంఖ్య …" (sent, with a request number).
- **Also on this part:** nearby temples (2.6) and the yatra plan (2.7).
- **Data:** a help request through `temple_space_do`. It goes to the temple, or to the central queue (14.1) when the person has no temple. Sign-in is needed.
- **Status:** Live.

## 8. Family (ధర్మం · కుటుంబం · సంస్కృతి, `?v=family`)
- **Picture:** `09-live-family.png`
- **Screen:** dharma, family and culture tiles, plus **ఇతర సేవలు / మరిన్ని** (other services / more). The content is fixed text (`sanatana-content.ts`).
- **Status:** Live (fixed content).

## 9. Bhaktula Vedika: devotees' wall (`?v=devotees`)
- **Picture:** `10-live-devotees.png`
- **Screen:** devotees' photos and videos, and **స్నేహితులకు పంపండి** (send to friends).
- **Posting:** **మీ చిత్రం / వీడియో పంపండి** (send your picture/video) with an optional short caption. Choices: **ఫోటో ఎంచుకోండి** (choose photo), **సెల్ఫీ / కెమెరా** (selfie/camera), or a YouTube link.
- **Rule:** a post shows only after the Pujari approves it ("పూజారి ఆమోదం తర్వాత కనిపిస్తుంది").
- **Data:** `temple_space_do` (add), `temple_space_image`; approval in T5.
- **Status:** Live, empty.

## 10. Consultations (సంప్రదింపులు, `/temple/consult`)
- **For:** devotees seeking a vastu, astrology or muhurta consultant, and the consultants themselves.
- **Picture:** `18-live-consult.png`
- **Tabs:**
  - **వెతకండి** (Find): search by name, town or service, plus 13 approved categories: వాస్తు, జ్యోతిష్యం, ఖగోళ శాస్త్రం, ముహూర్తాలు, పంచాంగం, క్రతువులు, పూజా విధానాలు, యోగం·ధ్యానం, తీర్థయాత్రలు, ధర్మ సందేహాలు, జీవన విధానం, భక్తి సంగీతం, ఇతర సంప్రదింపులు.
  - **నా బుకింగ్‌లు** (My bookings).
  - **నా వలయం** (My circle): circle-only posts from consultants the person follows.
  - **నేను సలహాదారుని** (I am a consultant): the self-service desk with profile, services and charges, appointments, videos and YouTube Live, circle posts, promote/share, an AI assistant, and publish/pause.
- **Public page:** `/temple/c/<word>`, shareable. It never shows a phone number.
- **Rules:**
  - Charges are shown only; they are paid directly to the consultant.
  - Phones are swapped only after the consultant confirms a booking.
  - Vedas, Sanskrit and Agama Shastra are refused as topics.
  - 3 reports pause a page until a central editor reviews it.
  - The AI assistant answers only from the consultant's own public words, 20 times a day per person, and every answer passes `assistSafe`.
- **Data:** `sc_browse`, `sc_public`, `sc_do`, `sc_editor`, `/api/sanatani-assist`.
- **Status:** Live, empty (0 consultants).

## 11. Knowledge (జ్ఞానం, `?v=knowledge`)
- **Picture:** `11-live-knowledge.png`
- **Screen:**
  - **చదవడానికి — ఉచిత గ్రంథాలు** (free texts to read).
  - **నేర్చుకోండి · నేర్పండి** (learn and teach) → `/learn-teach`, Learn & Teach, which belongs to another department.
  - **శ్లోకాలు, సంగీతం, తరగతులు** (verses, music, classes).
  - Library search (11.1).
- **Status:** Live.

### 11.1 Library search (LibrarySearch)
- **Screen:** "జ్ఞాన గ్రంథాలయం — పండితులు తనిఖీ చేసిన శ్లోకాలు, మూలాలతో" (library of scholar-checked verses, with sources). Search by typing (e.g. కర్మ, 2.47, duty) or by **మాట్లాడి వెతకండి** (search by voice).
- **Results:** each shows **మూలం** (source) and **తనిఖీ** (checked by).
- **Rule:** unchecked text is never shown ("తనిఖీ కాని పాఠం చూపించము").
- **Data:** `sanatana_lib_search`, which returns released passages only.
- **Status:** Live, waiting. 706 passages are collected and 0 are released; a knowledge verifier is needed (decision pending).

## 12. Living (జీవనం, `?v=jeevana`)
- **Picture:** `12-live-jeevana.png`. It is a long page.
- **Parts:**
  - **నిత్య చింతన** (daily reflection): a 15-day course with one short reflection a day.
    - Buttons: **ఈ రోజు నుండి మొదలుపెట్టండి** (start today), **ఈ రోజు చేశాను** (done today), previous/next day, and **మళ్ళీ మొదలుపెట్టండి** (start again) after finishing.
    - Saved only on this phone.
  - **ఆధ్యాత్మిక సాధన** (practice):
    - Japa counter: an optional name to chant, tap to count, malas today.
    - Silence/meditation sitting timer: choose minutes. Screen text: "మాటలు, ఫోన్ పక్కన పెట్టండి. కళ్ళు మూసి శ్వాసను గమనించండి." (put words and phone aside, close your eyes, watch the breath)
    - A streak in days.
    - Saved on the phone.
  - **ఆనంద వేదిక** (joy stage): games, arts and entertainment such as drawing, family games and friendly contests. It is a link, with "ఎవరికి" (for whom).
  - **ఆలయాల అధికారిక సమాచారం** (temples' official information): official links.
- **Data:** none on the server. Content is in `sanatana-content.ts`.
- **Status:** Live.

## 13. Other services (ఇతర సేవలు, `?v=others`)
- **Picture:** `13-live-others.png`
- **Screen:** "అదే WhatsApp నంబర్‌తో అన్ని సేవలు — మళ్ళీ నమోదు అవసరం లేదు" (all services on the same WhatsApp number, no new registration), and **పాత్ర మార్చండి** (change role), which goes back to the bot's role list.
- **Status:** Live.

### 13.1 Membership (`?v=membership`): demo only
- **Picture:** `14-live-membership.png`
- **Screen:** fixed DEMO_COPY text:
  - Title "డెమో పేజీ" (demo page).
  - Points: live darshan, temple information, programme information, basic services.
  - Note: "ఇది డెమో పేజీ. సేవలు, వివరాలు మారవచ్చు" (this is a demo page; services and details may change).
- **Rule:** no fee, free period or payment is shown.
- **Status:** Demo.

## 14. Help (సహాయం, `?v=support`)
- **Picture:** `15-live-support.png`
- **Screen:** a box (e.g. "వీడియో రావడం లేదు", the video isn't playing) and **పంపండి** (Send).
- **After sending:** "ఫిర్యాదు సంఖ్య: SA-XXXXXXXX — ఈ సంఖ్య దాచుకోండి" (complaint number, keep it). Sign-in is needed first.
- **Data:** `temple_space_do` (help) → the temple's Pujari (T9), or the central queue when the person has no temple.
- **Status:** Live.

### 14.1 Central complaints (CentralHelpPanel)
- **For:** central editors only.
- **Screen:** **కేంద్ర ఫిర్యాదులు · N తెరిచి ఉన్నాయి** (central complaints, N open). A filter switches between **ఆలయం లేనివి మాత్రమే** (no-temple only) and **అన్ని ఆలయాలవి కూడా** (all temples too). Each complaint has **పూర్తయింది** (done) and **మళ్ళీ తెరువు** (reopen).
- **Data:** `temple_central_help`.
- **Status:** Live (1 central editor).

## 15. Mahadev (`?v=mahadev`)
- **Picture:** `16-live-mahadev.png`
- **Screen:** "శ్రీ పరమేశ్వరుని సేవల సమాహారం" (collection of Lord Shiva's services), with four links:
  - **ఆలయ హోమ్** (temple home)
  - **ప్రత్యక్ష దర్శనం** (live darshan)
  - **నిత్య కార్యక్రమాలు** (daily programmes)
  - **పూజారి నియంత్రణ** (Pujari control). Note: "ఈ ఆలయ పూజారికి మాత్రమే · పూజారి WhatsApp సైన్ ఇన్ తర్వాత" (only for this temple's Pujari, after WhatsApp sign-in).
- **Rule:** no control is placed under the priest image.
- **Status:** Live.

---

## 16. Pujari Control (అడ్మిన్ / పూజారి నియంత్రణ, `?v=pujari`)
- **For:** the approved Pujari of a temple and the people they appoint.
- **Opens:** only after WhatsApp sign-in. Not signed in shows "పూజారులు WhatsApp నుండి సైన్ ఇన్ అయిన తర్వాతే ఈ పేజీ తెరుచుకుంటుంది" (opens only after WhatsApp sign-in).
- **Signed in but not a Pujari:** "… పూజారిగా నమోదు కాలేదు" (not registered as Pujari) and **నా గుడిని చేర్చండి / పూజారిగా చేరండి** (add my temple / join as Pujari).
- **Live pictures:** `17-live-pujari.png` (visitor). **Stand-in:** `21-standin-pujari-control-menu.png` (the full menu).
- **Data:** `temple_space_admin`, `temple_space_do`. The database re-checks every action against the person's role.
- **Status:** Live, waiting. 0 approved Pujaris; the first approval is the owner's decision.

**The 15 tools, in menu order:**

| # | Tool (Telugu: meaning) | What the Pujari does | Shows on | Data |
|---|---|---|---|---|
| T1 | గుడి వివరాలు: temple details | deity, darshan times, main festivals, introduction → "ఆలయ పేజీలో ఇప్పుడే కనిపిస్తుంది" (shows on the temple page now) | 2.1 | `temple_space_do` |
| T2 | నిత్య కార్యక్రమాలు: daily services | add a service with a time (e.g. Suprabhata seva), or remove one | 4 | `temple_space_do` |
| T3 | ప్రత్యక్ష దర్శనం లింక్: live darshan link | start with a name and a permitted YouTube link; **ముగించు** (end) | 1, 3 | `temple_space_do` |
| T4 | గుడి / దైవ కార్య వేదిక: programmes | yoga, meditation, bhajan: group, name, live/recorded link, ≤30 s audio, place + "నా లొకేషన్ వాడండి" (use my location) | 6 | `temple_space_programme_do` |
| T5 | ఆలయ ఫోటోలు, వీడియోలు: photos and videos | add a photo/video with a **required rights tick** ("నేనే తీశాను / ఆలయానికి చెందినది" (I took it / it belongs to the temple) or "యజమాని అనుమతితో" (with the owner's permission)); approve or remove devotee posts; hide | 2.1, 9 | `temple_space_do`, `temple_space_image` |
| T6 | చరిత్ర · స్థల పురాణం: history, legend | history needs a source (e.g. an archaeology report); legend is kept apart | 2.1 | `temple_space_do` |
| T7 | ప్రకటనలు: announcements | **చెప్పండి** (speak it): voice → title + details (`draftFromSpeech`), check, then **ప్రచురించు** (publish) | 4b | `temple_space_do` |
| T8 | ప్రత్యేక కార్యక్రమాలు: special programmes | alms, seva, mala deeksha, poojas, with place and date/time | 4b | `temple_space_do` |
| T9 | భక్తుల అభ్యర్థనలు: devotees' requests | help and pilgrimage requests: **పూర్తయింది** (done) / **మళ్ళీ తెరువు** (reopen) | 7, 14 | `temple_space_do` |
| T10 | ఆలయ ముఖపేజీ అలంకరణ: home decor | welcome line, colour, which boxes and in what order (bhakta wall cannot be hidden) | 2.2 | `temple_space_home_do` |
| T11 | దాతలు · ప్రకటనలు: sponsors and ads | see requests; give management permission; show between dates (≤90 days); **ఇప్పుడే ఆపండి** (stop now) / **వద్దు** (refuse) | 2.2 | `temple_space_home_do` |
| T12 | పనులు అప్పగించండి: delegate | give one job (decor, or sponsors/ads) to a registered WhatsApp number until a date (≤180 days); **తీసివేయండి** (remove) | 16.1 | `temple_space_home_do` |
| T13 | ప్రతి వారం / నెల కార్యక్రమాలు: repeats | weekly (pick a day) or monthly (date 1–28), time, optional place and end date; the next date shows itself | 2.5 | `temple_space_repeat_do` |
| T14 | భక్తుల సమాచారం: updates queue | approve (**చూపించు**, show) or hide (**దాచు**) devotee news and corrections | 2.4 | `temple_space_report_queue`, `temple_space_report_mod` |
| T15 | ఆలయ నిర్వాహకులు: roles (RolesPanel) | main archaka confirmed; appoint archaka/committee; give or take appointing rights; remove | — | `temple_web_roles_do` |

**Pictures for the tools:**
- `22-standin-pujari-decor.png`
- `23-standin-pujari-sponsors.png`
- `24-standin-pujari-delegates.png`
- `25-standin-pujari-repeats.png`
- `26-standin-pujari-updates-queue.png`

### 16.1 Delegate desk (DelegateDesk)
- **For:** a person the Pujari appointed.
- **Screen:** **నాకు అప్పగించిన పనులు** (jobs given to me), containing only the given job (home decor, or sponsors and ads) until its end date.
- **Data:** `temple_space_home_do`. The database checks the delegation and its date.
- **Status:** Live, empty.

---

## 17. Temple Doorway (the older screen, `/temple`)
- **Picture:** `19-live-temple-doorway.png`
- **Screen:**
  - Tabs: Darshan, Temples, Share (live darshan / family pooja / temple video / friend's visit → a TD code), My Store (blessings, events, temples I added, my details).
  - Event page: YouTube, "I'm praying now", blessings, map, report.
  - The nitya tab holds NityaBhakti.
- **Relation to సనాతని AI:** the same temple data and the same device key. The new `/temple/space` is the main screen; `/temple` stays for TD codes and the old Pujari fallback (`/temple?p=1`).
- **Status:** Live. Whether to keep both screens is open (overlaps item 17).

---

## 18. Where each part's data lives (summary)

| Part | Read (visitors) | Change (signed-in, key checked) | Phone only |
|---|---|---|---|
| Home, temples, live, programmes, special | `temple_space_public`, `temple_web_browse` | Pujari tools via `temple_space_do` | — |
| Temple home boxes, sponsors, delegates | `temple_space_home_public` | `temple_space_home_do` | — |
| Spiritual programmes | `temple_space_programmes` | `temple_space_programme_do` | — |
| Updates, repeats | `temple_space_reports`, `temple_space_repeats` | `temple_space_report_add/mod`, `temple_space_repeat_do` | — |
| Kshetras | `temple_space_kshetras` | `temple_space_kshetra_do` (central editors) | — |
| Library | `sanatana_lib_search` (released only) | — | — |
| Help, pilgrimage | — | `temple_space_do`, `temple_central_help` | — |
| Consultations | `sc_browse`, `sc_public` | `sc_do`, `sc_editor` | — |
| Jeevanam, yatra plan, location | — | — | yes |
