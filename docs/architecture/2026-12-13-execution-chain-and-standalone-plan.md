# CLAUDE X — Execution chain correction & standalone architecture plan (13 Dec 2026)

Owner instruction "CLAUDE X — Execution Chain Correction & Standalone Architecture Planning" (13 Dec 2026).
**Status: PLAN FOR APPROVAL.** Nothing was published, deployed, migrated, created or deleted for this report.
Companion files: `docs/architecture/SYSTEM-REGISTER.md` (full inventory), `docs/ops/DEPLOY-GATE.md` (mandatory
gates), `docs/register/LOVABLE-PROJECTS.md` (26 Lovable projects, execution chain table).

## 1. Main app not published
Held as instructed. Live https://rx-fingertip.lovable.app = main `adf1119d` (#804). Unpublished on main: #805 (My tools
groups), #806/#807 (docs only).

## 2. Live WhatsApp bot v129 — recovered and verified (no redeploy)
| Check | Result |
| --- | --- |
| Live edge function | `smooth-responder` version 191 = loader only; `CODE_ID = "v129_b64"`, `CODE_SHA256 = def65a23cbae938160506fa58a57edc56e9521f4977e447c5a6f8b3f72a0b5ec`, `CLIENT_NAME = "cy"` |
| Live code row | `bot_code_store` id `v129_b64`, 264 136 chars, updated 2026-12-12 17:20:14 UTC. Read with the service key (table has RLS on, no policies, anon/authenticated cannot read — confirmed) |
| Decoded live code | 655 859 bytes, sha-256 **def65a23…b5ec = loader pin** ✅ |
| Where the source is on GitHub | branch `claude/bot-live-source` (head `fb589a89`, 12 Dec 17:19 UTC, "Bot v129 …"). **No PR. Not on main.** Its `bundle/v129.b64` is byte-identical to the live row ✅ |
| Rebuild from that branch's source | `bundle-bot.mjs` + `pack-bot.mjs` → `CODE_SHA256 def65a23…b5ec`, `CLIENT_NAME cy` — **exact match** ✅ |
| Repo main | bundles stop at v119 (also byte-identical to the live `v119_b64` row). v120 on open PR #791, v121–v124 on open PR #792, v125–v129 only on `claude/bot-live-source` |
| Lineage | `claude/bot-live-source` forked from main at v112 (`d57ab47b`, 11 Dec). Main later got v113/v114/v117 records, #787 పని flow, #790 v119, #799 feed (source only). A merge today conflicts in `bundle/index.js` and `bundle/v117.*` |
| Business opportunities (v127–v129) | Database part is LIVE: applied 12 Dec as `20261212130238_biz_opportunities` (tables `bo_posts`, `bo_interests`, 10 `bo_*_svc` functions); 0 posts so far. The branch file is named `20261212220000_…`, so the ledger version differs from the file name — rename the file to the ledger version during reconciliation. *(Corrected 13 Dec: an earlier version of this report wrongly said the table was missing.)* |

**Reconciliation proposal (needs review, then owner approval; no deploy involved):** open a PR that brings
`claude/bot-live-source` into main, resolving the two bundle conflicts by keeping the live files (v129) and keeping
main's later source-only work (#799 feed) un-bundled; rename `20261212220000_biz_opportunities.sql` to the live ledger version `20261212130238`.
After merge, main = live bot source, verifiable by the checksum above. A draft PR with this evidence is opened for
review (not merged).

## 3. Deploy gate (mandatory from now)
Written as `docs/ops/DEPLOY-GATE.md`: source on main → reproducible build with checksum → independent review on the
PR → tests → owner approval → record + live verification. START-HERE points to it.

## 4. Preservation
Nothing deleted. Old Vault (`fingertip-vault.lovable.app`, stale since 29 Nov) and the 15 legacy Lovable projects stay
exactly as they are (still not moved: the Archive folder does not exist yet). Before any archive/unpublish: (a) note
each project's latest commit and published URL, (b) confirm no link in bot/app/docs (done for all 15 on 13 Dec),
(c) confirm Supabase Auth redirect URLs that name them. Code stays in Lovable's git; nothing else to back up.

## 5. Register of features, routes, components, functions, databases
`docs/architecture/SYSTEM-REGISTER.md` (generated from main + live DB): 89 public + 118 signed-in route files,
29 server API routes, 124 component entries, 300 lib modules, 48 bot modules, 12 live edge functions (5 with no source
in this repo: ride-whatsapp, temple-card, sanatana-ask, google-places-search, voice-check-tmp), 199 migrations, 97 DB test files, **253 tables in one `public` schema** grouped by product.

## 6. Reusable infrastructure vs obsolete screens
**Reusable backend (keep, becomes the shared platform):**
- Identity: Supabase Auth, `profiles`, PIN (`user_pins`, pin gate), handover codes, platform owners, audit logs.
- WhatsApp gateway: loader + `bot_code_store`, `wa_*`, `whatsapp_*`, `processed_messages`, `/go` short links, Meta
  sender, Flows, outbound queue.
- Notifications: push (`push_*`, VAPID, `rxf-push-reminders` timer).
- AI/reading services: `/api/*-read`, `voice-understand`, Gemini/Gemma callers, OCR, read-bill.
- Common UI kit: i18n (te/en), speech input, desk shell, page audio, install bar, net status, service worker.
- Business core: `businesses`, `business_members` (roles per shop/business).

**Obsolete or duplicate (candidates — remove only after usage check, never data):**
- Old role-copy entry points and cards kept "in code" when the front page moved to /work (12 Dec).
- Internal/demo pages: `/demo/*`, `/dashboards/*`, `/screens`, `/feature-checks`, `/features`, `/rx-desk/all`
  ("Earlier screens"), `/rx-desk/features`.
- Shortage list `/shortages` (owner: scrap and rebuild fresh — HANDOVER task 13, waiting).
- Retired: `pilot-access` function (410), `pilot_access_*` tables (keep data), `voice-check-tmp` function.
- Pages hidden by `BOT_ONLY` that the bot now serves (`/learn`, `/doctors`) — keep until the standalone split decides.
- Unused constant `POCKETKEEPER_URL`.

## 7. Migration plan — independent standalone apps
Each app: own GitHub repository, own Lovable project, own CI tests, own deploy gate, own production URL.
| # | Standalone app | Comes from (main repo) | Own data (schema) | Notes |
| --- | --- | --- | --- | --- |
| A1 | **Temple Circles** | `/temple*`, components/temple, sanatana_*, temple_* | `temple` | Highest separation value; PR #743 lane |
| A2 | **Rx Desk (Chemist)** + distributor ordering | `/rx-desk*`, stock/orders/purchase/expiry screens, android-rx-desk | `rx` | Android APK already wraps it |
| A3 | **Fingertip Work** (workers, jobs, business opportunities) | `/work`, `/jobzone*`, hj_/jz_/pn_/mx_/bo_ | `work` | Merge Karimnagar Health Connect here later |
| A4 | **Patient & Care** | patient/care/vital/medicine screens; Rx Fingertip Care (separate today) | `care` | Medicine content = owner rules |
| A5 | **Bharose Store (Vault) & business tools** | `/vault*`, bz_/bs_, GST books | `store` | Replaces the stale fingertip-vault remix |
| A6 | **Karimnagar Auto** | already separate repo/project | `auto` (+transport/stand) | Only data isolation work |
| — | Shared platform | identity, gateway, push, AI services | `core` | Not an app; versioned package/functions |
Hospital, circles/kids, seva/consult stay inside the main app until the owner ranks them.

**Sequence (each step: PR → review → tests → owner approval):**
1. Freeze: deploy gate on; reconcile bot v129 into main (section 2).
2. Shared platform: move identity/gateway/push/AI helpers into `core`-labelled modules inside the main repo (no new
   repo yet); add the app registry table (see 8). No user-visible change.
3. Data isolation inside the SAME Supabase project (no new cost): create per-app schemas, move tables app by app
   with views left in `public` for backward compatibility, per-app roles + RLS. One app per migration, dry run first.
4. Split A1 Temple first: new repo from a filtered copy of main history, new Lovable project, own URL; WhatsApp
   routes Temple words to the new URL; old routes redirect. Run both for one week, then switch.
5. Then A2 Rx Desk, A3 Work, A5 Store, A4 Care, in that order (each repeats step 4).
6. Archive the main app's moved screens (keep code history).
New repos/Lovable projects and any paid Supabase projects need owner approval at step 4 (not created now).

## 8. WhatsApp as the common gateway
- One number, one entry function (loader) — stays.
- Explicit routing table `core.wa_app_routes` (app id, words/buttons, production URL, enabled, owner) read by the bot;
  every link the bot sends is built from that table (no hard-coded app URLs; today's hard-coded ones: Karimnagar Auto
  `kajoin.ts`, Health Connect `HJ_APP_URL` default, hotel app on chatgpt.site in `bot.ts`, main app in many places).
- Each app's bot module lives in its own folder with its own tests and version, bundled into the one loader.
- Routing and link checks become part of the deploy gate (test: every route URL is in the registry).

## 9. Strict data isolation
- One schema per app; apps never read another app's schema directly. Shared needs go through `core` functions.
- Per-app database roles; each standalone app's server key limited to its own schema + `core` read functions.
- RLS on every table (already the rule); tests per app prove cross-app reads are refused.
- Personal data (phone numbers, health records) stays in the owning app; the gateway stores only routing state.
- No customer data copied between apps; moves are in-place schema moves with backups first.

## 10. Temple requirements preserved
All Temple requirement and acceptance files stay authoritative and untouched: `docs/register/temple-*.md`,
`docs/register/WORK-STATUS.md`, `docs/register/OWNER-ACTION-REQUIRED.md` (O1–O7), `docs/sanatana/*`
(requirements-status, feature-register, entry plan), `docs/temple-build/*`, PR #743 transcript. Pending acceptance
checks carried into A1 unchanged: reviewer verdict + browser walk on 24519653/bf9ba351; T3.4.7 duplicate pilgrimage
row; Special events scope; 48 unexamined baseline rows; Gate 1 live acceptance (O1 screenshot, O2 Cloudflare log);
naming O3; Pujari O4; sources O5; design decisions O6; O7 approval rule. The Temple split (step 4) must pass the
existing edge verification and functional inventory before switching traffic.

## 11. What was NOT done (by instruction)
No new projects, no deploy, no publish, no production migration, no expense, no deletion. Read-only actions only:
Lovable listing, Supabase read queries (schema, ledger, function list, `bot_code_store` read), live site asset fetch.
Environment note: this session moved to the owner's saved "Rx Fingertip" cloud environment and allowed the host
rx-fingertip.lovable.app (owner approved both) to verify the live site.

## Approvals requested
1. Architecture (sections 6–9) and the sequence in section 7.
2. Bot reconciliation PR (section 2) — after independent review.
3. Archive folder: owner creates it in Lovable; then the 15 projects are moved (no unpublish).
