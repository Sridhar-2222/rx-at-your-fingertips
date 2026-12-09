# ఉద్యోగం కావాలి — Job Seeker — page and feature tree (PLANNING ONLY, proposal v0, 9 Dec 2026)
Specification for a future project, **not** authorisation to build, deploy or divert the Temple Circles work (supervisor 7541806887). Data file: `docs/projects/data/jobseeker.txt`; this table is generated from it. Existing/partial = found in the repo (roadmap.ts statuses, routes) — **none is live-verified**. Proposed items are not approved. The owner prunes before launch (tier column). Shared rules: `../SAFEGUARDS.md`.

Each row is one button/page with its child and terminal operation in the label; Benefit = what the person gets; Source/dependency/safeguard = where it exists or what it needs.

| ID | Page / button → terminal operation | Status | Benefit | Source / dependency / safeguard | Tier |
|---|---|---|---|---|---|
| S0 | ఉద్యోగం కావాలి — opening (two doors with employer, /jobzone → /jobzone/seeker) | exists E | one place to start | routes jobzone, jobzone_.seeker; roadmap door A | C |
| **S1** | **Find work** | | | | |
| S1.1 | Nearby / regular jobs list (filter by place, my skills) | exists E | see real openings | /jobzone/jobs, hj_web_open_jobs (no employer numbers); roadmap A1.1 | C |
| S1.2 | Job detail → Apply (APPLY JB-n in WhatsApp chat) | partial P | apply without typing forms | apply is in the chat; jobs only, never medicines | C |
| S1.3 | Local daily-wage / temporary work | missing M | income for casual workers | roadmap A1.3 build; safeguard: no advance fees | C |
| S1.4 | Part-time (evening/weekend) | missing M | students, homemakers | roadmap A1.2 build | C |
| S1.5 | Urgent work within 24 hours + opt-in alert | missing M | quick income | roadmap A1.3 build; alert needs consented channel (web push or chat) | L |
| S1.6 | Full-time jobs by category (hospital, pharmacy, hotel, shop, household, agriculture, skilled service) | missing M | find the right trade | needs employer category field (E2) | C |
| S1.7 | Save a job / share a job | missing M | come back later | none found | L |
| S1.8 | Search jobs by voice (Telugu) | missing M | low-literacy access | voice helper exists elsewhere; needs reuse | L |
| **S2** | **Profile and resume** | | | | |
| S2.1 | Resume view/edit (name, work, education, experience, place) | exists E | employers see a profile | /work/me?p=A2.1; mx card extras | C |
| S2.2 | Photo and certificate | partial P | trust | mx card extras; WhatsApp upload today | C |
| S2.3 | My code (HJ-…) instead of name until shortlisted | exists E | privacy | roadmap A2.3 | C |
| S2.4 | Skills (kept on phone) | exists E | better matches | /jobzone/skills; phone-only | C |
| S2.5 | Availability (days/hours, can start when) | missing M | part-time and shift matching | none found | C |
| S2.6 | Resume in Telugu by voice ("my words") | partial P | easy resume | mx "my words" by voice | L |
| S2.7 | Download/share resume PDF | missing M | apply outside the app | none found | X |
| **S3** | **Get ready** | | | | |
| S3.1 | Telugu AI interview practice (mock) | exists E | confidence | roadmap A3.1 ok (questions + score, typed/spoken) | C |
| S3.2 | Training lessons → ready badge | missing M | employability | roadmap A3.2 build | L |
| S3.3 | Learn & Teach (classes, teachers) | exists E | skills | /learn-teach | C |
| S3.4 | Games (quizzes, no money) | exists E | engagement | /jobzone/games | X |
| **S4** | **My applications** | | | | |
| S4.1 | Applied list with status | exists E | know where I stand | roadmap A4.1 | C |
| S4.2 | Shortlisted → share my number? yes / no | exists E | consent-based contact | roadmap A4.2 | C |
| S4.3 | Hired (both confirm → names and numbers) | missing M | closure | roadmap A4.3 build | C |
| S4.4 | Interview time, reminder | missing M | attend on time | none found | L |
| S4.5 | Withdraw application / report a bad job | missing M | safety | needs report flow (reuse group report pattern) | C |
| **S5** | **Income and referrals** | | | | |
| S5.1 | My earnings notebook (phone only) | exists E | track income | /jobzone/earnings | L |
| S5.2 | Referral work (bring a customer, earn) | missing M | extra income | roadmap A1.4 build; no guaranteed earnings, no payment custody; payout outside the app | X |
| S5.3 | Refer a friend (invite from own phone) | partial P | growth | seeker page invite exists | L |
| **S6** | **Circles and community** | | | | |
| S6.1 | My circles / new circle / chat | exists E | peer support | /circles (circle.tsx) | C |
| S6.2 | Job mela and spotlight posters | missing M | visibility | roadmap A5.3 build | L |
| **S7** | **Assistance** | | | | |
| S7.1 | Help / ask for assistance (human) | partial P | stuck users | support exists in Temple space only; need Jobs help | C |
| S7.2 | Language Telugu/English | partial P | access | useLang shell | C |
| **S8** | **Safeguards** | | | | |
| S8.1 | Scam warning (no fee for job, no OTP sharing) | partial P | fraud prevention | gr_text_problem rejects fee-for-job words in groups; add job-screen notice | C |
| S8.2 | Report employer / block | missing M | safety | none found | C |

## Counts
Rows: 34 · exists (found in source/roadmap): **12** · partial: **7** · missing / proposed: **15** · live verified: **0**.
Tiers: core (keep for launch): **22** · later: **9** · pruning candidate: **3**

## Pruning candidates for the owner
- S2.7 Download/share resume PDF
- S3.4 Games (quizzes, no money)
- S5.2 Referral work (bring a customer, earn)

## Reconcile notes
- Source of existing items: `src/lib/roadmap.ts` (door A/B/C, 42 pages), Job Zone routes (`jobzone*`), `/work/*`, `/p/$word` match pages, `/circles`, Business app (`business-app`, catalog, orders, khata, vaults).
- Owner names vs code names: ఉద్యోగం కావాలి / సిబ్బంది కావాలి / వ్యాపారం vs page titles ఉద్యోగాలు / పనివారు కావాలి / Business — rename decision pending.
- Jobs only; no medicine words in WhatsApp texts (HARD RULE).
