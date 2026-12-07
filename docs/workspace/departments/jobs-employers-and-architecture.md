# Department handover — Jobs, Employers and cross-department architecture

Session: Jobs / architecture session. Lane (approved lane map, owner 7 Dec 2026 19:51 IST): Jobs (door A) and Employers (door B) — seekers, employers, applications, resume, mock interview, roadmap v1 — and the shared records (APPROVED.md, register, registry, purpose sheets). Written 7 Dec 2026, ~20:00 IST, from the code on
main (fd04d98), the live database and the live bot. Status words: LIVE (in production, NOT phone-verified unless stated),
PARTIAL, COMING SOON (a row on screen with no work behind it), MISSING, CONFLICT. No feature here is WORKING yet: that
needs a full journey passed on a real phone (owner, 7 Dec 2026).

## 1. Purpose and participant roles

Purpose (approved, purpose sheets rev 2): a person gets real work and real earnings near home, applying by code, and nobody
sees a name or phone number until both sides agree. An employer fills a vacancy fast and reaches only the people they pick.

| Role | Registry id | What they do here |
| --- | --- | --- |
| Job seeker · ఉద్యోగార్థి | JOB-1 | Find work, apply by code, track applications, earn by referral and promotion (proposed) |
| Employer · ఉద్యోగాలు ఇచ్చేవారు | JOB-2 | Post, see applicants by code, shortlist, contact after the seeker's YES |
| Referrer | (JOB-1) | Brings a person who gets hired; the employer settles the agreed amount directly (approved; not built) |
| Sales promoter | BIZ-3 | **Department 02's lane** (approved lane map, 7 Dec 19:51 IST). The Jobs door only links to Dept 02's promoter and earnings pages |

This session also keeps four cross-department records until the owner assigns them: the purpose sheets, the participant
registry, `docs/requirements/APPROVED.md` and `docs/RELEASE-REGISTER.md`.

## 2. Features and sub-features (from `src/lib/roadmap.ts`, roadmap v1)

- **A** ఉద్యోగాలు / పని కొరకు · Jobs
    - **A1** ఉద్యోగాలు వెతకండి · Find jobs
        - **A1.1** రెగ్యులర్ ఉద్యోగాలు · Regular jobs — LIVE → on page (jobs)
        - **A1.2** పార్ట్‌టైమ్ · Part-time — COMING SOON (dead row)
        - **A1.3** అత్యవసరం · Emergency — COMING SOON (dead row)
        - **A1.4** రెఫరల్ పనులు · Referral work — COMING SOON (dead row)
    - **A2** నా రెజ్యూమ్ · My resume
        - **A2.1** రెజ్యూమ్ చూడు / మార్చు · View / edit — LIVE → on page (resume)
        - **A2.2** ఫోటో & సర్టిఫికేట్ · Photo & certificate — PARTIAL → chat word RESUME
        - **A2.3** నా కోడ్ · My code — LIVE → on page (code)
    - **A3** సిద్ధం అవ్వండి · Get ready
        - **A3.1** మాక్ ఇంటర్వ్యూ · Mock interview — LIVE → chat word MOCK
        - **A3.2** శిక్షణ పాఠాలు · Training — COMING SOON (dead row)
        - **A3.3** నేర్చుకో / నేర్పు · Learn & teach — LIVE → /learn-teach
    - **A4** నా దరఖాస్తులు · My applications
        - **A4.1** పంపినవి · Applied — LIVE → on page (applied)
        - **A4.2** షార్ట్‌లిస్ట్ · Shortlisted — LIVE → on page (shortlisted)
        - **A4.3** ఖరారు అయినవి · Hired — COMING SOON (dead row)
    - **A5** సర్కిల్స్ & ఫెస్ట్ · Circles & fest
        - **A5.1** నా సర్కిల్స్ · My circles — LIVE → /circles
        - **A5.2** కొత్త సర్కిల్ · New circle — LIVE → /circles
        - **A5.3** ఉద్యోగ మేళా & వెలుగు · Job mela & spotlight — COMING SOON (dead row)
- **B** ఉద్యోగాలు ఇచ్చేవారు · Employers
    - **B1** ఉద్యోగం పెట్టండి · Post a job
        - **B1.1** రెగ్యులర్ · Regular — LIVE → /work/hire
        - **B1.2** పార్ట్‌టైమ్ · Part-time — COMING SOON (dead row)
        - **B1.3** అత్యవసరం · Emergency — COMING SOON (dead row)
        - **B1.4** రెఫరల్ · Referral — COMING SOON (dead row)
    - **B2** దరఖాస్తుదారులు · Applicants
        - **B2.1** కోడ్‌తో జాబితా · List by code — LIVE → /work/hire
        - **B2.2** షార్ట్‌లిస్ట్ · Shortlist — LIVE → /work/hire
        - **B2.3** ఖరారు · Hire — COMING SOON (dead row)
    - **B3** నేను పెట్టినవి · My posts
        - **B3.1** ఓపెన్ ఉద్యోగాలు · Open — LIVE → /work/hire
        - **B3.2** మూసినవి · Closed — LIVE → /work/hire
    - **B4** కంపెనీ జోన్ · Company zone
        - **B4.1** ఎగ్జిబిషన్ స్టాల్ · Exhibition stall — COMING SOON (dead row)
        - **B4.2** ప్రకటనలు · Announcements — PARTIAL → /learn-teach
        - **B4.3** నా బిజినెస్ · My business — LIVE → C

Door C (Business) leaves point to /business-app; Business is Department 02's and the offers work is the Screens/Business
offers department's (see their file). This session built only the Business door on the WhatsApp work card (bot v101).

## 3. Visual screen gallery (preserve)

Taken 7 Dec 2026 on main fd04d98 with stand-in data (no real person's data). WhatsApp screens are drawn from the live
bot's real message text (`entry.ts` workCard / jobPageOut / businessOut).

| Screen | Caption |
| --- | --- |
| ![W1 · Hi → work card: poster + 3 buttons; 0 for other services](../gallery/jobs-employers/W1-hi-work-card.png) | W1 · Hi → work card: poster + 3 buttons; 0 for other services |
| ![W2 · Jobs door → one signed-in link (10 minutes) to /work/me](../gallery/jobs-employers/W2-jobs-door.png) | W2 · Jobs door → one signed-in link (10 minutes) to /work/me |
| ![W3 · Employers door → one signed-in link to /work/hire](../gallery/jobs-employers/W3-employers-door.png) | W3 · Employers door → one signed-in link to /work/hire |
| ![W4 · Business door → /business-app (text still says catalogue, orders, khata)](../gallery/jobs-employers/W4-business-door.png) | W4 · Business door → /business-app (text still says catalogue, orders, khata) |
| ![A · Jobs door home (numbered rows, counts)](../gallery/jobs-employers/A.png) | A · Jobs door home (numbered rows, counts) |
| ![A1 · Find jobs](../gallery/jobs-employers/A1.png) | A1 · Find jobs |
| ![A1.1 · Job list, first-timer: Save your resume first](../gallery/jobs-employers/A1.1-no-resume.png) | A1.1 · Job list, first-timer: Save your resume first |
| ![A1.1 · Job list after applying](../gallery/jobs-employers/A1.1-applied.png) | A1.1 · Job list after applying |
| ![A1.2 · Part-time: Coming soon (dead row)](../gallery/jobs-employers/A1.2-coming.png) | A1.2 · Part-time: Coming soon (dead row) |
| ![A2 · My resume](../gallery/jobs-employers/A2.png) | A2 · My resume |
| ![A2.1 · Resume form (new)](../gallery/jobs-employers/A2.1-new.png) | A2.1 · Resume form (new) |
| ![A2.1 · Resume saved, code shown](../gallery/jobs-employers/A2.1-saved.png) | A2.1 · Resume saved, code shown |
| ![A2.3 · My code](../gallery/jobs-employers/A2.3.png) | A2.3 · My code |
| ![A3 · Get ready](../gallery/jobs-employers/A3.png) | A3 · Get ready |
| ![A3.1 · Mock interview → chat word MOCK](../gallery/jobs-employers/A3.1.png) | A3.1 · Mock interview → chat word MOCK |
| ![A4 · My applications](../gallery/jobs-employers/A4.png) | A4 · My applications |
| ![A4.1 · Applied list](../gallery/jobs-employers/A4.1.png) | A4.1 · Applied list |
| ![A4.2 · Shortlisted list](../gallery/jobs-employers/A4.2.png) | A4.2 · Shortlisted list |
| ![A5 · Circles & fest](../gallery/jobs-employers/A5.png) | A5 · Circles & fest |
| ![Help sheet explaining the numbered rows](../gallery/jobs-employers/A5.1-help.png) | Help sheet explaining the numbered rows |
| ![B · Employer page (old layout, not yet numbered)](../gallery/jobs-employers/B-employer-home-empty.png) | B · Employer page (old layout, not yet numbered) |
| ![B1 · Post a job form](../gallery/jobs-employers/B-employer-post-form.png) | B1 · Post a job form |
| ![B3 · Job posted, my jobs list](../gallery/jobs-employers/B-employer-posted.png) | B3 · Job posted, my jobs list |
| ![B2 · Applicants by code; shortlisted waits for the seeker's OK](../gallery/jobs-employers/B-employer-applicants.png) | B2 · Applicants by code; shortlisted waits for the seeker's OK |

Earlier approved designs (keep): roadmap canvas https://claude.ai/artifact/Qk9jeG4DZACBsbf4RStbeu ·
Bharose Work demo canvas (shared with Dept 02) https://claude.ai/artifact/JfzG8T4mtKSCYQRqR9HcWN ·
purpose sheets https://claude.ai/artifact/XiiazebQ1vVrd1xwsVvtjz · participant registry
https://claude.ai/artifact/UTZoCpiacUD9qG2e1UT9mm · chemist pilot plan https://claude.ai/artifact/2qFqpS2wEgbpXq8gjvhwCs.

## 4. WhatsApp entry and navigation

| Person sends / taps | Bot answers | Lands on |
| --- | --- | --- |
| Hi (any greeting), JOBS, WORK, FEST | Work card W1 (poster, 3 buttons) | — |
| ఉద్యోగాలు/పని కొరకు (ent.j.s), "Hi Jobs" | W2, one-time /go link | /work/me (door A) |
| ఉద్యోగాలు ఇచ్చేవారు (ent.j.e), POST JOB, "Hi Employers" | W3, one-time /go link | /work/hire |
| బిజినెస్ (ent.b), "Hi Business" | W4, one-time /go link | /business-app |
| 0 / menu | Role list (Chemist AI, Sanatana AI, Pujari, Jobs, Employers, Business, Youth; + My chemist in v104, not live) | that role |
| MOCK, RESUME, EDIT RESUME, MY JOBS | Chat flows (mock interview, resume, 30-minute edit link) | chat or /resume-edit |

/go links: single use, 10 minutes, allowed paths in `wa_go_path_ok` (/work/me, /work/hire, /business-app added 6–7 Dec).

## 5. Feature-by-feature journeys

1. **Seeker, first time:** Hi → Jobs → link → A → A1 → A1.1 → Apply → five questions (A2.1) → back to the same job → applied.
2. **Seeker, returning:** link → A4.1 / A4.2 shows applied and shortlisted; shortlisted asks YES/NO before the number goes to the employer.
3. **Employer:** Hi → Employers → link → post (job, place, pay, details) → Applicants (codes, experience, pay asked) →
   Shortlist → seeker's YES → both see numbers.
4. **Practice:** A3.1 or MOCK in chat → sector questions → rule-based score and feedback.
5. **Resume edit:** EDIT RESUME → 30-minute secret link → /resume-edit.

## 6. Interactions with other departments

| Department | Interaction | State |
| --- | --- | --- |
| Business (Dept 02) and Business offers | Work card carries the Business door; B4.3 links to C; promoter role proposed on Jobs door | Business door LIVE; promoter MISSING |
| Bharose Health (Chemist / Patient / Distributor) | Hi opens the jobs card first, hiding My chemist behind 0 (owner phone test 19:21) | CONFLICT, see overlaps |
| Circles | A5.1/A5.2 open /circles (gr_*); bot evening jobs go to ic_* circle members | Two Circle systems |
| Learn & Teach | A3.3 and B4.2 open /learn-teach | LIVE |
| Bharose Store | Resume photo/certificate (A2.2) via chat | PARTIAL |
| Hospital AI | Emergency staff and recruitment workspace should post through Employers | Not connected |

## 7. Common facilities used

WhatsApp bot entry and /go links (`wa_go_path_ok`); PIN gate (masked since #703); RoleShell header, Listen/voice button;
RoadPage numbered layout (`src/components/roadmap/road-page.tsx`); `hj_*` tables shared with the bot through `hj_web_*`
functions; i18n pairs; release register.

## 8. Existing working functionality (LIVE, not phone-verified)

- Door A numbered pages on /work/me (PR #693); browser walk `scripts/jobs-roadmap-ui-check.cjs` 20/20 PASS.
- Employer page /work/hire: post, applicants, shortlist, consent before numbers (PR #666; `hj_web_*` migration live).
- Bot v100 (job doors → /work/me, /work/hire) and v101 (work card, Business door) — both live, now under v103.
- PIN masked on every page (PR #703, published 18:50 IST, checked live).

## 9. Proposed functionality (approved purpose, not built)

Part-time and today-work tabs; a link from the Jobs door to Department 02's promoter and earnings pages (earnings and promoters are Dept 02's, lane map 7 Dec); referral record with confirmed hire; employer
"mark filled"; door B rebuilt in the numbered layout; Coming soon rows hidden from users; Hi shows the role list with the
last-used role first (registry G3).

## 10. Pending development and unresolved issues

1. No phone test of door A or the employer page yet.
2. **Floating Listen / mic button covers content** on /work/hire: it sits over the job row and part of the Shortlist
   button (see B-employer-posted, B-employer-applicants). Common facility; owner of the fix to agree.
3. 13 Coming soon rows (A1.2–A1.4, A3.2, A4.3, A5.3, B1.2–B1.4, B2.3, B4.1) act as dead buttons.
4. Employer page still in the old layout; seekers and employers see different patterns.
5. W4 Business door text still promises catalogue, orders and khata (against the approved Business purpose).
6. Part-time, today work and referral need new job fields: a database change for approval.

## 11. Decisions

Approved (owner, 7 Dec 2026): roadmap v1 numbered tree; three doors and their names; Jobs/Employers simplified architecture;
earning through promotion, referrals, part-time, today work; referral amounts settled directly, app records terms and
outcomes; purpose sheets method; v102 approved after the fact with its khata menu to be replaced.

**Approved 7 Dec 2026, 19:53 IST: one Jobs home, /work/me** (owner: "One job's home, / work, / me"); the Employers home is its pair, /work/hire. Carried out only after consolidation, with the role-screens department, without deleting anything (mapping in §13).

Awaiting the owner: buyer visit code and confirmation (G2); Hi role list (G3); door B rebuild; new job fields (part-time,
today work, referral amount); who fixes the floating voice button.

## 12. Repository branches, PRs and deployment

| PR | What | State |
| --- | --- | --- |
| #666 | Jobs and employer pages, hj_web functions | Merged, migration live, published |
| #677 | Bot v101 work card + Business door | Merged, deployed |
| #693 | Roadmap v1, door A rebuilt | Merged, published |
| #702 | APPROVED.md, release register, participant registry | Merged (docs) |
| #703 | Masked PIN, admin gate, loader record | Merged, published 18:50 IST |
| #706, #708, #710 | Register, v102 approval record, chemist pilot handover | Merged (docs) |
| this PR | This handover + gallery | Open, not to be merged without the owner's OK |

Live now: bot v103 (Health session), app deployment 716a7f2a (main 4c21f08). Shop 33 owner fix applied 19:30 IST on the
owner's approval (data, additive).

## 13. One Jobs home: what moves where (to agree with the role-screens department)

Nothing is deleted: each /jobzone feature gets a numbered place, and /jobzone keeps working until the change is released.

| /jobzone feature (role screens, #529) | Place in the one home | Note |
| --- | --- | --- |
| /jobzone/seeker home | /work/me (A) | Its "Ready for work" and "My resume" already open /work/me |
| /jobzone/jobs nearby list, filter by place or my skills | A1.1 | Add the place and skills filter to A1.1 |
| /jobzone/skills (kept on the phone) | A2.4 My skills (new leaf) | Feeds the A1.1 filter |
| /jobzone/earnings notebook | Department 02's earnings page, linked from A4 | Earnings are Dept 02's (lane map 7 Dec); Jobs only links |
| /jobzone/games | A5.4 Games (new leaf) | Or Ananda Vedika's link |
| Invite friends from own phone | A5 | Share link |
| /jobzone/employer home | /work/hire (B) | |
| /jobzone/post voice posting | B1.1 | Voice fill on the post form |
| /jobzone/staff, attendance, salary (phone notebooks) | B4 More tools (off the main path) | Management tools; owner to say if Employers keep them |

Links that change at release: landing cards (`src/lib/bot-only.ts`), role switch homes (`src/lib/role-shell.ts`), bot
role-list rows (`homemenu.ts` ROLE_SCREENS: /jobzone → /work/me and /work/hire; a bot release by the coordinator, with
approval). /jobzone then opens /work/me (kept as a forward, not removed).
