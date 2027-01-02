# Chemist, distributor and customer: benefits checklist (17 Dec 2026)

What each role should get from the Chemist app (Rx Fingertip Care), and where it stands in the live code.
This is a **status sheet**, not an approval record: approvals stay in `docs/requirements/APPROVED.md`.

**Sources:** issue #681 (Bharose Pharma, owner 7 Dec 2026), the participant registry
`docs/architecture/registry/roles.csv` (PH-1, PH-3, PH-4), `docs/PLAN-5-APPS.md` (25 Nov 2026), and the one-loop
decision on issue #682 (owner 7 Dec 2026, "Agree — one loop first").

**Status words:** LIVE = open to real users on the live site. TESTERS = built, but only test accounts can open it
(`TESTER_SECTIONS` in `src/lib/bot-only.ts`). PARTLY = some of it is built. MISSING = no code yet.
FROZEN = the owner froze new building until the one loop reaches about 50 customers a week (issue #682).

**Live numbers (read-only check, 17 Dec 2026):** 9 customers have joined a shop (2 at Mega); 2 customer requests ever,
the last on 22 Nov, none answered; 0 requests in the last 7 days. Distributor stock shared once (4 Nov). Phone alerts
switched on: 1 person; nobody at Mega.

## Chemist (PH-1, #681 "Chemist first")

| Benefit | Status | Where |
| --- | --- | --- |
| Customers join my shop by code / QR poster | LIVE | `/shop-poster`, `/join/<code>` |
| Customer asks "Is it available?"; I answer Available / Can arrange / Not available with price and collect time | LIVE | `/patient-orders` (respond_preorder) |
| **My phone rings when a customer asks** | **NEW in this PR** (was MISSING) | `notifyPreorderShop`, `/api/push-preorder-new` |
| "This week: N asked" count on Rx Desk | LIVE | `/rx-desk` Patient Connect tile |
| Monthly refills, patient register | LIVE (Rx Desk) | `/patient-register`, `/patient-orders` |
| Recorded voice from the customer | PARTLY | voice list on `/my-shops` turns speech into lines; no recorded voice kept |
| Delivery to the customer | MISSING | (#681 lists it) |
| Special-category drug records (H1 / X / NDPS help) | PARTLY | `/special-drugs`; no claim of legal compliance (#681) |
| Send orders and shortages to my distributor | TESTERS for distributor side | `/orders?task=new`, `/shortages` |
| Bill status with the distributor (received, paid, returns, disputes) | PARTLY | `/orders?task=dues`, `/orders?task=returns` |
| Four quadrants: Sales, Inventory, Accounting, Tools | LIVE | `/rx-desk`, `src/lib/chemist-quadrants.ts` |
| Find medicines across shops, sell eligible stock | MISSING / FROZEN | Stage 1.3 needs a legal check first (#682) |

## Customer (PH-4, #681 "Bharose Store patient app")

| Benefit | Status | Where |
| --- | --- | --- |
| Free; join my own chemist with a code, leave any time | LIVE | `/join`, `/my-shops` |
| Ask my chemist "Is it available?" by typing, speaking or a prescription photo (my consent, 3 days) | LIVE | `/my-shops` |
| See the answer, price and collect time; cancel | LIVE | `/my-shops` |
| Phone alert when the shop answers | LIVE, but only for phones with alerts on; the switch is on `/medicine-times` (testers only); `/push-setup` is only the owner's key page | `notifyPreorderPatient` |
| Medicine reminders, my health records, caregivers | TESTERS | `/medicine-times`, `/my-health`, `/my-records` |
| Nothing medicine-related in WhatsApp | LIVE (rule 00) | bot sends only the `/my-shops` link |
| Find pharmacies, doctors, labs; compare prices; delivery; night pharmacy | MISSING / FROZEN | #681 Store list |

## Distributor (PH-3, #681 "Distributor")

| Benefit | Status | Where |
| --- | --- | --- |
| Linked chemists send me orders; I answer; phone alerts both ways | TESTERS | `/orders`, `notifyTradeOrder` |
| Share my stock with linked chemists (hidden / yes-no / quantity) | TESTERS | `distributor_stock_sharing` |
| Invite a chemist with a code | TESTERS | `trade_invites` |
| Returns, credit notes, dues | PARTLY (TESTERS) | `/orders?task=returns`, `?task=dues` |
| Distributor home | TESTERS | `/distributor` (redirect), `/orders-transport` |
| Private rates and schemes per chemist, catalogue import, delivery, ledger, staff | MISSING / FROZEN | #681 distributor list |

**Freeze:** new distributor building is frozen by the owner's 7 Dec decision until about 50 customers use the one loop
each week. Today the number is 0. Opening the existing distributor screens to real users, or building more, needs the
owner to lift the freeze first.

**Separate app:** the daily distributor stock list for chemists went live on 14 Dec 2026 in the other Pharma app
(repo Medical-Store-Final-Complete, its own database). It is not in this app.
