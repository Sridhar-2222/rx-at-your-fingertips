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
