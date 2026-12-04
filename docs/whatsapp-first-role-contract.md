# WhatsApp-first role contract — approved direction, 2026-12-01

This is an implementation contract, not evidence of live functionality. Coordinator retains merge, bot versioning and deployment. No new paid services or Lovable credits.

## Common entry
Recognize typed or spoken Telugu/English role names; clarify ambiguous roles. Use existing WhatsApp identity with explicit consent and short-lived, single-use, role-scoped authenticated handoff for private web tasks. Never put personal data or durable credentials in URLs. Use labeled CTA buttons where supported; browser/webview may visibly open. Default Telugu with English switch. Return confirmation and a route back to WhatsApp. Do not depend on unpublished Flows or circumvent Meta restrictions.

## Role boundaries
| Role | Chat first | Connected screen when necessary |
|---|---|---|
| Auto passenger/driver | Registration, location snapshot, destination, matching, accept, fare agreement, completion, feedback | Continuous opt-in location, map, trip history/accounts; optional auto page remains off until approved |
| Kids | Parent entry, child selection, reminders, progress | Learning, games, drawing, stories, homework, voice; parental consent and age safeguards |
| Temple | Registration, temple selection, timings, enquiries, devotional photos/messages, location | Live darshan, galleries, sloka/audio/video library, contributor management |
| Jobs | Candidate/employer entry, voice qualifications, preferences, alerts, status | Resume upload/build/edit/preview/PDF/share, search, apply, interview practice, private chat, employer dashboard |
| Talks/Circles | Join, interests, invitations, questions, replies | Threads, profiles, private chat, media, moderation/report/block |
| Chemist | Permitted reminders and navigation | OCR, stock, invoices, shortages, ledger |
| Distributor | Permitted notifications and confirmations | Inventory, billing, private rates |
| Patient | Permitted refill reminders/navigation | Private vault and health records |
| Hospital/Doctor | Permitted general communication | Diet, vital checks, clinical records, education |
| Hotel | Staff instructions/reminders | Stock, expenses, accounts |

## Jobs acceptance
Candidate uploads documents once; optional resume preparation must not block application. Employer alone assesses qualifications and authenticity. Candidate explicitly authorizes document sharing; redact contact details from employer-facing copies, including embedded text and images; fail closed if redaction cannot be verified. Never invent qualifications. Candidate can search, apply, track status and communicate privately with verified employers. Add report/block, file validation, private storage, deletion and access controls. No-resume registration supported. Skill-gap analysis, voice introductions and interview coaching are proposed enhancements requiring scope review.

## Verification
Audit existing routes, bot handlers, auth and persistence before edits. For each job record exact phone steps, expected result, saved record and retrieval check, screenshot/note, owner, blocker and next action. Status only Live, Drafted, Blocked, Awaiting Manual Action, Not Verified. Do not mark live without phone evidence. Test role isolation, expired/replayed links, duplicate messages, STOP/consent, retries and language. Respect Meta messaging windows, templates, regulated goods and privacy policies. No live deployment or database changes from this documentation PR.

## Owner refinement: PIN, selection and social circles
One verified WhatsApp identity and private six-digit PIN (recommended), secure hash, rate limits and verified recovery. Never request PIN in chat. Candidate and employer phone numbers hidden by default in UI, API, documents, notifications and private chat. Employer selection is necessary but insufficient: candidate explicitly consents for that specific employer/application, including voice instruction followed by confirmation. Employer must consent to sharing their own number too. Record consent and deny access before both applicable gates. Do not treat selection as automatic disclosure. 
Circles: voluntary multiple memberships across hospitals, specialties, students, doctors, friends, hobbies and locality; public/private/invite-only, nickname, posts, photos, voice, reels, live performance, reactions, private conversation by mutual consent. Separate parent-controlled kids spaces; report/block/moderation, no patient-identifying content. Media/live streaming must fit existing budget; no new paid service without approval. Talent, Voice Wall, Live Stage and Ask a Senior are proposals.
## Initial repository audit (not live verification)
- 20261127120000_match_resume.sql comments describe phone/certificate switches ON by default at application: conflicts with new owner rule; inspect actual database and all read paths before release.
- 20261127191553_hj_wa_resume.sql and archived v32/hjres.ts show existing resume intake and mandatory proof flow; simplify candidate intake, inspect current bot version before edits.
- src/routes/circle.tsx, src/lib/circle-page.ts and src/components/circle/circle-screen.tsx exist; screen comments describe text-only wall and singular circle selection. Verify multiple membership, media and live support rather than assuming.
- 20261201130000_circle_page.sql describes one-time code/device key and phone stripping; test actual deployed behavior.
- Acceptance: two separate candidate/employer accounts; upload/retrieve, apply, verify no contact leakage before selection, select, decline share (still hidden), consent to specific recipient, verify unrelated employer denied; repeat with voice and expired/replayed links. Circle: join two circles, post/retrieve, verify private membership boundaries, block/report, test media and live playback on phone. All remain Not Verified until evidence.
