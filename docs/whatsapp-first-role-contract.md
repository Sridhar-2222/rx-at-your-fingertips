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
Candidate can upload an existing resume or create one by speaking Telugu or typing; review extracted facts, correct them, preview English resume, export PDF, and explicitly authorize sharing. Never invent qualifications. Candidate can search, apply, track status and communicate privately with verified employers. Add report/block, file validation, private storage, deletion and access controls. No-resume registration supported. Skill-gap analysis, voice introductions and interview coaching are proposed enhancements requiring scope review.

## Verification
Audit existing routes, bot handlers, auth and persistence before edits. For each job record exact phone steps, expected result, saved record and retrieval check, screenshot/note, owner, blocker and next action. Status only Live, Drafted, Blocked, Awaiting Manual Action, Not Verified. Do not mark live without phone evidence. Test role isolation, expired/replayed links, duplicate messages, STOP/consent, retries and language. Respect Meta messaging windows, templates, regulated goods and privacy policies. No live deployment or database changes from this documentation PR.
