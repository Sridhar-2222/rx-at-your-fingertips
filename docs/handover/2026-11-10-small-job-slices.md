# Small-job slices — 10 November 2026

Owner direction: separate each role into the smallest useful jobs, one operational job per page; plain benefit buttons, Telugu/English and optional page audio. Work and review one slice at a time.

## This change
- The role menu exposes every existing Reach action separately under a short group heading.
- Unbuilt actions appear only inside a Planned jobs fold; no live links or claims of readiness.
- Hospital/doctor department work has direct tab-specific buttons (existing authorization still applies).
- Hospital basic details opens /doctors?edit=hospital without the public search or other profile fields. Doctor equivalent: ?edit=doctor.
- Existing profile persistence is reused; save now requires one returned row, then offers card preview and editing.
- The existing per-page audio panel remains in SiteShell; no new recording or AI service.
- Existing compound work screens remain compound until individually refactored. These buttons are a navigation split, not certification that all jobs are complete.

## First slice acceptance and remaining work
Hospital basic details: name, town, district, phone, opening hours, explicit public visibility, save result and preview.
Still to implement: precise street address/map pin, optional hospital photo storage, exact directions, sign-in return preserving edit mode. No public hospital data created by this change. Authenticated persistence and real phone audio need live acceptance after deployment.

## Further atomic slices
Each listed job is an independent future acceptance unit. Existing screen presence is not proof of completion.

| Role | Separate jobs to review |
| --- | --- |
| Hospital | Basic details; exact location; hospital photo; doctor list; doctor timings; specialties; insurance; emergency details; patient registration; patient search; appointment request; appointment confirmation; OP queue; consultation; prescription; lab order; lab result; scan order; scan result; dispense medicines; admit patient; bed assignment; ward note; discharge summary; follow-up reminder; patient education video; health notice; income; expense; collection; outstanding; staff assignment |
| Doctor | Public details; timings; register patient; find patient; consultation; prescription; request test; view result; referral; diet draft review; follow-up; health video; announcement; clinic documents |
| Chemist | Add patient; find patient; join QR; read prescription; patient request; rack photo; photo retake; check reading; confirm stock; count stock; find product; expiry; non-moving stock; shortage entry; shortage photo; supplier selection; send order; order status; short supply; upload purchase bill; check bill reading; confirm purchase; find invoice; supplier dues; payment; sale slip; calculator; return; daily cash; expense; attendance; salary; document reminder |
| Distributor | Upload stock file; map columns; set private rate; invite chemist; find chemist; receive order; confirm quantity; mark shortage; create bill; return bill copy; order status; branch balance; payment receipt; return decision; credit note; reports |
| Patient | Join shop; medicine search; availability request; send prescription; place order; order status; save prescription; save report; find record; correct record details; medicine list; refill reminder; follow-up reminder; BP entry; sugar entry; sleep diary; find doctor; find hospital; find lab; emergency contact; education video |
| Business Vault | Business title; catalogue item; catalogue photo; catalogue video; customer joining; voice profile; upload bill; check reading; find document; party purchases; category purchases; date totals; sale entry; payment entry; outstanding; return; discount; reminder; quote; quote acceptance; order; delivery; forward link |

## Validation
Repository CI runs library tests, TypeScript checking, production build and database regression checks on this branch. Live deployment and phone acceptance must be reported separately from CI.
