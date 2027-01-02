# Department handover — Role screens and Bharose Business (offers)

Session: claude/global-design-all-roles-iemewc (cloud). Date: 7 Dec 2026.

> **Lane map (owner, 7 Dec 19:51 IST):** Business, promoters, Store shelf, Circles and Learn & Teach belong to 🟣 Business AI —
> Department 02. This session's Business offer canvas (artifact 91KxAZCL…) is handed to Dept 02 as input only; Dept 02's
> approved Feature 1 (owner: "Great") stands, and this session designs no further Business screens. Circles v2 (#535) and
> Kids/Life/role screens built here are handed to their lanes for acceptance.

## 1. Purpose and participant roles
- **Role screens**: one clean, Telugu-first, colour-coded home per role, opened from the WhatsApp bot (bot-only mode).
  Roles: Auto driver, Passenger, Job seeker (Bharose Jobs), Employer (Bharose Employers), Kids, Youth (Bharose Circles),
  Devotee (Sanatani AI), Parents/Family, Life — Family Halls, Parents with children.
- **Bharose Business (offers)**: approved purpose (APPROVED.md §6, 7 Dec) = additional sales from non-moving stock and
  unused capacity. Roles: business owner, customer/buyer, sales promoter, area coordinator.

## 2. Features and sub-features
- Shared role frame: Back · Home · Switch role · WhatsApp, Listen (read aloud), mic matches tiles (src/lib/role-shell.ts,
  src/components/role/role-shell.tsx); per-role install manifests (src/lib/role-apps.ts, public/apps/role-*.webmanifest).
- Driver: trips, earnings, family, games, help, location. Passenger: share trip, places, location, help.
- Jobs: two doors; seeker (jobs, skills, earnings, games); employer (post, staff, attendance, salary on phone).
- Life — Family Halls (/life, five halls), grandparent bedtime stories (/life/stories), FingerTrips → /family.
- Circles v2 (/circles): create, join by code, friend links, unread, mute, pin, block, reply, voice-to-text.
- Kids creative playground (/kids: create, paint, missions, gallery; parent gate; nothing leaves the phone).
- Bot-only landing (/): hero + WhatsApp, 108, six family cards (Sanatani AI, Chemist, Hospital, Jobs, Employers, Circles).
- Business offers (proposed): post offer → coordinator check → Spotlight + promoters → buyer code → owner confirms sale
  → promoter earning → results.

## 3. Visual screen gallery (preserve)
- Business feature 1 journey, 5 sheets: https://claude.ai/artifact/91KxAZCLAHP6Vts9bhbWzb (private until shared by the owner).
- Live screens: https://rx-fingertip.lovable.app/ (landing), /driver, /passenger, /jobzone, /jobzone/employer, /kids,
  /life, /life/stories, /circles (sign-in), /screens.
- Owner's reference mockups (ChatGPT, 7 Dec): Distributor blue, Business orange, Sanatani temple, Circles pink,
  Customer green, Employers violet — colours applied in #709.

## 4. WhatsApp entry and navigation
- Live: Hi → role list (bot v36 line; current live v104 per #711). Business row opens khata menu (v102).
- Proposed: Business row → one reply with one /go link to the Business home; customers get one "Today's Spotlight"
  line after Hi. Draft text: docs/handover/BOT-MENU-NAMES-DRAFT.md. Coordinator deploys; this department never does.

## 5. Journeys
- Business feature 1 (Post an offer): 4 owner taps → coordinator 3 ticks → live → customer code / promoter card →
  owner taps Sold → promoter sees ₹ → results (₹ extra sales, stock cleared, cost per sale) → repeat / lower / stop.
  Pictures: artifact above. Feature 2 (Promoters) not drawn yet.

## 6. Interactions with other departments
- Jobs: promoters come from Jobs/Circles. Circles: promoters share in circles. Bot (coordinator): menu rows, /go links.
- Sanatani AI, Chemist, Hospital: landing cards only (their screens are theirs).
- BX Business Executive (#674): overlapping business identity — see ../overlaps.md.

## 7. Common facilities used
Supabase auth/RLS, /go one-time links, phone-papers (IndexedDB), browser speech (Listen, mic), Bharose Store (/vault),
web push (proposed for offer notices), bot-only KEPT_SECTIONS.

## 8. Existing working functionality (merged and published)
#529 role screens, #531 Life, #532 stories, #535 Circles v2 (migration live), #536 Kids playground, #667 landing,
#709 role colours. All published on rx-fingertip.lovable.app. Circles signed-in phone test: still pending.

## 9. Proposed functionality (not built)
Business home (4 buttons), offer posting, coordinator desk, Spotlight feed, buyer codes, promoter page, sale
confirmation, results page, dispute queue. Every screen in the artifact except the Hi menu and old dashboard.

## 10. Pending and unresolved
- Owner answers: promoter paid directly by shop (no money in app)? coordinator check within 24 h? next feature = Promoters?
- One business identity across customer_vault / bs_* / bz_* / offers (overlap 1).
- Circles phone test; hide "Edit with Lovable" badge; bot greeting activation (coordinator).

## 11. Decisions
- Approved: Business = additional sales; old dashboard hidden, data kept; Spotlight 10/day; names per docs/NAMING.md;
  Telugu భరోసే ఎంప్లాయర్స్ confirmed 7 Dec; no yellow; Telugu first; WhatsApp never carries medicine work.
- Awaiting: the three in §10; buyer referral code design (registry gap G2).

## 12. Branches, PRs, deployment
Merged + published: #529 #531 #532 #535 #536 #667 #709. Open: this docs-only PR. Prototype: artifact above.
Nothing deployed to the bot by this department.
