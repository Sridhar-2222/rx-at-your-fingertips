# WhatsApp bot — prompts per role, from the first version to live v129 (13 Dec 2026)

Source: the live bot code v129 (branch `claude/bot-live-source`, checksum-verified against the live bot on 13 Dec 2026),
its file headers and version comments, and the older folders `whatsapp/smooth-responder-v5 … v36`.
"Prompt" here = what a person sends (a tap or a word) and what the bot asks or answers back.
Telugu words are given with the English ones; a voice note that the bot hears as the same words works too.

## Timeline of the bot
| When | Version | What came |
| --- | --- | --- |
| 28 Oct 2026 | v5 | Bot installed: menu, STOP/START, language, front desk for patient / chemist / distributor / doctor, app links only |
| 5–9 Nov | v6–v8 | Link WhatsApp number to the app; forward a message or photo → saved to the vault; medicine orders removed from chat (WhatsApp policy) |
| 22 Nov | v10 | Front-desk numbers 1–7 (patient, chemist, distributor, doctor, hospital, business, search) |
| 23–25 Nov | v11–v14 | Seva (find people / list yourself); demo sari shop; SHOP = free shop on WhatsApp |
| 26–28 Nov | v15–v29 | Autos (passenger, driver, book later), scam guard, jobs pages, Health Jobs resume, vault simplified, jobs fully inside chat |
| 29 Nov | v32–v35 | Sample data for "coming soon" items, role menu, chemist desk in chat, morning list |
| 30 Nov | v36–v46 | "Chat only" rule: only what WhatsApp can do stays. Hospitals/108, Stand Circle, Kids, Circles, Learn & Teach, Temple Doorway, Job Zone |
| 1 Dec | v51–v65 | Full-screen pages, Temple decorate & share, Pujari, native Hi list, Nitya Bhakti, Family Safety |
| 2–5 Dec | v69–v89 | Hi asks "who are you?" (role list); auto paused (v81); Voice AI for businesses + spoken replies (v84); Chemist AI row (v86/87); "Hi <role>" links; mock interview |
| 7–11 Dec | v101–v113 | Business door menu, My chemist, Temple entry renamed, fast Hi |
| 12 Dec | v114–v129 | Fun circle invites, **daily work (నాకు పని కావాలి)**, **need a worker**, one-message details, Hi list = work only (v125), **business opportunities** (v127), owner chat tools (v128), no re-asking (v129 = live) |

## What "Hi" shows today (v125 "work" menu, live)
"నమస్తే 🙏 మీకు ఏది కావాలి? ఒకటి ఎంచుకోండి." / "Hello 🙏 What do you need? Pick one." → list:
👷 I want work · 🎓 I want a job · 🙋 I need a worker · 🏢 I give jobs · 🏪 Business · 💡 Biz opportunities · 🚨 Emergency.
The older rows (Chemist AI, My chemist, Temple, Pujari, Youth) are off the list but their words still work.
"Hi <role name>" (for example a wa.me link with text "Hi Chemist AI") opens that role directly.

## Common prompts (every role)
| Send | Bot does | Since |
| --- | --- | --- |
| Hi / Hello / నమస్తే / హాయ్ / 0 / MENU / మెనూ | the Hi list above | v5, list v61, roles v69, work menu v125 |
| తెలుగు / Telugu · English | changes language | v5 |
| STOP / ఆపు · START | stops / restarts messages | v5 |
| SWITCH / మార్చు | change role | v71 |
| A voice note | heard as words; replies can come back as audio (Telugu, Hindi, English; Indian voice) | v17, audio v84, voice v106 |
| Any message with scam words | warning added (scam guard) | v18 |

## Prompts by role
### 1. Worker — daily work (నాకు పని కావాలి) · since v117, 12 Dec · ON the Hi list
- Enter: row 👷 or "నాకు పని కావాలి", "పని కావాలి", "pani kavali", "I want work", "मुझे काम चाहिए".
- Bot asks, one question per screen: 1 work type (list of 10, more under "ఇంకా పనులు") → 2 village (send location or say it) → 3 when (today / tomorrow / every day) → saved.
- Later: "నేను ఈరోజు పనికి రెడీగా ఉన్నాను" (ready today) · "ఈరోజు పనులు" (today's work) · "పని రకం మార్చండి" (change work type) · "ఈరోజు పని వద్దు" (no work today).
- Details in one message: "రమేష్, 32, కరీంనగర్ మంకమ్మతోట" → name, age, village (v123). v129: never asked again once given.

### 2. Need a worker (పనివారు కావాలి) · since v122, 12 Dec · ON the list
- Enter: row 🙋 or "పనివారు కావాలి", "plumber కావాలి", "need a worker", "मजदूर चाहिए".
- Bot asks: skill (5 buttons or say any of ~40) → village / location → nearby workers with that skill get "✋ నేను చేస్తా". The asker is told; numbers go only after the asker taps "📞 నంబర్ ఇవ్వండి".

### 3. Job seeker (ఉద్యోగం కావాలి) · since v20/v24, 27–28 Nov · ON the list (v125)
- Enter: row 🎓, JOBS / ఉద్యోగాలు / JOB ZONE / "ఉద్యోగం కావాలి" / "I want a job".
- Job Zone (v46): new jobs today, how ready "my job card" is, daily tip; buttons 🔍 Find jobs · 🪪 My job card · 🎁 Fun zone (stickers).
- Find jobs (v29): numbered open jobs → a number → the job → APPLY.
- Profile (v24 HEALTH JOBS / RESUME): send a resume PDF, photo, typed text or voice → Google AI reads it → "1 Yes / 2 Send again" → proof photo (must) → HJ code. EDIT RESUME to change.
- MOCK / ఇంటర్వ్యూ ప్రాక్టీస్ (v89): five interview questions, score and tips (no outside AI).

### 4. Employer (ఉద్యోగం ఇస్తాను) · since v29, 28 Nov · ON the list
- Enter: row 🏢, "employer", "యజమాని", POST JOB, MY JOBS.
- POST JOB: role → place → pay → details → 1 Post. Applicants arrive in chat; SHORTLIST HJ-n asks the seeker; numbers and proof go only on the seeker's "1 Yes". HIRE HJ-n (Job Zone). No money asks, links or numbers allowed in a post.

### 5. Business owner / shop (బిజినెస్) · since v10–v13, 22–25 Nov · ON the list
- Enter: row 🏪, "business", "బిజినెస్", "Hi business", 6, SHOP.
- Business door (v101/102): shop name, today's three numbers, menu: Catalogue (send "name price", with a photo) · Orders (codes and counts, "ready") · Customers · Khata · Share (join link) · Help.
- v128: owner chat tools: 👷 Hire a worker · 📢 Post a job · 💡 Opportunities.
- Voice AI for customers (v84): "BIZ <word>" then ask in Telugu/Hindi/English; answers only from what the owner saved, booking saved as a request, medicine words refused.
- DEMO (v12): a pretend sari shop, D1–D4.

### 6. Business opportunities (వ్యాపార అవకాశాలు) · since v127, 12 Dec · ON the list
- Enter: row 💡 or "business opportunities", "వ్యాపార అవకాశాలు".
- Post what you OFFER or NEED in one line ("పత్తి విత్తనాలు 10 క్వింటాళ్లు, కరీంనగర్") → others see the latest posts → "✋ Interested" → numbers only after the poster taps "📞 Share numbers". 30 days, 3 open per number. No medicines, numbers or links; "never pay in advance" on every view.

### 7. Emergency · since v36, 30 Nov (row v125) · ON the list
- Enter: row 🚨, HOSPITALS / AMBULANCE / 108 / ఆసుపత్రులు / అంబులెన్స్ / అత్యవసరం.
- Numbers: 108, 102, 100, 101, 112, 181 (tap to call). "HOSPITALS Karimnagar" → up to 8 hospital numbers from the public directory.

### 8. Chemist / medical shop (కెమిస్ట్ AI) · since v5 (28 Oct); chat desk v35; Rx Desk row v86/87 · OFF list, words work
- Enter: CHEMIST / PHARMACY / MEDICAL SHOP / మెడికల్ షాప్ / కెమిస్ట్ / 2, RX / RX DESK, "Hi Chemist AI".
- Reply: Rx Desk button (one-time signed-in link for a shop member; owner or staff home).
- In chat (v35/v36): TODAY (money, dues, yesterday's sales, GST items), "staff add <email> [admin]". Weekly special-drug count message (v26, number only). Morning to-do list (v1 rules, 18 Nov). No medicine names in any reply.

### 9. Customer of a chemist (నా కెమిస్ట్) · since v104, 7 Dec · OFF list, words work
- "my chemist", "నా కెమిస్ట్" → My chemist screen button (ask before you go: there? price? when?).

### 10. Temple devotee (Temple) · since v44, 30 Nov · OFF list (v125), words work
- Enter: TEMPLE / DARSHAN / గుడి / దేవాలయం / SANATANA, an invite code (TD-XXXXXX), "Hi Temple".
- Temple Doorway: registration, watch live darshan, share videos, family poojas, blessings, location, events; Decorate & share (v51); Nitya Bhakti page (v64); Temple entry opens /temple/space (v109–v112).
- Groups (9–10 Dec): సమూహాలు / గుడి సమూహం / TEMPLE GROUPS → my groups, read, post (temple posts wait for the Pujari), start a devotee group (3 a day), YATRA <code> to join a trip group.

### 11. Pujari (పూజారి) · since v54, 1 Dec · OFF list, words work
- PUJARI / పూజారి → temple details, daily seva times ("5:30 AM Suprabhatam"), festival announcements (3 a day). The person who added the temple approves Pujaris with one tap.

### 12. Youth / circles (యువత) · since v40, 30 Nov · OFF list, words work
- CIRCLES / సర్కిల్స్ → 8 circles (Nurses & Health jobs, Drivers & Delivery, Office & Computer, Shop & Sales, Skilled trades, Spoken English, Karimnagar Youth, Fun & Talent) → nickname → 🧱 Wall · ✍️ Post · 💼 Jobs.
- Words: POST <words>, WHO, REPORT <n>, TALK <name> (only on their YES), ❤️ <n> reactions. Fun circles: JOIN code, INVITE a friend (v114–v117).

### 13. Kids (parent's phone) · since v38, 30 Nov · words only
- KIDS / PLAY → parent consent → 🧩 Riddle · 🔢 Maths puzzle · 🎨 Drawing idea · 🎬 Today's show. Daily limit, no AI, a child's photo or voice is never kept.

### 14. Learn & teach · since v43, 30 Nov · words only
- CLASSES / తరగతులు → newest classes → Ask to join. KIDS CLASSES. TEACH / నేర్పిస్తాను → short card → 📣 Announce · 🙋 Requests.

### 15. My papers / Bharose Store · since v6–v7 (5–9 Nov); simple save v23 · words only
- Forward or send a photo/PDF → "✅ Saved" at once. UNDO (last hour). MY PAPERS + number, or a word from the paper's name (PAN, GST…) → the file comes back in chat. VAULT / FILE BANK / MY STORE.

### 16. Seva · since v11, 23 Nov · words only
- SEVA / JOIN / 8 → find people, join and list yourself, free today, my listings. No medicines.

### 17. Auto — passenger and driver · since v15–v25 (26–28 Nov) · **PAUSED since v81 (3 Dec, RTA permission)**
- Was: AUTO / ఆటో, location pin, book for later (v17), JOIN DRIVER / JOIN AUTO (v19), drivers finish the whole ride in chat (v25), Stand Circle for drivers (v37).
- Now every auto word answers: "🛺 ఆటో సేవ ప్రస్తుతం అందుబాటులో లేదు. మిగతా సేవల కోసం 0 పంపండి."

### 18. Patient, distributor, doctor, hospital (front desk) · since v5/v10 · words only
- 1 / PATIENT / రోగి · 3 / DISTRIBUTOR · 4 / DOCTOR / క్లినిక్ · 5 / HOSPITAL → "everything happens here in this chat, send 0 for the menu". HDEMO (v12): pretend hospital, H1–H5.

### 19. Others
- HOTEL / హోటల్ → Fingertip Easy Hotel app (ChatGPT-hosted, added in live v33 outside GitHub).
- Family Safety page (v65), Fingertip screen / WORK / FEST (v48–v51, v71).

## Where outside AI is used
- Voice notes → words: Sarvam speech-to-text, Groq (Whisper) and Google Gemini as fallbacks (handler.ts).
- Free Google Gemini: reading a resume / details for Health Jobs (v24), and mapping unclear voice or text to a known word.
- No AI in Kids, mock interview, business Voice AI answers (owner's saved text only), Business opportunities or worker
  matching (plain rules).
