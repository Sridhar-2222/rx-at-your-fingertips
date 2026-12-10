# వ్యాపారం — Business — page and feature tree (PLANNING ONLY, proposal v0, 9 Dec 2026)
Specification for a future project, **not** authorisation to build, deploy or divert the Temple Circles work (supervisor 7541806887). Data file: `docs/projects/data/business.txt`; this table is generated from it. Existing/partial = found in the repo (roadmap.ts statuses, routes) — **none is live-verified**. Proposed items are not approved. The owner prunes before launch (tier column). Shared rules: `../SAFEGUARDS.md`.

Each row is one button/page with its child and terminal operation in the label; Benefit = what the person gets; Source/dependency/safeguard = where it exists or what it needs.

| ID | Page / button → terminal operation | Status | Benefit | Source / dependency / safeguard | Tier |
|---|---|---|---|---|---|
| B0 | వ్యాపారం — opening (/business-app; roadmap door C) | exists E | one home for a seller | routes business-app; biz-home dashboard | C |
| **B1** | **Shop page** | | | | |
| B1.1 | Business profile (name, logo, area, tags, phone) | exists E | be found | biz-app set_business_profile | C |
| B1.2 | Catalogue / price list with photo, video, price | exists E | show products | biz-catalog (private bucket catalog-media; 500 items) | C |
| B1.3 | QR and share link (join code) | exists E | customers join | business_join_code, QR | C |
| B1.4 | Local promotion (spotlight, today's 10 businesses) | missing M | visibility | roadmap C5.1 build; no paid ads | L |
| B1.5 | Offers / festival discounts shown to joined customers | missing M | sales | none found; only offers the owner enters; no price promises by app | L |
| **B2** | **Customers and enquiries** | | | | |
| B2.1 | Customers list (joined with consent) | exists E | know customers | business_customers | C |
| B2.2 | Enquiry / service request inbox | partial P | answer questions | orders & quotes exist; free-text enquiry missing | C |
| B2.3 | Orders and quotes (request → quote → accept → ready) | exists E | sell | biz_orders (99k tests) | C |
| B2.4 | Customer vault (open by phone, invite) | exists E | keep papers | biz-vaults | L |
| B2.5 | Consent-based customer contact (only after link) | exists E | privacy | link_business consent | C |
| **B3** | **Money records** | | | | |
| B3.1 | Khata, bills, suppliers | exists E | records | khata-space; not browser-walked | C |
| B3.2 | GST invoice / purchase bills | exists E | compliance | vault pages | L |
| B3.3 | Coordinator revenue and transaction records (records only; payments happen outside) | missing M | transparency | no payment custody, no guaranteed earnings; ledger design needed | L |
| **B4** | **Growth** | | | | |
| B4.1 | Referral codes (customer brings customer) | missing M | word of mouth | RoadMap R07 'Not built'; records only | X |
| B4.2 | Sales promoters (people who bring orders; commission recorded, paid outside) | missing M | reach | needs legal review (commission, consent) | X |
| B4.3 | Analytics (orders per week, top items) | partial P | decisions | business-analytics (distributor/hospital, browser-only); not for small sellers | L |
| **B5** | **Support** | | | | |
| B5.1 | Business support / help desk | missing M | stuck sellers | none for business app | C |
| B5.2 | AI assistance (draft catalogue text, reply to a customer) | missing M | time saving | free chain; text only; no medicine/bill/payment text on WhatsApp | L |
| **B6** | **Staff and hiring** | | | | |
| B6.1 | Post a job / applicants (→ Employer project) | exists E | hire | roadmap C4 → B1/B2 | C |
| **B7** | **Circles** | | | | |
| B7.1 | Business circles / fest | partial P | network | roadmap C5.2 part, C5.3 build | L |
| **B8** | **Safeguards** | | | | |
| B8.1 | No payment custody, no guaranteed earnings, no medicine orders on WhatsApp | partial P | trust and law | WhatsApp rule in AGENTS.md; add visible notices | C |
| B8.2 | Report a business / block | missing M | safety | none found | C |
| B8.3 | Licensing notes (FSSAI, drug licence) shown as owner's claim, unverified | missing M | honesty | do not claim verification | C |

## Counts
Rows: 24 · exists (found in source/roadmap): **11** · partial: **4** · missing / proposed: **9** · live verified: **0**.
Tiers: core (keep for launch): **14** · later: **8** · pruning candidate: **2**

## Pruning candidates for the owner
- B4.1 Referral codes (customer brings customer)
- B4.2 Sales promoters (people who bring orders; commission recorded, paid outside)

## Reconcile notes
- Source of existing items: `src/lib/roadmap.ts` (door A/B/C, 42 pages), Job Zone routes (`jobzone*`), `/work/*`, `/p/$word` match pages, `/circles`, Business app (`business-app`, catalog, orders, khata, vaults).
- Owner names vs code names: ఉద్యోగం కావాలి / సిబ్బంది కావాలి / వ్యాపారం vs page titles ఉద్యోగాలు / పనివారు కావాలి / Business — rename decision pending.
- Jobs only; no medicine words in WhatsApp texts (HARD RULE).
