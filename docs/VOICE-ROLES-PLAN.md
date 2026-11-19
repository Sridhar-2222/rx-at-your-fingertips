# Fingertip Voice: real-time help for every role

Owner: Sridhar Renukunta · Drafted by Claude, 18 Nov 2026 · For the owner and ChatGPT to review together.

> **The promise, said aloud on every first visit:**
> "Namaste. I am Fingertip. Tell me once what matters to you. After that I will remind you, keep watch, tell you what is new, answer your questions and do your work. You talk, I listen. Nothing happens until you say yes."
> "నమస్తే. నేను ఫింగర్‌టిప్. మీకు ఏం ముఖ్యమో ఒక్కసారి చెప్పండి. తర్వాత నేను గుర్తు చేస్తాను, కాపలా కాస్తాను, కొత్తది చెబుతాను, ప్రశ్నలకు జవాబిస్తాను, పని చేస్తాను. మీరు మాట్లాడండి, నేను వింటాను. మీరు 'సరే' అనే వరకు ఏదీ జరగదు."

---

## Part A. The idea in one picture

```
 ONE-TIME TALK (2 minutes, once)  ──►  PERSON'S CARE PROFILE (what matters, when, who helps)
                                              │
 REAL-TIME DATA (orders, stock, tests,        ▼
 payments, visits, reminders) ──────►  THE APP DECIDES WHO NEEDS TO KNOW
                                              │
                    ┌─────────────────────────┼──────────────────────────┐
                    ▼                         ▼                          ▼
             SPOKEN BRIEF               LIVE ALERT                 HAND-OVER DIALOGUE
          (morning / evening)      (the moment it matters)     (one role passes work to the next)
                    │                         │                          │
                    └──────────► person answers by VOICE ◄───────────────┘
                                              │
                                   READ-BACK + ONE TAP = DONE
```

**Seven things voice does for everyone:**

| # | Job | Example |
|---|---|---|
| 1 | **Tell** (input) | "Add 10 strips of Dolo to stock." "Patient Ravi, 55, sugar." |
| 2 | **Find** (retrieve) | "How much does Sai Medicals owe?" "Where is my blood report?" |
| 3 | **Suggest** | "Three medicines expire next month. Offer them to the hospital pharmacy?" |
| 4 | **Watch** (monitor) | "Your sugar readings went up three days in a row." "Lab has 6 tests waiting over 2 hours." |
| 5 | **Remind** | "Time for your BP tablet." "Kumar's payment is due today." |
| 6 | **Run the place** (administration) | "Who is on duty in the lab today?" "Close today's OP." |
| 7 | **Pass it on** (hand-over) | Patient's order goes to the chemist; the chemist's shortage goes to the distributor; OP's test goes to the lab, and the lab's result goes to the doctor and patient. |

---

## Part B. The one-time talk: each person's first conversation

This happens once and takes 2–3 minutes. The person can change it any time by saying "change my settings". Every answer is optional.

### B1. Patient / customer (also said by a caregiver for them)
| App asks | Saved as |
|---|---|
| "What should I call you?" | Name to use |
| "Which language: Telugu, English, Hindi?" | Voice language |
| "Can you read, or should I always speak?" | Speak-everything mode |
| "Do you see small letters well?" | Very big text |
| "Do you hear well? Shall I speak slowly and loudly?" | Slow, loud speech |
| "Any long illness? Sugar, BP, thyroid, heart, asthma, kidney…" | Conditions (on the phone and in their health vault only) |
| "Which tablets do you take every day? Say them one by one. Or show me the strip." | Medicine list (photo reading) |
| "When do you take them? Morning, afternoon, night? Before or after food?" | Reminder times |
| "Who helps you? Son, daughter, neighbour? Their number?" | Caregiver (they get a consent request) |
| "Which medical shop do you buy from?" | Joined shop |
| "Which doctor or hospital do you visit?" | Linked doctor or hospital |
| "If you feel very unwell, who should I call first?" | Emergency contact |
| "What time do you wake up and sleep?" | Quiet hours |

### B2. Chemist (owner or staff)
| App asks | Saved as |
|---|---|
| "Is the shop busy or quiet these days?" | **Busy mode** (short, only urgent) or **Grow mode** (ideas and outreach) |
| "What do you want to hear every morning? Stock running out, expiry, dues, yesterday's sales, refills due, orders waiting?" | Interests (any mix) |
| "At what time?" | Brief time |
| "Who are your main distributors?" | Supplier links |
| "Should I remind your regular patients about refills? I will prepare the WhatsApp message; you tap send." | Refill outreach on or off |
| "Do staff use this phone too? What can they do: sell, receive stock, only see?" | Staff permissions |
| "Big expiry value worries you above how much? ₹5,000? ₹20,000?" | Alert threshold |

### B3. Distributor
"Which chemists matter most? What dues amount should worry me? What time do you plan your van route? Should I tell you when a chemist's order arrives, or collect them for one list?"

### B4. Hospital head (owner / medical director / administrator)
| App asks | Saved as |
|---|---|
| "Which departments do you have?" (ready list: OP, Emergency, IP ward, Lab, Radiology, Pharmacy, Billing, Reception) | Departments |
| "Who heads each one?" (pick staff) | Department heads |
| "What do you want to know immediately? An emergency arrival, a bed full, a critical lab value, a big bill unpaid, a staff absence?" | Live alerts for the head |
| "What in a daily summary, and when?" | Head brief |
| "Is the hospital full these days, or do you want more patients?" | Busy or Grow mode |

### B5. Each department head (one-time, short)
- OP: "Which doctors sit when? Tell me when the waiting line is over how many?"
- Lab: "Which tests are urgent? Tell me when a sample waits over how many minutes?"
- Pharmacy: "Tell me when stock of which medicines is low?"
- Ward: "How many beds? Tell me at what occupancy?"
- Billing: "Tell me about unpaid bills above how much?"

### B6. Doctor (clinic or hospital)
"Your OP days and times? How many patients do you want per slot? Do you want follow-up reminders sent to patients? Do you want a summary before OP: who is coming back today and why? Are you new here, so I should help you get known (Grow mode)?"

---

## Part C. Real-time data: who hears what, the moment it happens

| Event (data) | Comes from | Who hears it | What they hear | Their voice answer and tap |
|---|---|---|---|---|
| Patient orders medicines | Patient (voice or app) | Chemist (counter phone) | "New order from Lakshmi: Dolo 2, Pan 40 1." | "Ready in 10 minutes" → patient hears it |
| Order ready | Chemist | Patient (and caregiver) | "Your medicines are ready at Sai Medicals." | "Send home" or "I'll come" |
| Medicine not in stock | Chemist's order check | Chemist | "Pan 40 is out. Order from Sri Vasudeva?" | "Yes, 5 boxes" → distributor gets the order |
| Shortage order | Chemist | Distributor | "Sai Medicals needs Pan 40, 5 boxes." | "Sending today" → chemist hears it |
| Refill due (tablets ending) | Patient's medicine list and dates | Patient, caregiver and shop | Patient: "Your BP tablets end in 3 days. Order again?" Shop: "4 refills due this week." | Patient: "Yes" → order |
| Missed dose (no "taken" by time) | Reminder | Patient, then caregiver after 1 hour | "Did you take your night tablet?" | "Taken" / "Not yet" → caregiver told if needed |
| Expiry near | Stock data | Chemist / distributor | "₹18,000 of stock expires in 60 days, mostly 3 items." | "Return list" / "Offer to hospitals" |
| Payment due today | Khata | Distributor / chemist | "Kumar Medicals: ₹12,500 due today." | "Send reminder" → own WhatsApp |
| Payment received | Khata | Owner | "₹12,500 received from Kumar Medicals." | — |
| Patient registers at OP | Reception | OP doctor | "New patient: Ravi, 55, sugar. Token 12." | "Call next" |
| Doctor orders a test | OP | Lab head | "CBC and sugar for token 12, Dr Rao." | "Sample taken" |
| Sample waiting too long | Lab worklist time | Lab head, then hospital head | "6 samples waiting over 2 hours." | "Assign to Ramesh" |
| Critical lab value | Lab result entry | Doctor **and** hospital head | "Critical: Ravi's sugar 450." | "Call patient" / "Admit" |
| Result ready | Lab | Doctor and patient | Patient: "Your test report is ready. Shall I read the summary or send it to your son?" | "Send to son" |
| Admission | OP | Ward head, billing | "Ravi admitted, bed 4." | — |
| Bed occupancy high | Ward | Hospital head | "Ward 90% full. 2 discharges expected today." | "Show discharges" |
| Discharge | Ward | Pharmacy, billing, patient | Pharmacy: "Discharge medicines for Ravi." Patient: "Your discharge papers and medicines are ready. Follow-up on 2 December." | Reminders set |
| Follow-up date | Doctor | Patient (2 days before and that morning) | "Tomorrow you see Dr Rao at 10." | "Coming" / "Change date" → reception hears it |
| Unpaid bill (hospital) | Billing *(to be built)* | Billing head, hospital head | "₹45,000 pending from 3 discharged patients." | "Send reminders" |
| Staff absent | Attendance | Department head, hospital head | "Lab: Ramesh absent today." | "Move Suresh to lab" |
| No customers today (Grow mode) | Sales count | Chemist / doctor / hospital | "Quiet morning. 12 regular patients are due refills. Send them a message?" | "Yes" → own WhatsApp list |

**How "real time" works, honestly:**
- **While the app is open:** instant (Supabase live updates).
- **When the app is closed:** a phone notification (web push, free on Android). *Not built yet; step 5 of the plan.*
- **Messages to other people:** prepared by the app and sent from the user's **own WhatsApp** with one tap. This is free and needs no paid number.
- **Morning and evening briefs:** prepared on the server at the chosen time (scheduled job) and spoken when the person opens the app or taps the notification.

---

## Part D. Patients: the hardest and most important users

### D1. Lakshmamma, 68, cannot read, lives with her daughter-in-law, sugar and BP
- **Needs:** someone to tell her when to take which tablet; to order without going to the shop; to understand reports; not to feel stupid.
- **Voice design:** speak-only mode, slow speech, a single big mic button, colours and pictures of her own strips (photo from one-time setup), no typing ever.
- **A day:**
  - 7:30 · App: "లక్ష్మమ్మ గారు, శుభోదయం. ఉదయం మాత్రలు వేసుకునే సమయం. తెల్ల మాత్ర ఒకటి, పసుపు మాత్ర ఒకటి, టిఫిన్ తర్వాత." (Good morning, Lakshmamma garu. Time for your morning tablets: one white, one yellow, after breakfast.) The strip photos are shown. Big buttons: "వేసుకున్నాను" (taken) / "తర్వాత" (later).
  - 8:45 · No answer → her daughter-in-law's phone: "అత్తయ్య ఉదయం మాత్ర వేసుకున్నారా?" (Has mother-in-law taken her morning tablet?)
  - 11:00 · "మీ బీపీ మాత్రలు 3 రోజుల్లో అయిపోతాయి. సాయి మెడికల్స్‌కు చెప్పనా?" (Your BP tablets run out in 3 days. Shall I tell Sai Medicals?) → "చెప్పు" (tell them) → order → "సాయంత్రం ఇంటికి పంపుతారు." (They'll send it home this evening.)
  - She asks: "నాకు కాళ్ళు మంటగా ఉన్నాయి, ఎందుకు?" (Why are my feet burning?) → **Caring answer:** "అయ్యో, ఇబ్బందిగా ఉంది కదా. షుగర్ ఉన్నవారికి కాళ్ళలో మంట నరాల వల్ల రావచ్చు. ఇది డాక్టర్‌కు చూపించడం మంచిది. వచ్చే వారం డాక్టర్ రావు గారి దగ్గర టైం బుక్ చేయనా? ఈలోగా కాళ్ళు రోజూ చూసుకోండి, గాయాలు ఉంటే వెంటనే చెప్పండి." (That must be uncomfortable. In people with sugar, burning feet can come from the nerves. Better to show a doctor. Shall I book a time with Dr Rao next week? Meanwhile check your feet daily and tell me straight away about any wound.) → **No diagnosis, no medicine, a gentle next step.**
- **Possible?** Speak-only mode, reminders, orders, caring general answers: **yes**. Phone notifications when the app is closed: **build**. A caregiver alert on a missed dose: **build** (needs a consent link).

### D2. Venkataiah, 80, lives alone, son in Hyderabad
- **Needs:** safety, someone checking, an emergency path, loneliness.
- **Voice:** a daily "how are you?" check-in. "వెంకటయ్య గారు, ఈ రోజు ఎలా ఉన్నారు?" (How are you today?) → "బాగున్నాను" (I'm fine) / "బాగోలేదు" (not well). On "not well": "ఏం ఇబ్బంది? ఛాతీ నొప్పి, ఊపిరి ఆడకపోవడం ఉంటే ఇప్పుడే 108కి కాల్ చేస్తాను." (What's the trouble? If it is chest pain or breathlessness, I'll call 108 right now.) The son gets "Father said he is not feeling well today."
- **Emergency:** saying "help", "కాపాడండి" (help me) or "నొప్పి" (pain) brings up big buttons: Call 108 · Call son · Share location.
- **Son's side:** his own Customer app shows "Father: tablets taken 6/7 days, BP reading 150/90 yesterday, refill ordered."
- **Possible?** **Yes**, with a caregiver consent link (**build**). The app cannot call 108 by itself; it opens the phone dialler (one tap).

### D3. Sita, 45, bedridden after a stroke; daughter Ramya is the carer
- **Needs:** Ramya manages many medicines, physio, doctor visits and supplies (diapers, feed).
- **Voice for Ramya:** "అమ్మ మందుల లిస్ట్ చెప్పు" (tell me mother's medicine list) → read out. "రేపు డాక్టర్ దగ్గర ఏం అడగాలి?" (What should I ask the doctor tomorrow?) → a list from the last notes and new problems she told the app this week ("You said she had fever on Tuesday and less sleep").
- **Dependent mode:** one carer manages up to 5 family members: "అమ్మ కోసం" / "నాన్న కోసం" (for mother / for father).
- **Possible?** Family profiles in the Vault: **build** (health vault exists; needs multi-person). Question list from her own notes: **yes**, no AI needed.

### D4. Rani, pregnant, first child, village
- Visit reminders, iron and calcium tablet reminders, warning signs explained kindly ("If bleeding, severe headache or the baby moves less, go to hospital now. Shall I call?"), a nearby hospital map, and the 108 / 102 ambulance.
- **Possible?** Yes, using fixed, doctor-approved wording. **Need a doctor to approve the warning-sign text.**

### D5. Mother with a feverish child at 11 pm
- "పిల్లాడికి జ్వరం" (my child has fever) → calm, caring questions: "How old? How high? Is the child drinking? Any fits, rash, difficult breathing?" Danger signs → "Go to hospital now: here is the nearest open one" (map). Otherwise, general care information (fluids, sponging) and "show a doctor tomorrow; shall I remind you at 8?"
- **No dose advice for children.** "Ask the pharmacist or doctor for the dose by weight."
- **Possible?** Yes, using a fixed safety question list plus AI wording. **The question list should be reviewed by a doctor.**

### D6. Visually impaired or very poor eyesight
- Everything spoken. Pill identification by photo ("This is Amlodipine 5"), from the shop's label read and the medicine list. No colours needed.
- **Possible?** Speaking: yes. Pill-from-photo: **build**, matching strip text to their own list only. It never guesses a loose tablet.

### D7. Just discharged, confused about many new medicines
- On discharge the hospital's list is loaded. The app makes a talking timetable and a "today" checklist, and asks every evening "Any new problem?" Problems go to the hospital's follow-up desk.
- **Possible?** Yes, once the hospital uses discharge in the app (exists in the Hospital desk).

### D8. Daily-wage worker, little money
- "చౌక మందు ఉందా?" (Is there a cheaper medicine?) → "Ask the chemist for the generic of this. A Jan Aushadhi store is 2 km away (map)." Never changes the prescription; only says what to ask.
- **Possible?** Yes, with a map search. A generic list is a later data job.

### Patient empathy rules (fixed and tested)
1. Acknowledge the feeling first: "అయ్యో", "I understand, that is worrying."
2. General information only: no diagnosis, no dose, no stopping or starting a medicine.
3. Danger words (chest pain, breathlessness, unconscious, fits, heavy bleeding, suicide) → **emergency screen at once**, before anything else.
4. Always a next step: book, remind, call, map.
5. Short sentences and simple words. Ask "అర్థమైందా?" (did you understand?) and repeat more slowly if not.
6. Never blame ("you forgot again" is never said; instead "no problem, let's take it now").

---

## Part E. Chemists

### E1. Busy chemist (Ramesh, 300 bills a day, 2 staff)
- **Busy mode:** only urgent things, short and spoken at the counter.
- 8:55 brief (30 seconds): "Good morning. 3 items out of stock: Pan 40, Telma 40, Glycomet. Orders waiting from 4 patients. Sri Vasudeva's bill of ₹42,000 is due Friday." → "Order the 3 from Sri Vasudeva" → read-back → tap → distributor gets it.
- Counter: "Telma 40 stock?" → "18 strips, rack B3, expiry March." "Lakshmi order ready" → patient told.
- Hands-free bill: "Bill: Dolo 2, Pan 1, customer Kumar, cash" → bill draft → tap to save.
- 9 pm: "Today ₹38,400 sales, 4 short items, 2 refills not collected."

### E2. Chemist with no customers (Sravan, new shop, ₹3,000 a day)
- **Grow mode:** ideas from his own data plus free actions.
- Brief: "Yesterday 21 customers. 9 bought BP or sugar medicines; they will need refills around 15 December. Shall I prepare a reminder list?"
- "Your shop is not on Google Maps. Shall I show how to add it in 5 steps?"
- "Make a WhatsApp status poster: 'Free BP check Saturday'?" → uses the existing shop poster.
- "3 doctors near you are on Fingertip. Send them your shop's join code?"
- "Offer home delivery to people within 2 km? I'll add a 'Home delivery' line to your shop card."
- Weekly: "This week +12% customers. Best day Monday. Most-asked medicine you didn't have: Rosuvas 10."
- **Possible?** Counts, refills due and missing asks come from his data: **yes**. Poster and join code: **exist**. Google Maps steps: **text only**.

### E3. Chemist's staff boy (reads little)
Voice for stock receipt: "Received from Sri Vasudeva: Pan 40, 5 boxes, batch …, expiry …" → shown to the owner for "Check & confirm". The staff member cannot post money or delete anything.

---

## Part F. Distributors

### F1. Busy distributor (Sri Vasudeva Medical Agencies)
- 7:30 brief: "26 orders from 14 chemists. Route: Karimnagar town 9, Huzurabad 3, Jammikunta 2. Dues collectable today: ₹1,84,000 from 6 chemists."
- Live: "Sai Medicals ordered Pan 40, 5 boxes; you have 3." → "Send 3, back-order 2" → the chemist hears it.
- Collections: "Who hasn't paid over 30 days?" → list → "Remind all" → one WhatsApp per chemist, each a tap.
- Expiry: "₹62,000 expires in 90 days. 4 chemists bought these before. Offer them?"

### F2. Distributor with falling business
"Orders down 18% this month. 5 chemists who ordered weekly have not ordered in 3 weeks: names. Call or message them?" "Chemists ask most for items you don't stock: list."

---

## Part G. Hospitals

### G1. Busy hospital: head plus departments
**Hospital head (Dr Reddy), 8:00 brief:** "Yesterday: 142 OP, 9 admissions, 7 discharges. Now: ward 26 of 30 beds. Lab: 11 pending, 2 over 2 hours. Pharmacy: 3 items short. *(After billing is built: Collections ₹3.4 lakh; ₹45,000 pending from 3 discharges.)* Staff: Ramesh (lab) absent."

Ask any time: "OP waiting now?" "Who is in emergency?" "Which doctor saw the most patients this week?" "Unpaid bills over ₹10,000?"

Live alerts (only what he chose): emergency arrival, critical lab value, bed above 90%, a big bill unpaid at discharge.

**Each department head hears only their own work:**

| Department | Brief | Live | Voice actions |
|---|---|---|---|
| Reception / OP | "Doctors in today: Dr Rao 9–1, Dr Anil 2–6. 23 follow-ups expected." | "Waiting line 18; Dr Rao has 12." | "Register patient …", "Token for Ravi to Dr Rao" |
| OP doctor | "Today 8 return patients: Ravi (sugar, report ready), Sita (BP review)…" | "Ravi's report ready" | "Prescription…", "Order CBC", "Admit bed 4", "Follow-up 2 weeks" |
| Lab | "11 pending, 3 urgent." | "New: CBC for token 12" | "Sample taken for 12", "Result: sugar 180", "Report ready" |
| Radiology | "5 X-rays, 2 scans booked." | "Urgent X-ray from emergency" | "Done", "Report attached" |
| Pharmacy | "Discharge medicines for 3; 3 items low." | "New pharmacy order from OP" | "Given", "Order from distributor" |
| Ward | "26/30 beds; 2 discharges expected." | "Bed 4 admitted" | "Ward note for bed 4…", "Discharge bed 7" |
| Billing *(build)* | "Pending ₹45,000; 6 bills to finish." | "Discharge bill needed: bed 7" | "Add charges…", "Payment received ₹12,000 cash" |

**Hand-over dialogue (real-time chain):** reception registers → doctor hears "new patient" → doctor orders a test → lab hears → lab enters the result → doctor hears "ready" and the patient hears "your report is ready" → doctor prescribes → pharmacy hears → the patient's refill reminders are set → follow-up reminder → reception hears "Ravi confirmed for 2 Dec".

### G2. Hospital with no business (Grow mode)
- "OP this week 34, last month's weekly average 52. Follow-ups missed: 19 patients didn't return on their date. Send them a reminder?"
- "Free health camp idea: 60% of your patients have sugar or BP. A Sunday sugar camp poster?"
- "Nearby chemists on Fingertip: 6. Share your doctors' timings with them?"
- "Patients ask for a cardiologist; you have none. Visiting consultant once a week?" (from asks recorded in voice questions)
- **Possible?** From their own data: **yes**. Recording "asked but not available" needs a small counter: **build**.

### G3. Small clinic, doctor alone (Dr Anil, new)
- Before OP: "6 booked, 2 follow-ups. Ravi's sugar report came."
- During OP: prescription by voice (**built**), "follow-up 14 days" → patient reminder.
- Evening: "18 patients today, 4 new. 3 asked about a thyroid test; you don't offer it. Tie up with a lab?"
- Grow: "You're new. Share your profile with 12 chemists nearby? Make a timings poster?"

---

## Part H. What is possible: honest table

| Feature | Status | Free? |
|---|---|---|
| Step-by-step voice tasks (order, register, prescription, reminder, ask shop, nearby) | **Built, waiting for your OK** | Yes |
| Spoken welcome per role | Build (small) | Yes |
| One-time setup talk and care profile | Build (medium) | Yes |
| Morning and evening spoken brief for chemist, distributor, hospital head, departments, doctor | Build (medium). Data exists for stock, expiry, dues, sales, orders, departments and visits. | Yes |
| Live alerts while the app is open | Build (medium), Supabase live updates | Yes (free plan has limits) |
| Alerts when the app is closed (phone notification) | Build (medium), web push | Yes |
| Medicine-time reminders and "taken" ticks | Build | Yes |
| Caregiver link, with consent | Build (needs a consent table and screens) | Yes |
| Family / dependent profiles | Build | Yes |
| Caring general health answers in Telugu | Build. Free Gemma plus fixed safety rules. **A doctor must approve the safety wording.** | Free with daily limits; may be paid at scale |
| Emergency screen (108 / caregiver / location) | Build (small) | Yes |
| Grow-mode suggestions from their own data | Build, rule-based, no AI guessing | Yes |
| Hospital billing and accounts | **New module** | Yes |
| Doctor follow-up reminders to patients | Build (follow-ups exist in the Hospital desk) | Yes, from their own WhatsApp |
| WhatsApp voice notes → orders | Later (Bhashini) | Reported free; registration needed |
| The app phoning people automatically / IVR for basic phones | Later, only if needed | **Paid** |
| App sending WhatsApp messages by itself | Later, only if needed | **Paid** (WhatsApp Business API) |
| Medical diagnosis or dose advice | **Will not do** | — |

---

## Part I. Privacy and consent (must hold at every step)
- A patient's health information goes only to the people they agreed to (shop, doctor, hospital, caregiver), shown in "Who can see my things".
- Caregivers are linked only after the patient says yes (or the guardian, for a child or incapacitated person).
- Hospital staff see only their department (already enforced).
- Free AI never receives names, phone numbers or records; only the general question.
- Every voice action is logged as an action (who, what, when), never as a recording.
- India: the DPDP Act 2023 (consent, purpose, deletion on request); Telemedicine Practice Guidelines 2020 for doctor prescriptions; Schedule H/H1/X medicines are never ordered without a prescription photo.

---

## Part J. Build order (each step goes live only after the owner's OK)
1. **Put live what's built** (Talk to Fingertip) and pilot it.
2. **Welcome and one-time setup talk** for every role, then the care profile.
3. **Morning brief and Ask** for chemist, distributor, hospital head, departments and doctor (data that already exists).
4. **Patient care:** medicine-time reminders, "taken" ticks, refill-due, the caring helper, the emergency screen.
5. **Phone notifications** (app closed) and live alerts.
6. **Caregiver and family** links with consent.
7. **Hospital billing and accounts**, then money in the head's brief.
8. **Grow mode** for quiet shops, clinics and hospitals.
9. **WhatsApp voice notes** (Bhashini).
10. Paid options (IVR, an automatic WhatsApp number) only if the pilot shows the need.

## Part K. Questions for the owner and ChatGPT
1. Which doctor will approve the emergency and child-fever safety wording?
2. Should a caregiver see readings and missed doses, or only missed doses?
3. Grow-mode suggestions daily, or weekly only?
4. Hospital billing: simple (charges, payments, pending) first, or with insurance from the start?
5. For the pilot: which 2 chemists, 1 distributor, 1 clinic, 1 hospital and 10 patients (including 3 elderly and 1 caregiver)?
