# Rx Fingertip — clip tracker (all six roles)

One row = one small job a user does. Work a clip with the cycle in `docs/HANDOVER.md` (diagnose -> fix -> test -> merge ->
owner publishes -> verify -> log), then change its status here in the same commit.
Statuses: **Built** (merged, needs phone test) · **Exists** (older screen, to diagnose and simplify) · **Partial** · **Not built** ·
**Blocked** · **Done** (verified live). Statuses below are from code reading on 13 Nov 2026, not from live tests.
Screen rule (owner, 12 Nov): buttons only, benefit-named labels, no instruction text, flash messages.

## Current acceptance checkpoint — 14 Nov 2026
- All 81 IDs have a clickable index at /feature-checks after this branch is published; /apps links to it.
- Shared voice helper: optional Ask for help, speech or typing, live-state answers on capture screens, confirmed visible actions. Implementation tested in CI; Android microphone/Telugu speech and authenticated workflows remain unverified.
- Published browser check: /chemist, /distributor, /patient, /doctor, /hospital and /vault load. New upload buttons were not visible. /purchase-invoice and /photo-pilot redirect to sign-in; private work was not exercised.
- No clip is promoted to Done based only on source edits, CI, or a landing page loading. Original statuses below remain the dated baseline.

## Role definitions
| Role | Who | The one thing they come for |
| --- | --- | --- |
| Chemist | Retail pharmacy owner and staff | Medicines on the shelf: order shortages, know the stock |
| Distributor | Stockist supplying chemists | Receive orders, supply, bill, collect |
| Patient | Person buying medicines / keeping health papers | Get medicines from their chemist; keep records |
| Doctor | Clinic doctor | Be found, inform patients, guide them |
| Hospital | Hospital admin and department staff | Run the desk: tokens, tests, wards, follow-ups |
| Owner/Admin | Platform owner (Sri Vasudeva Medical Agencies) | See everything works; control access |

## Trade loop — lead: Claude (ChatGPT tests)
### Chemist (ids from ChatGPT's list)
| Id | Clip | Where | Status |
| --- | --- | --- | --- |
| C01 | Sign in / register pharmacy | /auth, /welcome | Blocked (sign-in emails) |
| C02 | Home with big buttons | /simple | Built |
| C03 | Add / find my patient | /patient-register | Exists |
| C04 | Find a medicine | MedicineSearch | Exists |
| C05 | Take stock photos | /photo-pilot | Built |
| C06 | Read name, batch, expiry, MRP | label-reader, ML Kit | Built |
| C07 | Compare weekly stock photos | — | Not built |
| C08 | Expiry and slow-stock alerts | /stock-review, /stock-records | Partial |
| C09 | Upload purchase bill | /purchase-invoice, /gst-purchase | Exists |
| C10 | Read and check bill details | /api/vault-bill-read | Exists |
| C11 | Shortage list from a photo | /simple | Built |
| C12 | Send order to distributor | /simple | Built |
| C13 | See confirmed / not available | /simple My orders | Built |
| C14 | Receive distributor bill and goods | /orders | Exists |
| C15 | Purchase history and dues | /orders ledger | Exists |
| C16 | Customer reminders | bulk-reminder | Partial |
| C17 | Counter calculator / voice | Say it (voice only) | Partial |
| C18 | Reports (stock book, stock report) | /stock-book, /stock-report | Exists |
| C19 | Confirm read stock into records | /photo-check | Exists (Claude's next clip) |
| C20 | Staff: add, roles | /pharmacy Staff | Exists |

### Distributor
| Id | Clip | Where | Status |
| --- | --- | --- | --- |
| D01 | Sign in / register distributor | /auth, /welcome | Blocked (sign-in emails) |
| D02 | My code: link a chemist | /simple | Built |
| D03 | See new orders with the paper photo | /simple | Built |
| D04 | Supply / part / not available, confirm | /simple | Built |
| D05 | Upload stock list (Excel/CSV) | /stock-import | Exists |
| D06 | Choose what chemists see of my stock | /orders Partners | Exists |
| D07 | Set rates and make the bill | /orders fulfilment | Exists |
| D08 | Upload bill file | /orders | Exists |
| D09 | Record payment; dues per chemist | /orders ledger | Exists |
| D10 | Accept / refuse returns | /orders returns | Exists |
| D11 | Reports | /business-analytics | Exists (file-based only) |
| D12 | Staff | /pharmacy Staff | Exists |

### Business vault (with Trade)
| Id | Clip | Where | Status |
| --- | --- | --- | --- |
| V01 | Business profile, join code, customers | /business-app | Exists |
| V02 | Orders and quotes | /business-app | Exists |
| V03 | Bills, khata, suppliers | khata-space | Exists (never walked through) |
| V04 | GST invoice, purchase bill, GST books | /gst-invoice, /gst-purchase, /gst-books | Exists |

## Care loop — lead: ChatGPT/Codex (Claude tests)
### Patient
| Id | Clip | Where | Status |
| --- | --- | --- | --- |
| P01 | Sign in | /auth | Blocked (sign-in emails) |
| P02 | Home with big buttons | /my-health | Exists |
| P03 | Join my chemist (code / QR) | /my-shops, /join/$code | Exists |
| P04 | Order medicines from my chemist | /my-shops, /patient-orders | Exists |
| P05 | My medicines and refill card | /my-medicines | Exists |
| P06 | Save a prescription / report | /my-records | Exists |
| P07 | Share a record with my chemist | /my-records | Exists |
| P08 | Find a doctor | /doctors | Exists (needs listings) |
| P09 | Hospitals, labs, emergency numbers | /directory | Exists (needs listings) |
| P10 | Health check (vitals, sleep, diet) | /my-records, /diet-plan | Exists |
| P11 | Refill reminders | — | Not built |
| P12 | Customer vault: saved links, imports | /vault, /vault/saved | Exists |
Meeting point with Trade: P04 sends; the chemist's inbox (/patient-orders) is the Trade lead's.

### Doctor
| Id | Clip | Where | Status |
| --- | --- | --- | --- |
| R01 | Sign in / set up clinic | /auth, /welcome | Blocked (sign-in emails) |
| R02 | My profile patients can find | /doctors editor | Exists |
| R03 | Announce (camp, timings) | /announcements | Exists |
| R04 | Patient register | /patient-register | Exists |
| R05 | Diet plan for a patient | /diet-plan | Exists |
| R06 | Answer patient questions | care inquiries | Partial |
| R07 | Referrals | — | Not built |
| R08 | Videos for patients | /learn | Exists (no content) |

### Hospital
| Id | Clip | Where | Status |
| --- | --- | --- | --- |
| H01 | Sign in / set up hospital | /auth, /welcome | Blocked (sign-in emails) |
| H02 | Hospital profile | /doctors editor | Exists |
| H03 | Departments and staff | /hospital-desk | Exists |
| H04 | OP / emergency token and consultation | /hospital-desk | Exists |
| H05 | Lab, radiology, pharmacy worklists | /hospital-desk | Exists |
| H06 | Admit, ward notes, discharge | /hospital-desk | Exists |
| H07 | Follow-up reminders | /hospital-desk | Exists |
| H08 | Announcements | /announcements | Exists |
| H09 | Accounts | /business-analytics | Exists (file-based only) |
| H10 | Videos | /learn | Exists (no content) |

## Owner/Admin — joint (ChatGPT drafts screens; Claude does database and security)
| Id | Clip | Where | Status |
| --- | --- | --- | --- |
| O01 | Switch between all modules | OwnerModuleSwitch | Exists |
| O02 | See all shops and users | — | Not built |
| O03 | Review photo captures | /photo-review | Exists |
| O04 | Paid AI reader limits per shop | /photo-review panel | Exists |
| O05 | Directory: add / verify doctors, hospitals, labs | /directory-admin | Exists (no editors assigned) |
| O06 | Activity / audit view | audit_logs (no screen) | Not built |
| O07 | Security: fix advisor warnings, leaked-password check, 2-step on accounts | Supabase | Partial |
| O08 | Backups of the database | — | Not built |
| O09 | Play Store release | android-shell | Blocked (signing key) |
| O10 | Own domain and hosting | docs/hosting/CLOUDFLARE.md | Prepared |

## Foundation — Claude
| Id | Clip | Status |
| --- | --- | --- |
| F01 | Sign-in codes by email (Brevo, rxfinger.com DNS, Supabase SMTP, code in template) | Blocked on owner |
| F02 | Android app: ML Kit proof on a phone | Built |
| F03 | Android app: resend photos in background | Not built |
| F04 | Android app: order notifications | Not built |
| F05 | Paperclip: RXF-1 recovery, Claude agent on the VPS | Blocked (needs owner's browser) |

Totals: 76 clips — Trade 36 (Claude), Care 30 (ChatGPT), Owner/Admin 10 (joint), plus Foundation 5 (Claude).
