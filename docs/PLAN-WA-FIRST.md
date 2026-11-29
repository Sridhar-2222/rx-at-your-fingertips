# WhatsApp-first protocol (owner, 29 Nov 2026)

Owner: "A user will log into the WhatsApp bot first. If a vault role has 4 features and all 4 can be done in
WhatsApp, everything is done in the bot screen. The app is only for what WhatsApp cannot do — a hospital video that
cannot play in the bot, a diet plan the bot cannot save and send every morning — then he is carried to the app."

Every new feature, for every role, is planned with this file first.

## The 5 rules

1. **Start in the bot.** Everyone begins on +91 78424 49808 with "Hi". The WhatsApp number IS the account
   (auto account, bot v21). No app download, no password, no sign-in to start.
2. **Do it in WhatsApp when it fits** (see "WhatsApp can"). Numbered menus, one question at a time, "0 / Hi" always
   gets out (bot v29 style).
3. **Carry to the app only when WhatsApp cannot** (see "App only"). The bot sends ONE link that opens the app on the
   exact screen, already signed in as that WhatsApp number, with a "Back to WhatsApp" button.
4. **Results come back to WhatsApp.** What was done in the app is confirmed in the chat (when the rules allow it).
5. **Medicine never in WhatsApp** (HARD RULE, AGENTS.md 21 Nov): no medicine order, bill, receipt, payment, list,
   order status or medicine reminder in the chat. The bot only says "Open in the app" with a neutral link.

## WhatsApp can (do it in the bot)

| Need | How in WhatsApp | Limit |
|---|---|---|
| Choose, answer, confirm | Numbered menu, buttons (3), list (10 rows) | 10 choices per screen → "More" |
| Short form (name, age, place, phone) | One question at a time, or one line ("Sridhar 55 Karimnagar 98…") | ~5 fields; longer → app |
| Photo / PDF / voice note IN | Person sends it; bot saves to their Vault | Health papers → app (rule 5 + our rule) |
| Photo / PDF / video OUT | Bot sends the file; it plays/opens inside WhatsApp | Image 5 MB, video 16 MB (mp4), PDF 100 MB |
| Reminder the person asked for | Reply within 24 h is free; after 24 h needs an approved Meta "utility" template | Each template message costs Meta a few paise–under ₹1 |
| Location | Person sends a pin; bot sends a pin / Maps link | No live tracking map |
| Two people talking (driver–passenger, shop–customer) | Bot relays messages between them | Text, photos, pins |
| "My things" | Bot lists last items and resends a file on a number | 10 per screen |

## App only (carry them there)

| Need | Why not WhatsApp |
|---|---|
| Anything with medicine (order, bill, prescription, refill, medicine reminder) | WhatsApp Commerce Policy (rule 5) |
| Health papers: view, keep, share reports & prescriptions | Our rule: health papers stay private in the app |
| Long or big videos (over 16 MB), video libraries | WhatsApp file limit |
| Daily / repeating messages for free (diet plan every morning, medicine times) | WhatsApp needs paid templates after 24 h; app push is free |
| Browsing many items with photos, search, filters | Lists stop at 10 rows |
| Forms longer than ~5 fields, editing old entries | Too many messages |
| Accounts: GST bills, khata reports, profit books | Tables and totals |
| Live map / live tracking | Not in WhatsApp |
| Bulk import (WhatsApp chat export, Instagram, YouTube) | Big files, phone-side reading |
| Admin, staff, settings, money in the app | Many screens |

## Every role (the 5 pairs): where each job happens

W = in WhatsApp · A = carried to the app · ✅ built · 🔨 to build

### Patient (with chemist, hospital, doctor)
| Job | Where | Status |
|---|---|---|
| Start, menu, my number = my account | W | ✅ |
| Register at a hospital (REG + one line) | W | 🔨 (PLAN-HOSPITAL-WA) |
| Appointment: book, reminder day before | W (template for the reminder) | 🔨 |
| Video from hospital (exercise, care) ≤16 MB | W; bigger → A | 🔨 |
| Diet plan: get it | W (sent as text/PDF) | 🔨 |
| Diet plan: every morning, free | A (phone reminder) — or W if the hospital accepts the template cost | 🔨 |
| Reports / prescriptions: keep and see | A | ✅ (my-records) |
| Medicine order, refill, medicine reminder | A | ✅ (app) |
| Bills, warranty, ID photos (not health) | W save, W "my things" | ✅ save · 🔨 my things |

### Chemist
| Job | Where | Status |
|---|---|---|
| Join, weekly message | W | ✅ |
| "New patient request — open app" (no medicine names) | W notice → A | 🔨 |
| Requests, stock, bills, orders | A | ✅ |
| Licence / certificates save | W | ✅ (v22) |

### Hospital
| Job | Where | Status |
|---|---|---|
| Register patient (REG), give patient code | W | 🔨 |
| Send diet plan / care video / visit reminder to a patient | W | 🔨 |
| Reception alert for a new appointment | W | 🔨 |
| Patient register, reports, staff | A | ✅ |

### Doctor
| Job | Where | Status |
|---|---|---|
| Today's appointments list, new booking alert | W | 🔨 |
| Prescriptions, patient history | A | ✅ |

### Auto driver ⇆ Passenger
| Job | Where | Status |
|---|---|---|
| Book (AUTO), accept, chat, start, end the ride | W | ✅ (v15–v29) |
| Driver papers (licence, RC) save | W | ✅ |
| Live map, earnings report | A | ✅ admin view · 🔨 driver view |

### Business owner ⇆ Customer
| Job | Where | Status |
|---|---|---|
| Make shop (SHOP), add product by photo + "name price", requests (MYSHOP) | W | ✅ (v13–v14) |
| Customer: shop word → photos, prices, "I want this" | W | ✅ |
| Price list with short videos ≤16 MB | W send; manage in A | ✅ app · 🔨 W send |
| Order → quote → accept (non-medicine) | W | 🔨 (app has it ✅) |
| Khata balance ("how much do I owe") | W text | 🔨 |
| GST bills, khata books, profit, customer vaults | A | ✅ |
| Save links/notes by forward (SAVE) | W | ✅ (v7) |
| WhatsApp/Instagram/YouTube bulk import | A | ✅ |

### Jobs (any role)
| Job | Where | Status |
|---|---|---|
| Find job, apply, résumé, post a job, applicants | W | ✅ (v29e) |

## The hand-off link (to build once, used everywhere)
- Bot creates a one-time, 10-minute link: `https://fingertip-vault.lovable.app/go/<code>` (or rx-fingertip for
  business screens). Opening it signs the person in as their WhatsApp number and opens the exact screen.
- Single use, expires, never contains medicine words, phone numbers or names.
- Every app screen reached this way shows "← Back to WhatsApp" (wa.me link).

## Build order (proposal)
1. Hand-off link (`/go/<code>`) — needed by every "A" row.
2. Patient + Hospital in WhatsApp: REG, diet plan send, care video send, appointment reminder.
3. "My things" in WhatsApp (list + resend saved files).
4. Business ⇆ Customer: order / quote / khata balance in WhatsApp.
5. Chemist and doctor notices (W notice → A).
