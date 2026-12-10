# Jobs / Employers: read-only inventory (10 Dec 2026). No redesign implemented, nothing changed.

Requested in supervisor comment 7579400465. Evidence = SOURCE (code on origin/main read today). Not walked on a phone.

## Existing pages
| Route | File | What it is today | Auth |
|---|---|---|---|
| `/jobzone` | src/routes/jobzone.tsx (34 lines) | Two big doors: నాకు పని కావాలి (→ /jobzone/seeker) and పనివారు కావాలి (→ /jobzone/employer); WhatsApp chip, Switch role chip, "never pay money for a job" line. Still uses person illustrations and own colours. | public |
| `/jobzone/seeker` | jobzone_.seeker.tsx | Hero "పనికి సిద్ధం" → /work/me. Tiles: Nearby jobs (/jobzone/jobs), My skills (/jobzone/skills, phone only), My resume (/work/me), Invite friends (share), Games, Earnings (phone only), Learn skills (/learn-teach). | public page; work/me needs sign-in |
| `/jobzone/employer` | jobzone_.employer.tsx | Hero "పనివారు కావాలి" → /work/hire. Tiles: Voice job posting (/jobzone/post), My jobs (/work/hire), My staff, Attendance, Salary records (last three phone-only notebooks). | public page; work/hire needs sign-in |
| `/work/me` | _authenticated/work_.me.tsx (71 lines) | Door A of roadmap v1: one RoadPage layout driven by src/lib/roadmap.ts (A → A1 → A1.1 …), back goes one level up, Home goes to A. Working leaves show a part of the old seeker page (jobs, resume, code, applied, shortlisted). | sign-in (via /go from the bot) |
| `/work/hire` | _authenticated/work_.hire.tsx (30 lines) | Employer work page: post a job, applicants, shortlist, call, close a job (HirePage over hj_web_* functions). Shows "open from WhatsApp" when the account is not linked. | sign-in |
| `/work` | work.tsx | The bot's "Work" menu (the fallback for used/expired /go links). | public |

## Today's actual changes (10 Dec 2026)
- On origin/main: **none** of these six route files changed on 9 or 10 Dec (git log on those paths is empty for both days).
- By this session: **none**. I only touched Temple files, docs and scripts.
- Unchanged and still open (roadmap v1 from 7 Dec): door A built; doors B (Employers) and C (Business) still use the old pages, per the register entry.

## Existing vs proposed (proposal only, nothing built)
| Area | Existing | Proposed (to be decided by owner/supervisor) |
|---|---|---|
| Entry | /jobzone two doors with illustrated people, plus /work menu from the bot | One entry per role from the bot CTA, no intermediate Work menu (same principle as the Temple entry) |
| Seeker | Tile grid on /jobzone/seeker plus the roadmap tree on /work/me, i.e. two navigations for one role | One navigation (the roadmap) with the tile page retired or reduced to a redirect |
| Employer | /jobzone/employer tiles + /work/hire page; B door of the roadmap not rebuilt | Rebuild door B on the same RoadPage layout as A |
| Used-link fallback | /go falls back to /work for every role | Per-role fallback (characterization issue, not changed) |
| Look | Light page on /jobzone, dark/green and purple role themes on role pages, person illustrations | Not decided; no change proposed here |

## Gaps seen in the source (not fixed)
- Phone-only notebooks (skills, earnings, staff, attendance, salary) keep data on the device; they are labelled "phone" in the tile list. Not verified on a phone.
- Nothing here was exercised in a browser today.
