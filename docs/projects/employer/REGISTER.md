# సిబ్బంది కావాలి — Employer — page and feature tree (PLANNING ONLY, proposal v0, 9 Dec 2026)
Specification for a future project, **not** authorisation to build, deploy or divert the Temple Circles work (supervisor 7541806887). Data file: `docs/projects/data/employer.txt`; this table is generated from it. Existing/partial = found in the repo (roadmap.ts statuses, routes) — **none is live-verified**. Proposed items are not approved. The owner prunes before launch (tier column). Shared rules: `../SAFEGUARDS.md`.

Each row is one button/page with its child and terminal operation in the label; Benefit = what the person gets; Source/dependency/safeguard = where it exists or what it needs.

| ID | Page / button → terminal operation | Status | Benefit | Source / dependency / safeguard | Tier |
|---|---|---|---|---|---|
| E0 | సిబ్బంది కావాలి — opening (/jobzone/employer; Rx names on page: "పనివారు కావాలి") | partial P | one place to hire | routes jobzone_.employer; title differs from owner name | C |
| **E1** | **Employer types** | | | | |
| E1.1 | Choose category: business, hospital, pharmacy, hotel, household, organisation, agriculture, skilled service | missing M | right fields and wording per type | no category field found | C |
| E1.2 | Employer verification (business name, shop photo, optional GST) | missing M | trust for seekers | safeguard; GST page exists in Vault | C |
| **E2** | **Create vacancy** | | | | |
| E2.1 | Regular job (role, place, pay) by voice or typing | exists E | post in minutes | /jobzone/post, lib/job-post.ts, WhatsApp POST JOB; roadmap B1.1 | C |
| E2.2 | Part-time vacancy (hours, days, pay) | missing M | flexible hiring | roadmap B1.2 build | C |
| E2.3 | Emergency / urgent vacancy with alert | missing M | fill within 24 h | roadmap B1.3 build; alerts need consented channel | L |
| E2.4 | AI-written job description (draft, employer edits) | missing M | better ads | free Google chain pattern exists (callBestFree); draft only; no invented pay | L |
| E2.5 | Preview then publish | partial P | avoid mistakes | read-back exists in voice flows; job form unverified | C |
| E2.6 | Referral job (₹ per customer) | missing M | growth | roadmap B1.4 build; no payment custody; X | X |
| **E3** | **Applications** | | | | |
| E3.1 | Applicants by code (no names/numbers) | exists E | privacy | roadmap B2.1 | C |
| E3.2 | Shortlist → seeker consent → number released | exists E | consent-based contact | roadmap B2.2 | C |
| E3.3 | Interview scheduling and message | missing M | organise | none found | L |
| E3.4 | Select / hire (names + numbers after both confirm) | missing M | closure | roadmap B2.3 build | C |
| E3.5 | Close, reopen vacancy | partial P | manage posts | close exists (roadmap B3.1); reopen missing | C |
| E3.6 | History of past vacancies | partial P | reuse ad | closed list exists (B3.2) | L |
| **E4** | **Emergency staffing** | | | | |
| E4.1 | Shift staffing / replacement request | missing M | cover absences | none found; hospital desk has its own staff rules | L |
| E4.2 | Pool of workers who opted in for urgent calls | missing M | speed | needs worker consent flag | L |
| **E5** | **Own staff tools (phone-only notebooks)** | | | | |
| E5.1 | My staff | exists E | simple records | /jobzone/staff | L |
| E5.2 | Attendance | exists E | records | /jobzone/attendance | L |
| E5.3 | Salary calculations | exists E | payroll help (no payment) | /jobzone/salary | L |
| **E6** | **Circles and company zone** | | | | |
| E6.1 | Employer circles | partial P | network | /circles generic | L |
| E6.2 | Exhibition stall at job mela | missing M | visibility | roadmap B4.1 build | X |
| E6.3 | Announcements (training, help) | partial P | brand | roadmap B4.2 part; /learn-teach | L |
| **E7** | **Safeguards** | | | | |
| E7.1 | No fee to apply; report fake vacancy; employer rating? (proposal) | missing M | fraud prevention | rating needs moderation design | C |
| E7.2 | Pharmacy staffing: jobs only, no medicine words in WhatsApp | partial P | WhatsApp medicine rule | HARD RULE in AGENTS.md; check job texts | C |
| E7.3 | Licensing notes for hospital/pharmacy roles (registration number is employer's claim, unverified) | missing M | honesty | do not claim verification | C |

## Counts
Rows: 26 · exists (found in source/roadmap): **6** · partial: **7** · missing / proposed: **13** · live verified: **0**.
Tiers: core (keep for launch): **13** · later: **11** · pruning candidate: **2**

## Pruning candidates for the owner
- E2.6 Referral job (₹ per customer)
- E6.2 Exhibition stall at job mela

## Reconcile notes
- Source of existing items: `src/lib/roadmap.ts` (door A/B/C, 42 pages), Job Zone routes (`jobzone*`), `/work/*`, `/p/$word` match pages, `/circles`, Business app (`business-app`, catalog, orders, khata, vaults).
- Owner names vs code names: ఉద్యోగం కావాలి / సిబ్బంది కావాలి / వ్యాపారం vs page titles ఉద్యోగాలు / పనివారు కావాలి / Business — rename decision pending.
- Jobs only; no medicine words in WhatsApp texts (HARD RULE).
