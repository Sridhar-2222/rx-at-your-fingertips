# Bharose: Income, Business, Employment, My Network and Circles (architecture, 7 Dec 2026)

Status: DRAFT specification by Claude on the owner's brief of 7 Dec 2026. Nothing here is built, applied to the database or deployed. Naming (Bharosa AI / Bharose / భరోసే స్టోర్) is still open with the owner; code names stay as they are.

## 1. Audit: what already exists (reuse, do not rebuild)
| Need | Existing | Where |
|---|---|---|
| Circles (groups) | gr_groups, gr_members, gr_posts, gr_reactions, gr_reports, invite codes, pinned post, DMs, blocks, mute | supabase/migrations/20261130040713_groups.sql, 20261202120000_circles_v2.sql; src/lib/groups.ts; /vault/groups |
| Older interest circles | ic_circles, ic_members | 20261130101013_interest_circles.sql |
| Job pages with staff, sides and applications | mx_pages, mx_members, mx_staff, mx_posts, mx_applications | 20261127050000_match_skeleton.sql; /p/$word |
| Jobs and workers (JobZone) | screens only | src/routes/jobzone*.tsx |
| Business customers, catalogue, orders, quotes | business_customers, catalog_items, biz_orders | Vault schema (customer_vault) |
| Party ledger / trade links | trade links, party ledger summary | src/lib/morning-list-data.ts |
| Friend invitations, blocks | gr_blocks, friend invite links | circles_v2 |
| Voice input and spoken answers | speak.ts, speech-input, shared AI core | src/lib/ai-core, PR #676 |
| Library of reviewed AI instructions | loader, drafts only | src/lib/ai-core/library.ts |

Missing: a general permission model per member, membership modes beyond invite-only/public, typed offers and requirements, an incentive ledger, paid-assignment payers, a personal benefit dashboard, and AI routing across circles with consent.

## 2. Primary home (eight buttons, minimum clicks)
1. ఆదాయం (Income): jobs, daily wages, part-time, home work, skilled services, referrals, sales incentives, training, coordination, administration, rentals, paid app-related services.
2. వ్యాపారం (Business): customers, sales, excess stock, vacant dates, unused capacity, employees, promoters, suppliers, business support.
3. సిబ్బంది (Employees & labour): regular staff, skilled and unskilled labour, temporary staff, contractors, worker groups, trainers, recruitment.
4. సేవలు (Services): service providers, trades (plumber, electrician, painter, caterer, decorator), bookings.
5. కొనుగోలు (Buy), 6. అమ్మకం (Sell), 7. అవకాశాలు (Opportunities), 8. నా పరిచయాలు (My Network).

Each button opens its own screen. Participant screens are customised by what the person actually is (worker, owner, agent, etc.); no single dashboard is forced.

## 3. One Circle engine (no separate systems)
A Circle is a row with:
- **purpose** (one or more): requirements, offers, employment, services, surplus stock, referrals, incentives, mutual help, business opportunities, learning, social.
- **membership mode**: public (anyone eligible joins), approval (a member or admin approves), invitation-only (code or direct invite).
- **participant tags** (free choice, not fixed roles): business owner, non-moving stock owner, employer, employee, labourer, skilled worker, distributor, promoter, relative, friend, housewife, agent, trainer, coordinator, administrator, customer, service provider.
- **eligibility rules** per purpose (for example, incentives only for members who accepted an agreement).

Permissions are per member, not per role: post, respond, invite, approve members, display products, publish incentives, view confidential information, confirm transactions, administer. Defaults are set by the creator and can be changed by admins; a member can never gain a permission the creator did not allow for their tag.

Any eligible participant may create a Circle. A Circle that is not public must have at least one administrator. Circles carry no medicine orders, prescriptions or medicine payments (WhatsApp policy and the medical-data rule still apply).

## 4. Offers, requirements and matching
- **Items**: typed records (requirement, offer, job, service, surplus stock, vacant date, referral, incentive, help request), each with owner, validity date, visibility (which Circles), and status (open, matched, confirmed, closed).
- **Matching**: AI proposes matches across the user's permitted Circles only. A match is shown to the owner first; it is contacted only after the owner says yes. Rate limit: no more than a small number of suggestions per person per day; in-app first.
- **Routing**: one request can reach several Circles, but only once, and the person chooses which.

## 5. Earning, incentives and transactions
- Earning types: salary, wages, service fees, eligible referral incentive, sales commission, training fee, coordination fee, rental income.
- Every earning is an entry in one ledger with: agreement (what was agreed, by whom), confirmation (both sides), earned amount, paid amount, outstanding amount, and status (agreed, confirmed, paid, disputed).
- Incentives only follow a completed, confirmed transaction. No joining fees. No commissions for recruiting members alone. No multi-level or pyramid structures.
- Every paid assignment names the payer before it starts.
- Disputes are visible to both sides and to the administrator; the ledger keeps the history.
- Real money movement is NOT part of this step. Payments stay outside the app until a legal and payments review is approved.

## 6. Personal benefit dashboard: "నాకేంటి ఉపయోగం?"
One screen that shows only what the person may see, across their permitted Circles: income items, customers, jobs, sales, services, incentives and development opportunities. It reads from the same engine; no separate data store.

## 7. Safeguards (kept from the existing app)
- Privacy: contact details are shown only after both sides agree to share.
- Attribution: every item, response and confirmation records who did it.
- Payment status: the ledger is the only source of paid and outstanding figures.
- Healthcare: no patient data in any Circle; health Circles are invitation-only; no medicine ordering in Circles or WhatsApp.
- Existing features: Bharose Pharma, the store, devotional pages and all current Circles keep working; nothing is deleted.

## 8. Data (proposed; not applied)
New tables only, all behind row-level security and SECURITY DEFINER functions, following the groups pattern:
- circle_purposes, circle_tags (many-to-many), circle_member_permissions (per member flags), circle_membership_mode (on the circle row).
- circle_items (requirement, offer, job, service, surplus, vacant date, referral, incentive, help), circle_item_routes (which circles see it), circle_matches (AI proposals, owner decision).
- earning_agreements, earning_entries (ledger), earning_confirmations.
Each migration: dry run first, rollback line, ledger row, no change to existing tables beyond additive columns.

## 9. Phases
- **Phase 0 (now):** this specification; clickable primary, secondary and operational screens (no real data, no writes).
- **Phase 1:** Circle engine on existing gr_* tables: purposes, tags, membership modes, per-member permissions; tests.
- **Phase 2:** items, routing and consented matching; daily limits; owner decides each match.
- **Phase 3:** earning ledger with agreements, confirmations and disputes; no real payments.
- **Phase 4:** benefit dashboard and voice input/answers using the shared AI core.
- Priority inside each phase: opportunity creators first, existing network holders second, workers and service providers third, wider expansion fourth. Employment, skilled services, business introductions and incentive settlement come first.

## 10. Approvals needed (not taken)
- Any new table applied to the live database.
- Any payment, payout or money-movement feature.
- Any production deployment or Lovable publish.
- Paid AI or voice services.
- Naming decision for Bharosa / Bharose / భరోసే స్టోర్.
