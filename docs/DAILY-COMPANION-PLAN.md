# Fingertip Daily Companion: a to-do list every morning and help all day

Owner: Sridhar Renukunta · Drafted by Claude, 18 Nov 2026 · Builds on docs/VOICE-ROLES-PLAN.md.

> Every morning the app gives each person **their own to-do list**, spoken and on screen. Through the day it **asks for the few numbers it needs**, **reminds** at the right moment and **closes the day** with them. Each item has a **reason** ("why am I seeing this") and **one tap** to act. Saying "done", "later" or "not for me" teaches the app what to show.

---

## 1. How the to-do list is made (same for every role)

| Rule | Meaning |
|---|---|
| **From your own data** | Every item comes from the person's records (sales, stock, bills, visits, tests) or the calendar. **No AI guesses a number.** AI only words it kindly. |
| **Each item = reason + action** | "Pan 40: 2 strips left; you sell 3 a day → order today" · [Order from Sri Vasudeva] |
| **Ranked** | 🔴 Today, must (money lost or a patient hurt if missed) → 🟡 Today, should → 🟢 This week / ideas |
| **Short** | Busy mode: at most 7 items. More are under "Show all". |
| **Learns** | "Not for me" three times on one type hides that type, with an undo in Settings. |
| **Spoken** | "Read my list" reads the 🔴 items first; "next" / "done" / "later" by voice. |
| **Carries over** | An item not done moves to tomorrow with "(from yesterday)". After 3 days, it asks: "Still needed?" |

### The three data choices (asked in the one-time talk, changeable any time)
| Choice | What the person does | What they get |
|---|---|---|
| **A. Full data** | Every sale and purchase in the app (billing, stock, khata) | The full list: exact shortages, expiry value, margins, refills due, cash match, seasonal forecast from their own history |
| **B. Light data** | Only photos: purchase bills, a daily sales-book page, the evening cash count by voice | Most of the list. Shortages and expiry come from bills read by OCR; sales totals come from the daily voice entry. |
| **C. Voice reminders only** | Nothing entered; answers 3–4 spoken questions in the evening | A routine-task list (licence dates, GST dates, payments they mention, seasonal tips) and simple reminders. No stock or profit insights. |

The app suggests moving up when it helps: "You said Pan 40 ran out twice this month. With purchase-bill photos (Light data), I can warn you before it runs out. Try it for a week?"

---

## 2. CHEMIST: the daily companion

### 2.1 Morning to-do list (at the chosen time, e.g. 8:45)
| Area | Item (example wording) | Made from | Action |
|---|---|---|---|
| **Customers** | 🔴 "4 orders waiting since last night: Lakshmi, Ravi, Sita, Kumar." | Patient orders | Open · Mark ready → patient told |
| | 🟡 "6 refills due this week: BP 3, sugar 2, thyroid 1." | Each customer's last purchase + days of supply | Prepare WhatsApp reminders (each one a tap) |
| | 🟡 "2 orders packed but not collected for 2 days." | Order status | Remind customer |
| | 🟢 "3 new customers yesterday. Save their numbers for refills? (with consent)" | Sales without a phone | Ask at next visit |
| | 🟢 "Ravi asked for Rosuvas 10 twice; not stocked." | Voice "asked for" log | Add to order |
| **Staff** | 🟡 "Suresh is on leave today. Counter 2 alone 5–8 pm." | Attendance | Call a part-timer / move a shift |
| | 🟡 "Stock arriving at 11 from Sri Vasudeva. Who checks it?" | Expected delivery | Assign |
| | 🟢 "Tip for staff today: check expiry while shelving (30-second voice note)." | Rotating tips | Play to staff |
| **Accounts** | 🔴 "Sri Vasudeva bill ₹42,000 due Friday. Cash in bank (as you said): ₹30,000." | Khata + evening cash entry | Plan payment · Remind me Thursday |
| | 🟡 "Yesterday ₹38,400 sales (avg ₹34,000). Cash ₹21,000, UPI ₹17,400. Counted cash was ₹200 short." | Bills + evening count | Note reason |
| | 🟡 "Credit customers owe ₹18,600; Kumar ₹6,000 over 45 days." | Khata | Send reminder |
| | 🟢 "GSTR-1 due on the 11th (in 3 days). Sales register ready to download." | GST calendar + bills | Download for accountant |
| | 🟢 "Margin this month 18.2% (last month 19.5%). Biggest drop: discounts on Shelcal." | Bills | See details |
| **Shortages** | 🔴 "Out of stock: Pan 40, Telma 40, Glycomet GP1." | Stock = 0 with recent sales | Order (one list to each distributor) |
| | 🟡 "Will run out in 3 days: Ecosprin 75, Thyronorm 50." | Stock ÷ average daily sale | Add to order |
| | 🟢 "Asked but never stocked this month: 5 items." | Asked-for log | Review |
| **Expiries** | 🔴 "Expired on the shelf: 3 items (₹1,240). Remove today." | Batch expiry | Move to the return box |
| | 🟡 "Expiring in 90 days: ₹14,800 (12 items). Sri Vasudeva takes returns up to 60 days before expiry." | Batch expiry + supplier return rule (entered once) | Make return list |
| | 🟢 "Slow movers: 9 items not sold in 60 days (₹8,200)." | Sales + stock | Offer / return |
| **Seasonal** | 🟡 "Dengue season (Sep–Nov): last year in this month you sold 3× more ORS, paracetamol and mosquito repellent. Stock now: low." | Season calendar + own last-year sales | Prepare seasonal order |
| **Compliance** | 🔴 "Schedule H1 register: 4 sales yesterday without a doctor name." | H1 sales entry | Complete entries |
| | 🟡 "Drug licence renews in 45 days." | Licence date (entered once) | Remind every 15 days |
| | 🟡 "Fridge log: insulin fridge temperature not noted yesterday." | Fridge entry | Say today's reading |
| | 🟢 "Pharmacist on duty certificate displayed? (monthly check)" | Checklist | Done |
| **Growth** (Grow mode only) | 🟢 "Quiet mornings 10–12. Send a 'free BP check' WhatsApp status?" | Hourly sales | Make poster |
| | 🟢 "4 clinics nearby on Fingertip. Share your join code?" | Directory | Share |

### 2.2 Through the day: the app asks and reminds
| Time | App says / asks | Why | Data choice |
|---|---|---|---|
| 9:00 opening | "Good morning. Shall I read your list?" | Start of day | All |
| 9:05 | "Note the opening cash?" (one number by voice) | Cash match at night | A, B |
| 10:30 | "Stock from Sri Vasudeva arrived? Take a photo of the bill." | Delivery expected | A, B |
| 11:00 | "Patient Lakshmi bought Insulin Glargine. Add her to refill reminders?" | New chronic medicine | A |
| 12:30 | "3 sales since 11 have no bill entered. Add them now?" | Gaps in billing | A |
| 13:30 (quiet hour) | "Quiet time. Good moment to remove the 3 expired items." | Lull in sales | All |
| 15:00 | "Ravi's refill reminder went out yesterday; he hasn't come. Call him?" | Follow-up | A, B |
| 17:00 | "Evening rush in 1 hour. Counter 2 is alone today." | Staff plan | All |
| 19:00 | "Sravan Clinic sent 2 prescriptions to you. Ready them?" | Linked doctor | All |
| 21:00 closing | **Evening close by voice:** "Today's cash? UPI total? Any expense? Anything ran out? Anyone asked for something you didn't have?" | Fills gaps; feeds tomorrow's list | A, B, C |
| 21:05 | "Today ₹36,900. Cash matches. 2 items ran out. Tomorrow's list is ready." | Close | All |

### 2.3 Weekly, month-end and yearly
- **Monday:** "Last week ₹2.41 lakh (+6%). Best seller: Pan 40. 3 customers stopped coming (were weekly). Dead stock ₹22,000."
- **Month-end:** "Make the purchase return list. Pay distributors. GSTR-3B due on the 20th. Staff salaries on the 1st: Suresh ₹12,000, Ramya ₹10,000 (as entered)."
- **Yearly:** licence renewal, trade licence, fire safety, shop insurance, staff increments, and an annual stock count day.

### 2.4 Seasonal calendar for Telangana (prepared from season + their own last-year sales)
| Months | What rises | Pre-order hint |
|---|---|---|
| Jan (Sankranti, cold) | Cough, cold, asthma, joint pain, skin dryness | Cough syrups, inhalers, moisturisers |
| Mar–May (summer) | Heat stroke, dehydration, diarrhoea, skin infections, eye infections | ORS, electrolyte drinks, sunscreen, antifungal powders, eye drops |
| Jun (schools reopen, monsoon starts) | Fever, vaccines, child cough | Paracetamol syrups, children's vitamins, vaccines (if stocked) |
| Jul–Oct (monsoon, Bathukamma, Dasara) | Dengue, malaria, typhoid, chikungunya, fungal infections, diarrhoea | ORS, paracetamol, repellents, antifungals, test kits (if the lab is tied up) |
| Oct–Nov (Diwali) | Burns, asthma (smoke), sweets → sugar control | Burn creams, inhalers, glucometer strips |
| Dec (winter) | Respiratory, BP rise in the elderly | Inhalers, BP strips, nebuliser kits |
| Exam months | Stress, sleep, vitamins | Multivitamins (no medicine advice) |
| Every month | Chronic refills (BP, sugar, thyroid) | From the refill list |

### 2.5 What the app asks the chemist for (only what improves the list)
- **Once:** suppliers and their return rules, credit days, licence dates, staff and their duty days, fridge items, H1/X items stocked, opening stock (photo of the stock book or file import).
- **Daily (by voice, ~1 minute):** opening cash, closing cash, UPI total, expenses, items that ran out, items asked for but not stocked.
- **When it happens:** purchase-bill photo; a new chronic patient (consent for refill reminders); a customer's phone number (with consent).
- **Never asked:** passwords, OTPs, patients' private details beyond what the sale needs.

---

## 3. DISTRIBUTOR: the daily companion

### Morning list
| Area | Items |
|---|---|
| Orders | 🔴 "26 orders from 14 chemists; 5 have items short." · 🟡 "3 chemists usually order on Monday; not yet." |
| Route and delivery | 🟡 "Route: town 9, Huzurabad 3, Jammikunta 2. Van 2 driver on leave." |
| Collections | 🔴 "Collect today: ₹1.84 lakh from 6 chemists." · 🟡 "Over 60 days: Kumar Medicals ₹48,000." |
| Company payments | 🔴 "Cipla payment ₹3.2 lakh due tomorrow." |
| Stock | 🔴 "Out: Pan 40 (5 chemists asked)." · 🟡 "Below 7 days: 14 items." |
| Expiry and returns | 🟡 "₹62,000 expiring in 90 days. 4 chemists bought these before." · 🟡 "Expiry claims to send to 2 companies this month." |
| Schemes | 🟢 "Company scheme: buy 10 get 1 on Telma until the 30th. Tell your top 8 chemists?" |
| Staff | 🟡 "Salesman Ravi: 12 visits planned. Delivery boy Anil: 3 cash collections to deposit." |
| Accounts / GST | 🟢 "GSTR-1 on the 11th. E-way bills for 2 outstation deliveries." |
| Growth | 🟢 "5 chemists stopped ordering for 3 weeks." · 🟢 "Most asked items you don't stock: 6." |

### Through the day
"Order from Sai Medicals has Pan 40 ×5, you have 3: send 3?" · "Van 1 back; cash collected ₹42,000? Say the amount." · "Kumar paid ₹20,000 by UPI (as you said): apply to the oldest bill?" · Evening: "Tomorrow's route ready. 4 orders still not packed."

---

## 4. HOSPITAL: the head and every department

### 4.1 Hospital head: morning list
| Area | Items |
|---|---|
| Patients | 🔴 "Critical last night: 1 (Ravi, sugar 450, now stable in ward)." · 🟡 "Ward 26/30; 2 discharges planned." · 🟡 "Missed follow-ups yesterday: 7 patients." |
| Departments | 🔴 "Lab: 2 reports pending over 12 hours." · 🟡 "Radiology: X-ray machine service due Friday." · 🟡 "Pharmacy: 3 items short." |
| Staff | 🔴 "Night nurse ward B absent; covered by?" · 🟡 "Dr Anil on leave Saturday: 14 booked patients to move." |
| Accounts *(after billing is built)* | 🔴 "₹45,000 pending from 3 discharged patients." · 🟡 "Yesterday collections ₹3.4 lakh (cash 1.2, UPI 1.6, insurance 0.6)." · 🟡 "Insurance claims: 4 waiting over 15 days." · 🟢 "Supplier payments this week: ₹2.1 lakh." |
| Compliance | 🔴 "Biomedical waste pickup log missing yesterday." · 🟡 "Fire drill due this month." · 🟡 "Clinical Establishment registration renews in 60 days." · 🟢 "Equipment calibration: ECG due." |
| Quality | 🟢 "Average OP wait yesterday 48 min (target 30). Dr Rao's slot most crowded 10–11." · 🟢 "2 patient complaints (feedback): billing delay." |
| Growth (Grow mode) | 🟢 "OP down 20% this month. Sugar camp on Sunday? Share timings with 6 chemists?" |

**Through the day:** live alerts that the head chose (emergency arrival, critical value, bed above 90%, big unpaid discharge, staff absent) plus a 1 pm "half-day status" and an 8 pm "day close".

### 4.2 Department heads: morning list, data asks and close
| Department | Morning list | App asks during the day | Evening close |
|---|---|---|---|
| **Reception / front office** | Doctors' timings today, booked appointments, follow-ups expected, patients to call back for moved slots | "New patient: name, age, problem?" (voice register) · "Ravi called to change his date. New date?" | "OP today 142, new 38, no-shows 11. Tomorrow 96 booked." |
| **OP doctor** | Patients today with reasons, reports ready to review, follow-ups due, abnormal results to call about | "Diagnosis and plan for token 12?" (for their records) · "Prescription?" (voice) · "Follow-up in how many days?" | "Seen 34. 3 reports to sign. 2 patients to call." |
| **Lab** | Pending samples, urgent tests, reagent stock low, machine QC due | "Sample taken for 12?" · "Result for CBC 12?" · "Critical value? I'll alert the doctor." | "Done 86, pending 4, critical 1, reagents to order: 2." |
| **Radiology** | Bookings, urgent requests, machine status, film/contrast stock | "Done for 15? Report attached?" | "X-ray 22, USG 9, pending reports 2." |
| **Pharmacy (in-hospital)** | Discharge medicines to prepare, ward indents, shortages, expiry | "Given for bed 4?" · "Order from distributor?" | "Issued 210, shortages 3, expiring 90 days ₹9,000." |
| **Ward / nursing** | Bed status, planned discharges, medicine rounds, dressing schedule, vitals due | "Vitals bed 4: BP, pulse, temp?" (voice) · "Ward note?" | "Admitted 9, discharged 7, beds free 4. Handover to night nurse." |
| **Billing / accounts** *(build)* | Bills to finish, pending payments, insurance pre-auths, deposits low | "Charges for bed 7?" · "Payment received? Mode?" | "Collected ₹3.4 lakh; pending ₹45,000; claims sent 2." |
| **Housekeeping / BMW** | Rooms to clean after discharge, waste pickup time | "Waste bags handed over? Weight?" | "Rooms ready 6; waste log done." |
| **Store / purchase** | Low items (gloves, syringes, linen), supplier deliveries | "Received? Quantity?" | "Orders placed 3, received 2." |
| **HR / admin** | Attendance, leaves, shift gaps, licence and registration dates | "Who covers ward B tonight?" | "Present 46/50; tomorrow's gaps 2." |

---

## 5. PRACTISING DOCTOR (own clinic): the daily companion
| Area | Morning items |
|---|---|
| Patients | 🔴 "Abnormal report: Sita's TSH 12; call her." · 🟡 "Today: 18 booked, 6 follow-ups (Ravi: sugar review, report attached)." · 🟡 "Missed follow-ups last week: 5; send reminders?" |
| Prescriptions | 🟡 "3 chronic patients' prescriptions end this week; they may come or call." |
| Chemist links | 🟢 "Sai Medicals has your 2 prescriptions ready for patients." |
| Clinic running | 🟡 "Assistant Ramya on leave; reception by phone?" · 🟢 "Clinic supplies: gloves, BP cuffs low." |
| Accounts | 🟡 "Yesterday 22 consultations; fees ₹8,800 (cash 5,200, UPI 3,600)." · 🟢 "Month so far ₹1.9 lakh." |
| Professional | 🟢 "Medical Council registration renewal in 5 months." · 🟢 "CME credits: 12 of 30 this cycle." · 🟢 "Professional indemnity renews next month." |
| Growth (new doctor) | 🟢 "Share your timings with 12 chemists nearby." · 🟢 "Patients ask about thyroid tests; tie up with a lab?" |

**During OP:** "Next: Ravi, 55, sugar; last HbA1c 8.2." · voice prescription (built) · "Follow-up?" · "Send report request to lab?"
**Evening:** "Seen 22; new 6; follow-ups set 9; 2 reports to review tomorrow."

---

## 6. PATIENT / CAREGIVER: daily care list (spoken, very simple)
| Time | Item |
|---|---|
| Morning | "Good morning. Tablets after breakfast: white one, yellow one." · "Check sugar today (fasting)." · "Doctor visit tomorrow at 10." |
| Midday | "Drink water; it's hot today (summer tip)." · "Your medicines are ready at Sai Medicals." |
| Evening | "Night tablets after dinner." · "Did you feel any problem today?" |
| Weekly | "BP tablets end in 3 days: order?" · "Walk 20 minutes a day this week? (doctor's advice, if noted)" |
| Caregiver | "Mother took 6/7 days' tablets; missed Tuesday night." · "Her sugar went up three days in a row; tell the doctor?" |
| Data asked | "Today's sugar reading?" · "BP reading?" · "Weight (weekly)?" · "Any new problem?" Everything is optional and stays in their own health vault. |

---

## 7. Small business / Vault users (kirana, vendor), using the same pattern
"Customers owe ₹6,400 (3 over 30 days)." · "Supplier bill due Saturday." · "Last Sankranti you sold 4× more oil and jaggery: order now?" · "Evening: today's sales? Expenses?"

---

## 8. Feasibility: what exists, what's to build, what costs money
| Part | Status |
|---|---|
| Stock, expiry, sales, purchase bills, khata (dues, payments), patient orders, refill data, hospital departments, OP, lab, pharmacy, ward, follow-ups, patient register | **Data already in the app** |
| Morning to-do list engine (rules → ranked items with reason + action) | **Build:** first chemist, then distributor, doctor, hospital |
| Evening close by voice (cash, UPI, expenses, ran out, asked for) | **Build** (small table + voice task) |
| "Asked but not stocked" log | **Build** (small) |
| Supplier return rules, licence dates, staff duty days, fridge log, H1 register checks | **Build** (one-time settings + checks) |
| Seasonal hints from the calendar + own last-year sales | **Build** (needs 1 year of data for "own history"; the calendar alone works from day 1) |
| Staff attendance and tasks | Partly exists (attendance page). Assign and announce: **build**. |
| Hospital billing, insurance claims | **New module** |
| GST due-date reminders + register download | Reminder: **build** (small). Registers exist in GST books. |
| Phone notification for morning list and reminders when the app is closed | **Build** (web push, free) |
| Learning from "done / later / not for me" | **Build** (small) |
| Automatic WhatsApp sending / phone calls | **Paid**, only if needed |

## 9. Build order for the daily companion
1. **Chemist morning list v1:** shortages, expiry, orders waiting, refills due, dues, payments due (all from existing data), spoken, with one-tap actions.
2. **Evening close by voice** + "asked for" log.
3. **One-time settings:** suppliers' return rules, licence dates, staff duty days, data choice A/B/C.
4. **Distributor list**, then **doctor list**, then **hospital head + department lists**.
5. **Seasonal hints** (calendar first, own-history later).
6. **Phone notifications** at list time.
7. **Hospital billing** → money items for the hospital head.
8. **Learning** (hide what's not used) and Grow-mode ideas.

**Each step is shown to the owner before going live.**
