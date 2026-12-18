# WhatsApp bot → application entry register

Owner MASTER DEVELOPMENT INSTRUCTION (14 Dec 2026), item 8. The live Meta bot (+91 78424 49808, `smooth-responder`) is changed
**only by the designated bot session**. Other sessions send it their verified entry links. One keyword → one application
entry, no intermediate menus, unrelated services untouched. Not the legacy QR bot.

Guard: `whatsapp/smooth-responder-v36/entry_register_test.ts` fails if a sample word below is claimed by two
applications (or by none). Add a row here and a sample there when an entry is added.

Live = what bot v131-r2 (loader v193) does today. v133 = PR #837, built and tested, **not deployed**.

| Application | Keywords (whole message, any case) | Opens | Live (v131-r2) | v133 |
|---|---|---|---|---|
| Bharose Pharma | CHEMIST, chemist, pharmacy, medical shop, కెమిస్ట్, మెడికల్ షాప్; 💊 Hi row | https://sridhar-2222.github.io/Medical-Store-Final-Complete/app/ | Rx Desk (old Chemist AI) | **Pharma button** |
| Bharose Pharma · Stock | STOCK, స్టాక్ | …/app/?open=stock | general menu | **button** |
| Bharose Pharma · Billing | BILLING, బిల్లింగ్ | …/app/?open=billing | general menu | **button** |
| Rx Desk (rollback for CHEMIST) | RX, RX DESK, RXDESK | rx-fingertip.lovable.app/rx-desk (one-time /go link for shop members) | yes | yes |
| Bharose Health Jobs | BHAROSE HEALTH JOBS, BHAROSE JOBS, HCJOBS, 🏥 Hi row, job names (nurse, pharmacist …) | https://karimnagar-health-connect.lovable.app/jobs | old app link | Bharose Health Jobs (one-tap sign-in OFF) |
| Health Jobs card in chat | HEALTH JOBS, RESUME | chat flow (job card), then the site | yes | yes |
| Temple | TEMPLE, గుడి, darshan …; 🛕 Hi row | rx-fingertip.lovable.app/temple/space | yes | unchanged (Temple lane) |
| Daily work / jobs / hiring / business / SOS | see `router.ts` ROLE_ROUTES | chat flows | yes | unchanged |
| Auto | AUTO, ఆటో … | chat flow | yes | unchanged |

Rules kept by v133:
- Navigation buttons only for Pharma: no medicine, stock, bill or patient data in WhatsApp.
- A keyword is not taken while that number's other step is waiting for an answer (e.g. "billing" as a job title).
- Old entries do not compete: CHEMIST no longer opens Rx Desk. Rx Desk stays reachable by its own name and is the
  one-line rollback (`chemai.ts` `CHEMIST_OPENS = "rxdesk"`).
- QR codes (Pharma session, Medical-Store-Final-Complete `docs/qr/`): `wa.me/917842449808?text=CHEMIST|STOCK|BILLING`
  and the direct links above. Decoded and checked 14 Dec. They work as intended only once v133 is live.
