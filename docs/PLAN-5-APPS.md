# Plan: five apps, nothing else on screen (owner, 25 Nov 2026)

Owner's words: "We'll scrap other apps which are unnecessarily lying in the screen. We'll come out of confusion."
One sign-in, one database, one codebase. Hide, never delete (code stays in GitHub; routes may stay reachable by direct link).

## The five apps

1. **Business app (universal)** — any vendor (sarees, kirana, tailor, matching centre…).
   Catalogue (BharoSearch shop, /shop), customers, bills/khata, orders. Owner hands a **Customer Vault** to each customer
   (existing biz-vaults: open by phone, invite, claim code).
2. **Customer Vault** — belongs to the customer: storage, accounts (khata view), display of the shop's items, information box.
   Same vault whichever shop gave it (existing /vault, /vault/shops, /vault/saved).
3. **Rx Fingertip Care** — hospitals, clinics/doctors, pharmacies. Same Business-app core PLUS: emergency services,
   specialities, doctors, patient register, hospital desk, announcements. Medicines only inside the app, never WhatsApp.
4. **Patient Vault** — Customer Vault PLUS health: records, medicine reminders, sugar/BP, appointments, emergency 108,
   health information, caregivers. Handed to patients by hospitals/pharmacies (existing /my-health, /my-records, /companion…).
5. **Utility apps** — (a) Orders & shortage list (chemist ↔ distributor), (b) Transport (/transport).

Later: Hotel/restaurant app (keep out of screens for now).

## Steps (each = one PR, owner says "merge and publish")

1. **One home.** "/" shows exactly five big tiles (Business, Customer Vault, Rx Fingertip Care, Patient Vault, Orders & Transport)
   + Sign in. Light teal, big taps, voice mic stays. Signed-in people go to their own app.
2. **Hide extras from menus and homes:** /apps list, vertical links /chemist /distributor /doctor /hospital /patient
   (redirect to the right one of the five), /demo and /roles pages, duplicate vault doors, footer "other app links".
   Keep routes working for old links.
3. **Business app = shop catalogue + vault handover.** Put /shop catalogue, customers (bs_customers), "Give a vault" and
   khata inside /business-app tiles. One install manifest per app (Business, Vault, Care, Patient, Transport).
4. **Rx Fingertip Care home** = Business core tiles + Emergency, Specialities, Patient register, Hospital desk,
   Announcements, "Give a patient vault".
5. **Patient Vault** = Customer Vault screens + health tiles; hospital/pharmacy hand-over uses the same vault flow.
6. **Orders & Transport** = shortage list + distributor orders + transport, one app.
7. Update AGENTS.md / HANDOVER.md, remove dead links, test every tile opens a real screen (bun test on route list).

## Rules (unchanged)
- Light colours, big buttons, voice, 1–2 taps; no extra text.
- No database change, merge, publish or delete without owner's written OK. Dry-run every migration.
- Never medicines in WhatsApp. Never secrets in chat or GitHub.
