# సనాతని AI (Sanatani AI) — full page architecture

This is a description of the Sanatani AI page as it is built today. It is written so that it can be pasted into Meta AI (or any
other assistant) to rebuild or extend the same design. It contains no passwords, keys, personal phone numbers or real devotee data.

---

## 0. Instruction to give Meta AI (copy this first)

> You are helping me design "సనాతని AI (Sanatani AI)", a Telugu-first devotional web page for temples and devotees in
> Telangana and Andhra Pradesh. Below is the full architecture of the version that already exists. Keep the same screens,
> rules and safety limits. Answer in simple Telugu and English. Do not add payments, phone numbers in public, medicine
> topics, or anything that pretends to be an official temple body. Ask me before changing any rule marked RULE.

---

## 1. What the page is

- **Name:** సనాతని AI / Sanatani AI. The home heading is "సనాతని AI". The letters A and I under it are made of real buttons.
- **Address:** `/temple/space` on the main site (rx-fingertip.lovable.app). There is also an installable home-screen version
  ("AI for Sanatani", own icon, opens `/temple/space?source=app`) and an Android app shell.
- **Who it is for:**
  - devotees, including elders who prefer voice
  - temple priests (Pujari / Archaka) and committees
  - volunteers
  - consultants (Vastu, Jyotisha and similar)
  - a small central team of editors
- **Language:** Telugu first, with English sub-labels.
- **Status:** demo / trial (ప్రయోగ దశ). The demo page says "services and details may change". **No fee, free period or payment is
  shown anywhere** (RULE: payment stays off until the owner approves).

---

## 2. How a person enters (sign-in)

1. **Visitors** see everything public without signing in: temples, live darshan, programmes, knowledge and the way of life.
2. **To sign in (devotee, Pujari, consultant):** send the word **SANATANA** (or సనాతన) on WhatsApp to the Bharose AI number
   **+91 78424 49808**. The bot replies with a one-time link `/temple/space?c=<code>`.
   - The link works **once**, within **15 minutes**.
   - The page swaps the code for a **device key**, which is kept on the phone for 90 days. Up to 10 phones can be signed in per number.
   - Inside the app, the person can also paste the WhatsApp message into the "sign in" box instead.
3. There is **no email or password** on this page. The person's WhatsApp number is their identity (RULE).
4. Every signed-in action sends the device key. The database checks the key itself; the screen is never trusted.

---

## 3. Home screen layout (top to bottom)

```
┌──────────────────────────────────────────────┐
│  Header: "Sanatani AI" brand · Help · Others │
│  Voice bar 🎤 (speak in Telugu/English)       │
│                                              │
│            సనాతని AI   (heading)              │
│                                              │
│  ┌── TEMPLE SHAPE ──┐   ┌─────┐  ┌─────┐      │
│  │ ⭐ పుణ్యక్షేత్రాలు │   │ 🌿  │  │ 📖  │      │
│  │ 🪔 తీర్థయాత్రలు   │   │జీవనం│  │జ్ఞానం│      │
│  │    సహాయం         │   │     │  │     │      │
│  │ 🛕 మన గుడి        │   └─────┘  └─────┘      │
│  └──────────────────┘   (two pillars = "AI")  │
│                                              │
│  Tiles: 🗓 కార్యక్రమాలు · 🙏 ప్రార్థన ·          │
│         🤝 సేవలు/వాలంటీర్లు · 🪔 ప్రత్యేక ఘట్టాలు  │
│  Tile: 🙏 సంప్రదింపులు (Consultations)          │
│  🔱 Mahadev · 🛡 Admin (Pujari Control)        │
│  Footer: "సనాతని AI — డెమో వెర్షన్." + 100-day  │
│          count since the devotee joined       │
└──────────────────────────────────────────────┘
```

- **Temple shape (left), three stacked boxes:**
  - Pilgrimage centres (nationwide search)
  - Pilgrimage help
  - Our temple
- **Two pillars (right):** జీవనం (way of life) and జ్ఞానం (knowledge).
- **Colours:** each screen has its own calm palette (RULE: no yellow theme, little gold glow, no dark top bars on the main site).
  - Home: sage green on cream
  - Mahadev and Pujari: deep night blue
  - Darshan, temples and our temple: maroon on rose-cream
  - Programmes, special events and pilgrimage: deep green
  - Family, seva, devotees, knowledge and way of life: terracotta
  - Demo and help pages: brown

---

## 4. Every screen (17 views inside one page)

| View id | Telugu title | What it does |
|---|---|---|
| home | సనాతని AI | The layout above. |
| temples | ఆలయాలు / పుణ్యక్షేత్రాలు | Search temples. A temple page shows deity, timings, festivals, about, stories, map and directions, plus what's on there. Also lists nationwide pilgrimage centres (kshetras), kept by the central team: place, state, main deity and what it is known for only, no rates or timings. |
| live | ప్రత్యక్ష దర్శనం | Live and upcoming darshan from YouTube (privacy mode, youtube-nocookie). Buttons: I'm praying now, blessing, share. |
| sadhana | మన గుడి / దైవ కార్య వేదిక | The selected temple's own space: programmes (yoga, meditation, pranayama, bhajan, other; live or recorded, with place and map) and a personal sitting timer (japa / meditation minutes, kept on the phone). |
| daily | నిత్య కార్యక్రమాలు | The temple's daily schedule (set by the Pujari). |
| special | ప్రత్యేక, పవిత్ర ఘట్టాలు | Special events and notices in five kinds: mala deeksha, bhiksha, annadanam, seva, special pooja. Devotees tap "I'm going" (RSVP) and see the count. |
| seva | సేవలు / వాలంటీర్లు | Seva list and volunteering. |
| pilgrimage | తీర్థయాత్రల సహాయం | Ask for pilgrimage help. This goes to the temple's help queue. |
| devotees | విశ్వాసులు · స్నేహ వలయం | Devotees' circle: photos and videos shared by devotees (shown only after the Pujari approves them), and sharing a temple. |
| knowledge | జ్ఞానం · శ్లోకాలు · కథలు | Fixed knowledge sections and a library search. See section 6. |
| jeevana | జీవన విధానం | Way of life. See section 6. |
| family | Family Space | Links to family, children (parent's OK first), youth circle, Learn & Teach, and family halls. |
| others | ఇతర భరోసే సేవలు | Other Bharose services (jobs, File Bank, transport, and so on) from one central list. |
| membership | డెమో పేజీ | Says this is a demo. It shows no prices. |
| support | సహాయం | Complaint or help form. The person gets a ticket id `SA-XXXXXXXX`. If no temple is chosen, the complaint goes to the **central help queue** read by central editors. |
| mahadev | మహాదేవ్ 🔱 | "శ్రీ పరమేశ్వరుని సేవల సమాహారం": Temple Home, live darshan, daily programmes, and Pujari Control (locked unless you are this temple's Pujari). |
| pujari | పూజారి నియంత్రణ | Pujari Control. See section 5. RULE: no control is placed under the priest's image. |

**Separate pages:**
- `/temple/consult`: Consultations. See section 7.
- `/temple/c/<word>`: one consultant's public page.
- `/temple`: the older Temple Doorway screen, which has Darshan, Temples, Share and My Store tabs. It uses the same data and the same sign-in.

---

## 5. Pujari Control (temple admin)

Only the person who added the temple, or a Pujari they approved, can open this. Every action is checked again in the database.

**Tools:**
1. **Details:** temple name, deity, about, timings, festivals.
2. **Daily schedule.**
3. **Live:** start or end a YouTube live darshan. Joiners are told through WhatsApp.
4. **Programmes:** yoga, meditation and bhajan groups, with place and map, live or recorded.
5. **Posts:** notices and special events. Limit: 3 announcements a day.
6. **Media:** approve, hide or delete devotee photos and videos. A Pujari's own photo needs a **rights** choice ("my own" or "with permission").
7. **Stories:** max 20 per temple. "History" needs a source; "legend" does not.
8. **Help queue:** read devotee requests and mark them done.
9. **Roles:**
   - The top person (who added the temple) can give an approved Pujari the right to appoint others, and a label (archaka / committee).
   - Appointers can approve or remove ordinary members of their own temple only.
   - A central editor can mark the top person as a **verified archaka** after checking papers outside the app.

**RULES for all text:** no phone numbers, no outside links except YouTube, plain words only, and 3 reports from devotees hide an item.

---

## 6. Knowledge (జ్ఞానం) and Way of life (జీవనం)

**Fixed content in the page (Telugu):**
- దశావతారాలు
- నవవిధ భక్తి
- ఇతిహాసాలు and the 18 పురాణాలు
- ద్వాదశ జ్యోతిర్లింగాలు
- పంచభూత స్థలాలు, చార్ ధామ్
- పంచాంగం basics: 12 months, 6 seasons, tithis, 27 nakshatras, 12 rashis, yugas
- షడ్దర్శనాలు
- Telugu bhakti poets
- Festivals, described by tithi rule (no fixed years)
- Dinacharya (daily routine)
- Chintana (a thought)

**Ready-to-open free references** (open in a new tab):
- Bhagavad Gita (IIT Kanpur Gita Supersite)
- Valmiki Ramayana (IIT Kanpur)
- Telugu Wikisource
- Andhra Bharati
- sanskritdocuments.org
- archive.org Telugu books
- Official temple information: Tirumala (TTD), Telangana Endowments, AP Temples

**Library search:**
- Returns **only scholar-released passages** (status `released`, with a named verifier and date), each with its work, reference
  and source (publisher, year, licence, link).
- Collected or unchecked text is never shown.
- 706 Bhagavad Gita verses are collected but not yet released, because they need a named verifier.
- Passage stages: collected → cross-referenced → awaiting scholar → scholar verified → released.
- Heavy files (scans, audio) stay in the owner's Google Drive. The browser never sees a Google token.

**AI answer rules (RULE):**
- The AI decides first whether a question is in scope.
- The model sees only numbered facts we supply (temple data and released passages).
- A reply is shown only if every source it cites is one we supplied. Otherwise the person gets a fixed fallback line.

---

## 7. Consultations (సంప్రదింపులు) — `/temple/consult`

**13 categories:**
- వాస్తు
- జ్యోతిష్యం
- ఖగోళ శాస్త్రం
- ముహూర్తాలు
- పంచాంగం
- క్రతువులు
- పూజా విధానాలు
- యోగం · ధ్యానం
- తీర్థయాత్రలు
- ధర్మ సందేహాలు
- జీవన విధానం
- భక్తి సంగీతం
- ఇతర

**RULE:** Vedas, Sanskrit and Agama Shastra are **not** accepted as consultation topics. The word "వేదిక" is allowed.

**Devotee side:**
- Find a consultant by category.
- Open their page (`/temple/c/<word>`).
- Book a service: in person, phone or video call.
- See My bookings and My circle (consultants followed).

**Consultant desk (self-service):**
- Profile
- Services with charges
- Appointments: confirm or decline
- Videos / YouTube Live sessions
- Posts visible only to their circle
- Promote / share link
- AI assistant
- Publish / pause

**RULES:**
- Charges are **only shown**. The devotee pays the consultant directly; the app takes no money.
- Phone numbers are swapped **only after the consultant confirms** a booking. A public page never shows a phone.
- 3 reports pause a page until a central editor reviews it.
- **AI assistant:**
  - It uses a free Google model and sees only the consultant's own public words.
  - Limit: 20 answers a day per person. Only who asked and when is logged, not the text.
  - An answer is shown only if it stays in scope and every number in it appears in the consultant's own words. Otherwise it shows a fixed "please book" line.

---

## 8. Voice (for elders)

The 🎤 bar maps Telugu and English words to real screens or actions. Speech is processed by the phone's browser, and nothing is recorded or stored. Words are checked in order, and the first match wins:

| Words (examples) | Action |
|---|---|
| 108, అంబులెన్స్, అత్యవసర, emergency | Call 108 |
| ఆపు, చాలు, stop | Stop speaking |
| లొకేషన్, నేను ఎక్కడ | Share my location (only after consent; 15 / 60 / 240 minutes) |
| సైన్ ఇన్, లాగిన్ | Sign in |
| సంప్రదింపు, వాస్తు, జ్యోతిష, ముహూర్త, పంచాంగ | Consultations |
| పూజారి, అర్చక | Pujari Control |
| లైవ్, ప్రత్యక్ష, దర్శనం | Live darshan |
| యాత్ర, తీర్థ | Pilgrimage help |
| ప్రత్యేక, ఉత్సవ, పండుగ | Special events |
| నిత్య, ఈరోజు | Daily programmes |
| సేవ, వాలంటీర్, అన్నదానం | Seva |
| జ్ఞాన, శ్లోక, కథ, గ్రంథ | Knowledge |
| కుటుంబ | Family |
| భక్తులు, స్నేహ | Devotees |
| ప్రార్థన, జపం, పూజ | Our temple / sadhana |
| మహాదేవ, శివ | Mahadev |
| జీవన | Way of life |
| ఆలయం, గుడి, temple | Temples |
| సహాయం, ఫిర్యాదు | Help |
| హోమ్, వెనక్కి | Home |

The page says back what it understood before it opens a screen.

---

## 9. WhatsApp bot (Bharose AI) connection

- **SANATANA** returns the sign-in link (section 2).
- Temple Doorway in chat: register, add a temple, share live darshan or a family pooja (code `TD-XXXXXX`), invite family, and send blessings.
- Messages from the page to WhatsApp, such as "the darshan is live now", go through an outbox that the bot sends.
- RULE: WhatsApp never carries medicine orders, bills or medicine lists (a rule for the whole site).
- The bot's own reply text still says the older name "Sanatana" until the next bot deploy.

---

## 10. Data (database, Supabase / PostgreSQL)

All tables have Row Level Security on and **no direct access from the browser**. Every read and write goes through
checked database functions that verify the device key. Visitors may call only the public read functions, which never return phone numbers.

| Area | Tables | Main functions |
|---|---|---|
| Sign-in | temple_bot_users, temple_web_codes (hashed, 15 min, single use), temple_web_devices (hashed keys, 90 days) | temple_web_claim, temple_web_signout |
| Temples & events | temple_temples, temple_events, temple_invites, temple_participation, temple_outbox | temple_web_browse, _temple, _event, _act, _save_temple, _create_event, _set_event |
| Temple space | temple_space_posts, temple_space_rsvp, temple_space_media, temple_space_help, temple_space_story, temple_space_reports | temple_space_public (open), temple_space_do (signed-in; actions such as rsvp, post_save, media_add, live_start, help_add, report, story…), temple_space_since (100-day count) |
| Pilgrimage centres | temple_space_kshetras, temple_space_editors (central team) | temple_space_kshetra_do |
| Roles | temple_member_roles, temple_owner_verified | temple_web_roles_do (actions such as decide, appoint_right, set_role, verify_top) |
| Central help | central help queue for complaints without a temple | temple_central_help |
| Library | sanatana_lib_categories, _works, _sources, _passages, _links, _jobs, sanatana_ai_calls | sanatana_lib_search (released only) |
| Google Drive link | sanatana_drive_account (token encrypted, server only) | Edge Function sanatana-drive |
| Consultations | sc_consultants, sc_services, sc_bookings, sc_follows, sc_posts, sc_reports, sc_ai_log | sc_browse, sc_public (open), sc_do (signed-in; actions such as profile_save, service_save, book, booking_set, follow, post_add, report, ai_save), sc_editor, sc_ai_context |

**Server routes (AI):**
- `/api/sanatani-assist` (consultant assistant)
- the library answer route

Both use only the free Google model tier, with no paid fallback.

---

## 11. Safety and privacy rules (keep these)

1. No payments and no prices for temple services. Consultants' charges are shown only; the devotee pays directly.
2. No phone numbers or outside links in public text. Only YouTube links are allowed for video.
3. 3 reports hide a post or pause a page. A central editor or the Pujari reviews it.
4. Devotee photos are shown only after approval. Photos need a rights choice.
5. "History" stories need a source.
6. The AI answers only from supplied facts and checks every cited source and number, otherwise it shows a fixed line.
7. Error notes sent to support contain only the page, screen and error kind: never names, phones or message text.
8. Telugu first, simple words, big buttons, voice for elders, and a Call 108 option.
9. The page must not pretend to be an official temple trust or a government body.

---

## 12. What is still empty or waiting (as of 7 Dec 2026)

- No approved Pujari yet. Temples need their first priest to sign in and fill in details.
- No real consultants yet.
- Library: 0 released passages (706 Gita verses wait for a named scholar).
- Pilgrimage centres, programmes, stories and sevas tables are still empty. The page shows the built-in list or "nothing yet".
- The bot's reply wording still says "Sanatana".

---

## 13. Ideas you can ask Meta AI to work on next

- Wording for the first message a Pujari gets after signing in.
- A one-week content plan for జ్ఞానం (one sloka and one story a day) for a scholar to check.
- A simple onboarding script for temple committees.
- More voice words elders actually use, in Telangana and Andhra dialects.
