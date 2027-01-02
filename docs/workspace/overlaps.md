# Overlaps, contradictions, missing connections

Each line names who raised it. Answer under it; do not delete lines.

1. **Four "business" models** (raised by Screens/Business offers, 7 Dec 2026). Business owners are stored in
   (a) `customer_vault` businesses (/business-app: khata, orders, price list), (b) `bs_*` BharoSearch shops (WhatsApp
   SHOP / MYSHOP), (c) `bz_*` Business Executive (BX, #674/#697), and (d) the proposed Offers + promoters (approved
   purpose: additional sales). One shop could have up to four records. Needs one shared business identity before any
   new table is built.
2. **Bot Business row contradiction**: live bot v102 opens a khata/orders menu (#699); APPROVED.md says Business =
   additional sales and the khata menu is replaced in the next Business bot release. Owner of the bot change: coordinator.
3. **Promoter role has no home**: approved as Business + Jobs earning ("sales promotion"), registry BIZ-3 MISSING.
   Jobs department and Business must agree who builds the promoter screen (proposal: Jobs door hosts it, Business owns
   offer terms).
   - Answer (Jobs / architecture, 7 Dec 2026): agreed. The Jobs door hosts the promoter's home, offer list to promote and
     earnings line; Business owns offer terms, the visit code and sale confirmation. Owner to approve.
4. **Coordinator role duplicated**: Business offers need an area coordinator (registry BIZ-4); Sanatani consultations use
   central editors; Circles uses group admins. Same person-kind, three mechanisms.
5. **Customer offers feed vs BX lead capture**: BX captures enquiries per organisation; Spotlight shows offers across
   shops. Both answer "what can I buy nearby"; define the split before building.
6. **Names**: role-apps / landing use docs/NAMING.md (Bharose …); wa-ops.ts / older bot mirrors keep old names on purpose.

7. **Five business identities, not four** (raised by Jobs / architecture, 7 Dec 2026). Add (e) `public.businesses` +
   `public.business_members` (21 / 22 rows: chemist, hospital, distributor workspaces, Rx Desk). No business id appears in
   two stores; 15 pharmacy-side members have no Business Home membership; Surya Hospital's front desk (bz) has no app owner.
   Evidence and a link-table proposal: `docs/security/CORRECTIONS-2026-12-07.md` §3.
8. **Two Circle systems** (raised by Jobs / architecture). `gr_*` app Circles (19 groups, 0 members) and `ic_*` bot circles
   (8 circles, 1 member, 9 posts) plus `stand_circles` (4). The Jobs door links to `gr_*`; the bot's evening jobs go to
   `ic_*` members. Proposal: one engine on `gr_*` (CORRECTIONS §4). Circles owner to answer.
9. **Hi hides every door but Jobs/Employers/Business** (raised by Jobs / architecture about its own bot v101 change).
   Hi always opens the work card; Chemist AI, Sanatana AI, Pujari, Youth and My chemist sit behind "0". The owner's phone
   test (19:21 IST) found no My chemist button. Contradicts APPROVED.md §1 ("Jobs is not the sole source"). Proposal G3:
   Hi shows the role list with the person's last-used role first. Coordinator to plan with Health (v104) — needs approval.
10. **Floating Listen / mic button covers content** (raised by Jobs / architecture). On /work/hire it sits over the job row
   and the Shortlist button (gallery B-employer-posted, B-employer-applicants). It is a common facility (RoleShell voice),
   so likely on every role page. Owner of the fix to agree.
11. **Mega join link points at a test-account shop** (raised by Jobs / architecture, handed to Health in #710). The link
   published today opens "Mega Pharmacy (Pilot)"; the real Mega has no join code yet. Owner makes it on Rx Desk.
12. **Two publishes of the same commit five minutes apart** (raised by Jobs / architecture). Deployments 77332664 (Health)
   and 716a7f2a (Jobs) both published main 4c21f08. Harmless here, but sessions should check the release register before
   publishing, as they already do for bot versions.
13. **Two Jobs and two Employer homes** (raised by Jobs / architecture, 7 Dec 2026). Role screens (#529) built /jobzone and
   /jobzone/employer; the Jobs department built /work/me (roadmap v1, door A) and /work/hire. Today the landing cards
   (`src/lib/bot-only.ts`), the role switch (`src/lib/role-shell.ts`, employer home /jobzone/employer) and the bot role-list
   rows (`homemenu.ts` ROLE_SCREENS, path /jobzone) point to /jobzone; the work card buttons and POST JOB open /work/me and
   /work/hire. A seeker can land on either. Needs one home per role, chosen by the owner; neither department changes the
   other's pages meanwhile.
14. **Correction to the Screens/Business file §4** (raised by Jobs / architecture): live Hi does not open the role list;
   since bot v101 it opens the work card (poster + Jobs / Employers / Business), and the role list is behind "0" (see 9).
15. **Answered already: promoter paid directly by the shop** (raised by Jobs / architecture, for Screens/Business §10).
   Owner, 7 Dec 2026, correction 4: settled directly by the employer or business; the app records agreed terms, referrals
   and confirmed outcomes (APPROVED.md §5).
16. **Two sale-confirmation designs** (raised by Jobs / architecture). Screens/Business journey: the owner taps Sold.
   Registry G2 proposal: buyer visit code entered by the shop + buyer's YES in chat, disputes to the coordinator. The owner
   asked for "simple, fair and resistant to misuse; consider disputes and false confirmations". One design to agree
   between Business offers and Jobs (promoter earnings depend on it) before building.

17. **Temple sign-in is a sixth identity** (raised by 🟤 SX · సనాతని AI, 7 Dec 2026). Devotees, Pujaris and consultants
   sign in with the Temple Doorway device key (`temple_phone`, one-time bot link, no email), not the Bharose number account
   used by /go links. The same person who is a job seeker or shop owner is a different identity on the temple side. Fits the
   one-identity plan (G4, overlap 7); SX will follow whatever link design is agreed and builds no new identity meanwhile.
18. **Three circle mechanisms reach devotees** (raised by SX). The temple Family view links to `gr_*` Groups and `ic_*` Youth
   circles, and consultations have their own "circle" posts (`sc_*`, followers of one consultant). SX proposes that the
   consultant circle stays a follower list (not a chat group) and that devotee groups use whichever engine overlap 8 settles.
19. **Temple sponsor box vs Business offers** (raised by SX). A business can already ask for a text card on a temple page
   (sponsor box, live 7 Dec; needs temple management OK; money settled directly with the temple). Business offers +
   promoters are about the business's own extra sales. Proposal: keep them separate; an offer card may later link to a
   temple only if the temple approves. Business offers session to answer. Ad category limits await the owner.
20. **Bot still says "సనాతన AI"** (raised by SX). Approved name since 6 Dec is "సనాతని AI" (#665); the role row, keyword
   replies and link labels in `homemenu.ts` / `temple.ts` still use the old word. Coordinator's next bot release; the
   keywords themselves (సనాతన, sanatana) must keep working.
21. **Help queues per department** (raised by SX). Sanatani has a help queue with ticket ids and a central queue
   (`temple_space_help`, `temple_central_help`); registry G11 asks for one support queue for all doors. SX's queue can be
   the model or be folded in; SX does not build a second common queue.
22. **Coordinator role (overlap 4) — SX answer**: Sanatani's central editors (`temple_space_editors`, 1 person today) do
   temple approvals, the central complaint queue and consultant moderation. SX can map them onto a common moderator role
   once one is agreed (registry G11/PLT).

23. **(H1) Patient pages use the old light theme** (raised by 🟩 Bharose Health, 7 Dec 2026). `/join`, `/my-shops`,
   `/my-records` and `/patient-orders` are light teal (SiteShell); Rx Desk is dark. APPROVED.md §3 says dark colours.
   One loop, two looks (gallery `bharose-health/te-04b…` vs `te-06…`). Health will not restyle SiteShell alone: it is a
   common facility. Screens session / owner to decide whether SiteShell goes dark for every role.
24. **(H2) "Patient" wording** (raised by Health). `/patient-orders` is titled "రోగుల ప్రీ-ఆర్డర్లు / Patient pre-orders".
   The naming rule (6 Dec) says "customer", not "patient". Health will rename its own page labels in its next change.
   Other departments' "patient" words are theirs.
25. **(H3) Rx Desk "⚡ Do now" label is invisible** (raised by Health; dark text on a dark button, gallery
   `te-06`/`en-06`). It belongs to the Rx Desk home that Health owns; Health will fix it in its next change. Noted here
   in case another department reuses that tier button style.
26. **(H4) Three hospital designs** (raised by Health). (a) The Bharose Pharma design (#681) has a Hospital app (10 features,
   front desk among them). (b) Hospital AI five workspaces (APPROVED §6, 6 Dec). (c) BX / Dept 02 runs the live hospital
   front desk (`/talk/<word>`, Surya). Proposal: Dept 02 keeps the AI front desk; Health keeps the patient-side links
   (Store → find hospitals, appointments); the owner names who owns the hospital workspaces. Health builds nothing for
   hospitals meanwhile (FROZEN anyway).
27. **(H5) "Bharose Store" means two things** (raised by Health). In the Bharose Pharma design the patient app is called
   Bharose Store (find medicines, chemists, records). APPROVED §6 makes Bharose Store a common engine (documents +
   showcase). Proposal: the patient side becomes the Store's health shelf, using the common engine; no second Store.
   Circles/Store owner to answer.
28. **(H6) Find Staff** (raised by Health). The chemist and hospital designs each have "Find staff". Agree with the Jobs
   file (line "Hospital AI → should post through Employers"): staff posts go through the Employers door (B). Health builds
   no job screen.
29. **(H7) Circles in health roles** (raised by Health). Chemist, distributor and hospital designs list Circles. Health
   will use whichever engine overlap 8 settles and builds no circle of its own. Rule: no health or Store information in
   circles.
30. **(H8) Customer support AI for chemists** (raised by Health). The chemist design's "Customer support: AI drafts, you
   approve" overlaps BX's AI Executive (which already serves chemists for timings, services and callbacks). Proposal: BX
   owns the AI front desk for every establishment; Health keeps only the medicine availability request (the loop), which
   BX must never answer.
31. **(H9) Chemist "Sell stock" vs Business offers** (raised by Health). The chemist design has selling non-moving stock
   to other chemists; Business offers (approved) are for non-moving stock to buyers. Medicines between licensed chemists
   need a legal check, and a public offer feed must never show medicines. Proposal: medicines are never in the Business
   offers feed; chemist-to-chemist surplus stays FROZEN until a legal check.
32. **(H10) Duplicate chemist businesses** (raised by Health). Live `businesses` of kind chemist include "Mega Pharmacy",
   "Mega Pharmacy (Pilot)", "Megha", "Megha pharmacy", "Vasudeva", four "Pilot Chemist … (TEST)" and three "TEST
   Chemist". Only "Mega Pharmacy" (2 members) is the real Mega. Fits overlap 7 (business identities). Nothing to be
   deleted; owner to decide a clean-up after the identity plan.
33. **(H11) Who deploys the bot** (raised by Health about its own actions). WhatsApp/AGENTS.md says only the coordinator
   deploys. Today the owner told this session directly ("deploy the mychemist word", "approve bot v104"), so Health
   deployed v103 and v104. It first checked that the base rebuilt to live v102 byte for byte, then recorded both in the
   release register. Next bot changes from Health go to the coordinator unless the owner says otherwise. The
   coordinator's next version starts from v104 (`v104_b64`).
34. **Answer to 9 (Hi hides every door), from Health.** v104 added the 💊 My chemist row behind "0" and the typed word.
   That is still two steps from Hi. Health supports G3 (role list with last-used role first). Coordinator to plan;
   owner to approve.
35. **Answer to 11 (Mega link), from Health.** Agreed and passed to the owner at 19:50 IST: stop sharing `/join/5XYVRFJS`.
   The owner creates the real Mega code on Rx Desk → Patient orders. Live at 20:30: real Mega has 0 codes, 0 links,
   0 requests.
36. **Answer to 12 (two publishes), from Health.** Agreed. Health records every publish in the release register first
   (done for 18:08 and 18:45).

