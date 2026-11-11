# Rx Fingertip — feature slices (all 6 roles)

One slice = one action a person does, with one result they can check. Each slice is built and tested on its own.

**Status:** ✅ built · 🟡 partly built · ⬜ not built · ⛔ blocked (needs a decision or outside approval)
**Where:** *app* = already in the app · *PR* = built and tested, waiting for the merge (#24–#29)

---

## 1. Retail chemist

### Morning shortage book → distributor → receiving → WhatsApp (the daily chain)
| # | Slice | Status |
|---|---|---|
| C-01 | Write the morning shortage book in the app (medicine, quantity, note) | ✅ app (/shortages) |
| C-02 | Take a photo of the handwritten shortage paper (1 or more pages), saved privately for the shop | ⬜ |
| C-03 | Forward the shortage paper (photo + typed list) to a linked distributor as one order | 🟡 typed list → order works; photo not attached yet |
| C-04 | Distributor receives it in their inbox and opens the photo | 🟡 inbox works; photo view needs C-02/C-03 |
| C-05 | Distributor marks what they can supply and what is short | ✅ app |
| C-06 | Distributor exports the order to their desktop billing software (Excel/CSV download) | ⬜ |
| C-07 | Distributor sends the bill back into the app (bill file; total worked out automatically) | ✅ PR #25 |
| C-08 | Chemist receives the goods into stock, checking each line by hand (received / short) | ✅ PR #25 |
| C-09 | Received-vs-missed summary for the morning paper; missed items go back to tomorrow's shortage book with one tap | 🟡 receiving records shorts; summary screen and carry-forward not built |
| C-10 | WhatsApp message to the chemist: products received and products missed | ⬜ message + test mode can be built · ⛔ live sending (Meta account locked, needs your approval) |

### Shop stock and counter
| # | Slice | Status |
|---|---|---|
| C-11 | Add stock with front/back photos (name, batch, expiry, MRP, qty, bin) | ✅ app |
| C-12 | Fill the stock form by typing the strip/carton label text | ✅ PR #26 · ⛔ reading from photos (needs a provider and its cost) |
| C-13 | Expiry list (30/60/90 days) | ✅ app |
| C-14 | Weekly bin count | ✅ app |
| C-15 | Daily sales entry | ✅ app |
| C-16 | Purchase entry; read invoice rows into purchases | ✅ app / ✅ PR #26 |
| C-17 | Counter calculator | ✅ app |
| C-18 | Items not sold in 60 days | ✅ app |

### Distributors, money, patients
| # | Slice | Status |
|---|---|---|
| C-19 | Link a distributor (shop code, or their invite code) | ✅ app / ✅ PR #27 |
| C-20 | Return expired or damaged stock; get a credit | ✅ PR #27 |
| C-21 | See bills, payments and what is still owed | ✅ app (+ credits in PR #27) |
| C-22 | Shop QR poster; patients join and send medicine lists; alert bell | ✅ app |
| C-23 | Open prescriptions patients shared (time-limited, logged) | ✅ app |
| C-24 | Read a prescription line by line, pharmacist confirms each line | ✅ PR #26 |
| C-25 | Add and remove staff | ✅ app |
| C-26 | GST invoice document | ⛔ needs the GST rules |

## 2. Distributor / stockist
| # | Slice | Status |
|---|---|---|
| D-01 | Link chemists (shop code or single-use invite code) | ✅ app / ✅ PR #27 |
| D-02 | Import the stock list from Excel/CSV | ✅ app |
| D-03 | Order inbox (with the chemist's shortage-paper photo) | 🟡 inbox ✅, photo ⬜ (C-03) |
| D-04 | Confirm quantities / mark short supply | ✅ app |
| D-05 | Export an order to desktop billing software (Excel/CSV) | ⬜ (same as C-06) |
| D-06 | Price each line (rate + GST) and upload the bill; total worked out automatically | ✅ PR #25 |
| D-07 | See that the chemist received the goods | ✅ PR #25 |
| D-08 | Record payments; party ledger | ✅ app |
| D-09 | Accept or reject returns with a credit | ✅ PR #27 |
| D-10 | Separate rates for each chemist | ⬜ |
| D-11 | WhatsApp alert to the chemist when a bill is ready | ⬜ test mode · ⛔ live |

## 3. Hospital chemist (hospital pharmacy)
| # | Slice | Status |
|---|---|---|
| HC-01 | Use shop stock, expiry, counts and orders for a hospital pharmacy workspace | ⬜ (reuse chemist slices; currently chemist shops only) |
| HC-02 | Ward indent: a ward asks the pharmacy for medicines | ⬜ |
| HC-03 | Issue to ward and record what was issued | ⬜ |
| HC-04 | Ward stock returns to the pharmacy | ⬜ |

## 4. Doctor
| # | Slice | Status |
|---|---|---|
| DR-01 | Own profile (specialty, town, timings, phone) | ✅ app |
| DR-02 | Shown to patients in search | ✅ app |
| DR-03 | "Verified" badge after a directory editor checks the profile | ✅ PR #28 |
| DR-04 | Upload short education videos | ✅ app (videos still to be added) |

## 5. Patient
| # | Slice | Status |
|---|---|---|
| P-01 | Join a chemist by scanning its QR | ✅ app |
| P-02 | Send a medicine list (pre-order) | ✅ app |
| P-03 | "Ready for pickup" alert | ✅ app · ⛔ WhatsApp version |
| P-04 | Refill reminders | ✅ app |
| P-05 | One-tap refill re-order | ✅ app |
| P-06 | Private prescription/report vault | ✅ app |
| P-07 | Share one file with a joined shop for 1/3/7 days | ✅ app |
| P-08 | "My medicines" card (show, print, share) | ✅ app |
| P-09 | Hospital, lab and emergency directory | ✅ app |
| P-10 | Find a doctor or hospital | ✅ app |
| P-11 | Search medicines in a verified catalogue | ⛔ catalogue file needed |

## 6. Hospital administration
| # | Slice | Status |
|---|---|---|
| HA-01 | Hospital profile (specialties, 24×7 emergency, insurance desk, lab pickup) | ✅ app |
| HA-02 | "Verified" badge after a directory editor checks it | ✅ PR #28 |
| HA-03 | Lab and emergency listings (added by directory editors) | ✅ app |
| HA-04 | Claim and correct the hospital's entry in the Telangana hospital list | ⬜ |

## Shared (all roles)
| # | Slice | Status |
|---|---|---|
| X-01 | Sign-in, workspaces, Telugu/English, phone-size screens | ✅ app |
| X-02 | Database security tightening | ✅ live in production |
| X-03 | Upload type limits; invites/returns tables | ⬜ 2 database changes waiting for your Supabase "Allow" |
| X-04 | WhatsApp webhook security | ✅ PR #23 (not deployed) |
| X-05 | Directory editors (who verifies listings) | ⛔ you choose the people |

---

## Suggested build order (one slice per draft PR)
1. **C-02** Shortage-paper photo
2. **C-03 / D-03** Forward the photo with the order; distributor sees it
3. **C-06 / D-05** Excel/CSV export for desktop billing
4. **C-09** Received-vs-missed summary + carry missed items to tomorrow
5. **C-10** WhatsApp received/missed message in test mode (live later, after approval)
6. **HC-01 → HC-04** Hospital pharmacy slices
7. **D-10** Rates per chemist · **HA-04** Claim hospital listing
