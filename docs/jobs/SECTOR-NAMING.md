# Bharose Jobs — one jobs app, many industries (naming plan)

Status: **AGREED by the owner, 13 Dec 2026 (all 3 decisions below).** No code, bot text or data renamed yet; each build slice goes as its own PLAN.
Owner, 13 Dec 2026: "we have to make it part of the universal jobs entity. Tomorrow we want to create another job
profile for other industry. Suppose hotel, it will be difficult to distinguish… plan a name so that in future we can
edit and add more."

## 1. One family name, one industry word
**Bharose Jobs · <Industry>**  — Telugu **భరోసే ఉద్యోగాలు · <పరిశ్రమ>**

| Layer | Name | Example |
|---|---|---|
| Family (the universal jobs entity) | Bharose Jobs / భరోసే ఉద్యోగాలు | the "Jobs" door in the bot and app |
| Industry desk | Bharose Jobs · Health / భరోసే ఉద్యోగాలు · ఆరోగ్యం | today's BharoSearch Health Jobs |
| Place (optional, shown small) | Karimnagar / కరీంనగర్ | "Bharose Jobs · Health — Karimnagar" |
| Role inside an industry | the job title | Staff nurse, Pharmacist, Cook, Waiter |

The industry is a **setting**, not a new app name. Adding "Hotel" tomorrow = adding one row to the list below.
The place is a setting too, so Health in Warangal is the same desk with another place.

## 2. The industry list (editable; one row per industry)
Each row has a fixed short **code** (never changes, used in data and links) and names that can be edited any time.

| code | English | Telugu | Emoji | Status |
|---|---|---|---|---|
| `health` | Health | ఆరోగ్యం (ఆసుపత్రి ఉద్యోగాలు) | 🏥 | LIVE web app (Karimnagar Health Connect) |
| `hotel` | Hotel & food | హోటల్ & ఆహారం (owner OK 13 Dec: both words in Telugu) | 🍽️ | next (owner's example) |
| `office` | Qualified / office | చదువుతో ఉద్యోగాలు | 🎓 | bot menu only |
| `skilled` | Skilled trades | నైపుణ్య పనులు | 🔧 | bot menu only |
| `drive` | Driving & delivery | డ్రైవింగ్ & డెలివరీ | 🚗 | bot menu only |
| `daily` | Daily work & home help | కూలి / ఇంటి పని | 💪 | bot Daily Work (pani) |
| `craft` | Traditional crafts | వృత్తి పని | 🪔 | bot menu only |
| `arts` | Arts & creative | కళలు | 🎨 | bot menu only |
| `sports` | Sports & fitness | క్రీడలు & ఫిట్‌నెస్ | ⚽ | bot menu only |

The first 8 non-hotel rows are the groups the bot already shows (jobcats.ts), so nothing a user knows changes.
Hotel is new: today hotel jobs sit under skilled/daily work.

## 3. Where the code shows up (so industries never get mixed)
| Place | Pattern | Health | Hotel |
|---|---|---|---|
| WhatsApp word | `<INDUSTRY> JOBS` | HEALTH JOBS | HOTEL JOBS |
| Web link | `/jobs/<code>` | /jobs/health | /jobs/hotel |
| Job number | `<2 letters>-<n>` | HL-12 | HT-7 |
| Member card | `<2 letters>-<role>-<name>` | HL-PA-SHR | HT-CK-RAV |
| Data | every job, member and application row carries `sector = '<code>'` | `health` | `hotel` |

Two letters: HL health, HT hotel, OF office, SK skilled, DR drive, DW daily, CR craft, AR arts, SP sports.
Old numbers (JB-1, PA-SHR) keep working; new ones get the industry letters.

## 4. The app
- One jobs app, the **BharoSearch Health Jobs design as the template** (owner: "good as it is"): ఉద్యోగం కావాలి /
  సిబ్బంది కావాలి cards, "I am ready now", urgent shifts, member card, join form.
- The header reads **Bharose Jobs** with the industry under it (e.g. "ఆరోగ్యం · కరీంనగర్"). The word "BharoSearch"
  is replaced because NAMING.md fixes the family name as Bharose — *owner to confirm*.
- Each industry brings its own role list (27 health roles today; hotel would be cook, waiter, cleaner, manager…)
  and its own colour accent; everything else is shared.

## 5. Owner decisions needed
1. ~~Family name~~ DECIDED 13 Dec (owner: "Yes, use Bharose Jobs in the header"): **Bharose Jobs · <Industry>**; the header says "Bharose Jobs" instead of "BharoSearch".
2. ~~Hotel's Telugu name~~ DECIDED 13 Dec (owner: "Keep hotel in Telugu. Hotel and food both in Telugu."): **హోటల్ & ఆహారం**.
3. ~~Build route~~ DECIDED 13 Dec (owner: "Shared app. Health jobs app should be shared apps, standalone."):
   the standalone Health Connect app (Lovable 7fdd0872) grows into the one shared jobs app for every industry.
   It stays its own app, separate from the main Rx Fingertip app; /jobzone in the main app is not the base.

After the OK: rename text only (no data loss), add the `sector` setting, then Hotel as the second desk — each as its
own PLAN on #743 with tests, and deploy/publish only on the owner's approval.
