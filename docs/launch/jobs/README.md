# Bharosa AI Jobs — launch status (6 Dec 2026, 16:00 IST)

Owner job card "Priority 1: Bharosa Jobs AI — Complete and Launch". Statuses follow the owner's rule: **WORKING** only when it
was seen working on the live system; built-and-tested but never used live is **PENDING**.

## What is live right now (checked 6 Dec 2026)
- WhatsApp bot: smooth-responder **version 158 = bot v98** (loader CODE_ID `v98_b64`, sha `948ac68a…`), same as `main`.
- Site: rx-fingertip.lovable.app published after `db16c79` (#636); `/work` shows the two job doors (checked by fetching the live page).
- Database: last migration `20261206100105`; jobs migrations applied: hj_wa_resume, hj_wa_jobs, hj_web_open_jobs, circles_v2,
  circle_kinds, resume_edit, wa_pending_allow_mock.
- Live use so far: 15 WhatsApp contacts, 5 active in 3 days, **0 saved resumes, 0 applications**, 2 open jobs (both test posts).

## Feature status
| # | Feature | Status | Evidence / what is missing |
|---|---|---|---|
| 1 | Job seeker registration | PENDING | Bot HEALTH JOBS / RESUME (hjres.ts) in live v98, Deno tests pass. 0 resumes saved live: needs the two-phone test. |
| 2 | Employer registration | PENDING | No separate employer sign-up; the employer is the WhatsApp number that posts (firm name inside the post). |
| 3 | Digital job card + resume upload | PENDING | Job card (jobzone.ts), proof upload, EDIT RESUME page `/resume-edit` (#615, #616). Not yet used live. |
| 4a | Job posting | WORKING | 2 jobs created through POST JOB (28 Nov, 5 Dec) are in hj_wa_jobs and on the public list. |
| 4b | Job search (web list) | WORKING | `/jobzone/jobs` → hj_web_open_jobs, called as anon today: returns JB-1, JB-2, no employer numbers. |
| 4c | Applications | PENDING | APPLY JB-n in chat (wajobs.ts), tests pass; 0 applications live. |
| 5 | Nearby jobs | PENDING | Search by typed town only; no phone location. |
| 6 | Category-wise listings | PENDING | 8 groups × 8 jobs in the chat (jobcats.ts); web list has no category filter. |
| 7 | Mock interviews | PENDING | MOCK in live v98 (rules, no outside AI). Not tried on a phone. |
| 8 | Professional speech evaluation | PENDING | Ported from PR #611 into mock.ts (this PR, Deno 383 pass). Needs coordinator pack + deploy (v99). |
| 9 | Skill development / career guidance | PENDING | My skills (phone notebook) + Learn & Teach. Career guidance not built. |
| 10 | Employer–candidate connectivity | PENDING | Shortlist → seeker's YES → number shared; HIRE HJ-n ask-to-talk. Tests pass; not used live. |
| 11 | Job referral codes | PENDING | Not built (only an "Invite friends" share link). |
| 12 | Professional circles | PENDING | Circles v2 + kinds (#535, #608) live at `/circles` (email sign-in). Not tried with two people. |
| 13 | Work, sales promotion, business support | PENDING | Not built for jobs; tile hidden (planned) on `/work`. |
| 14 | Emergency staff recruitment | PENDING | Not built; tile hidden (planned). |
| 15 | Voice chatbot | PENDING | Voice notes are heard by Gemini in the bot (since v16). Not re-tested on v98 for job words. |
| 15b | Live location with consent | PENDING | Not built for jobs; tile hidden. |
| 16 | Feature request option | PENDING | Not built for jobs (exists only in Rx Desk for chemists). |
| — | STOP / consent | PENDING | STOP code + Deno tests (handler_test); 0 opt-outs live, so never exercised live. |
| — | Database permissions (jobs) | WORKING | RLS on all hj_* tables, no anon/authenticated table grants; only hj_web_open_jobs and the secret-link resume pair callable by visitors. |
| — | Android install option | PENDING | `android-jobs/` (com.rxfingertip.jobs, opens /work) + workflow android-jobs-apk.yml; APK built by GitHub after merge. |
| — | Two-phone journey test | BLOCKED | Needs the owner's two phones. |

Nothing FAILED in today's checks: bun 1609 pass, tsc clean, vite build OK, bot Deno 383 pass (jsr.io blocked here, so
`@std/assert` was replaced by a local stand-in with the same four helpers).

## Launch kit (this folder)
- Share link (WhatsApp, the front door): https://wa.me/917842449808?text=JOBS
- Web link: https://rx-fingertip.lovable.app/work
- `qr-whatsapp-jobs.png` / `.svg` (WhatsApp JOBS), `qr-web-work.png` (web) — both decoded back to the right links.
- `bharosa-jobs-poster.png` (1080 × 1350, Telugu + English, QR to WhatsApp JOBS); source `poster.html`.
- The poster names only things built in the live bot; it makes no promise about referral, location or emergency staffing.
