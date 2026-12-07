# Security and technical corrections — prepared for the owner's approval (7 Dec 2026)

Nothing here is deployed, published or applied to the database. The owner approves, then the coordinator releases
(docs/RELEASE-REGISTER.md).

## 1. Exposed authentication PIN — FIX IN THIS PR

- Found: `src/components/pin-gate.tsx` printed the person's 4-digit PIN in a bar on every signed-in page
  (built on the owner's 26 Nov request "a similar pin embedded on all screens"). Anyone who sees the screen or a
  screenshot learns the PIN that opens the app on that phone.
- The PIN is also the delivery handover code, so it cannot simply disappear.
- Change: the bar shows `••••` and a Show button; one tap shows the digits for 10 seconds, then they hide again.
  First sign-in still shows the new PIN once in full (unchanged). `maskPin`, `PEEK_MS` in `src/lib/my-pin.ts`, test.

## 2. Ordinary users reaching administrative facilities — FINDINGS + ONE FIX

| Admin page | Data check in the database | Page check before this PR |
| --- | --- | --- |
| /biz-exec/admin (Business setup) | every `bz_admin_*` function re-checks the platform owner | inside the component only |
| /bot-activity | owner check | page gate |
| /improvement-register | owner check | page gate |
| /sanatana-drive | owner check | page gate |
| /push-setup | owner check | page gate |
| /directory-admin | `am_directory_editor` | editor check |
| /feature-checks, /dashboards, /screens | read no database | none (static text) |

- Found: no path where an ordinary user reads or changes admin data. The owner sees "Business setup" and the AI
  Training Centre because his account is the platform owner.
- Fix in this PR: `src/components/platform-owner-only.tsx`, a route-level gate; /biz-exec/admin now renders nothing
  and starts no admin query for anyone else.
- For decision (not changed): the AI Training Centre (/biz-exec) is open to every signed-in person by design
  (self-service, 2 businesses each, PR #697). Under the Business purpose (additional sales) it should leave the
  ordinary path and be offered only to a business that asks for an AI front desk.

## 3. Business-account linking inconsistency — INVESTIGATION (no change)

Three separate business records exist, with no shared id:

| Store | Rows (7 Dec) | Used by | Linked to people by |
| --- | --- | --- | --- |
| `public.businesses` + `public.business_members` | 21 / 22 | chemist, hospital, distributor workspaces (Rx Desk, preorders) | signed-in user id |
| `customer_vault.businesses` + `customer_vault.business_members` | 7 / 4 | /business-app (catalogue, orders, khata), live bot v102 Business menu | signed-in user id |
| `bz_businesses` + `bz_app_owners` / `bz_staff` | 6 / 0 / 1 | AI front desk (/talk, /biz-exec) | app owner id, or a phone number for the bot |

- 15 of the people in `public.business_members` have no Business Home membership; no business id appears in two stores.
- All 6 front-desk businesses were created by the admin; 5 have no owner at all (4 demos and `suryapharmacy`);
  Surya Hospital is reachable only through one staff phone number, so its owner cannot train it in the app.
- Effect: one real shop can exist three times; signing up in one place does not carry to the others.
- Proposal for approval: keep all three stores (no data moved); add one link table `business_links(core_id,
  vault_id, bz_id)` with owner-confirmed links, and a single "My businesses" read that follows it. Additive
  migration, shown first, applied only on approval.

## 4. Duplicate Circle systems — INVESTIGATION (no change)

| System | Rows (7 Dec) | Where |
| --- | --- | --- |
| `gr_*` (Circles v2) | 19 groups, 0 members, 0 posts | /circles, /vault/groups |
| `ic_*` (bot interest circles) | 8 circles, 1 member, 9 posts (8 are welcome posts) | WhatsApp CIRCLES, /circle |
| `stand_circles` | 4 | drivers' stand (Travel, paused) |

- Almost no real use yet, so joining them now costs little.
- Proposal for approval: `gr_*` becomes the one configurable Circle engine (it already has kinds, invite codes,
  friend links, block, mute, pin); the bot reads and writes `gr_*` through service functions; `ic_*` stays read-only
  for history; facility switches (talk, work, earn, learn, teach, help, fun, Store) added to `gr_groups`.

## 5. Conflicting bot versions and deployments — FIX IN THIS PR (record only)

- Found: live bot is v102 (smooth-responder version 162, 7 Dec 12:32 UTC); the repo loader file said v101; the
  handover log still says v102 was waiting for the owner's approval.
- Fix: `whatsapp/smooth-responder-v36/loader/index.js` now carries the live v102 constants (repo record only,
  nothing deployed). `docs/RELEASE-REGISTER.md` (PR #702) is the one register; every session reserves a number
  there first.
- For the owner: confirm whether v102 was approved. v102's khata/orders menu conflicts with the Business purpose;
  replacing it needs a new release with approval.
