# Paused library: old app parts kept, not in use (6 Dec 2026)

Owner instruction: parts of the old apps that the new Chemist AI / Hospital AI / File Bank plan does not use are paused and kept in the library, not deleted.

How "paused" works: `BOT_ONLY = true` in `src/lib/bot-only.ts`. A page that is not on the open list shows the "This page is not open now" screen. The code, tables and Edge Functions stay in the repo and the database. No file was moved or deleted.

To bring any of them back: add its path to `KEPT_SECTIONS` (or `KEPT_PATHS`) in `src/lib/bot-only.ts`. To bring all back: set `BOT_ONLY = false`. Nothing else changes.

## Paused now (top-level route files, 32)
stock.checklist, stock.status, stock.index, roles.$role, shop.index, shop.$word, p.index, p.$word, join.$code, orders-transport, distributor, transport, apps, demo.index, demo.$role, seva, ananda, vault-save, directory, learn, diet-plan, jobs.$group, patient, dashboards.index, dashboards.$role, about, hospital, feature-checks, doctor, doctors, chemist, index (home redirect).

Several of these (distributor, shop, patient, doctor, hospital) hold working code the new plan may reuse; they are only hidden.

## Open now (55 route files)
Legal and sign-in: privacy, pages-privacy, terms, contact, delete-account, auth, reset-password.
New plan: chemist-home, hospital-home, vault (File Bank), talk.$biz, work, resume-edit, go.$code.
Kept earlier by owner: jobzone (+ staff, salary, attendance, post, jobs, seeker, skills, games, earnings), circle, circles, screens, life, family, personal, kids, learn-teach, temple, driver, passenger.
Rx Desk screens open through `RX_DESK_OPEN = true` (sub-folder routes, not counted above).

## Not decided by the owner yet (listed, nothing changed)
- jobzone, driver, passenger, temple, kids, life, family, personal, learn-teach: open today because they were opened earlier; say which to pause.
