# Revised plan for Codex — Rx Fingertip / StockEasy AI (5 Nov 2026)

Read first: `AGENTS.md`, `supabase/AGENTS.md`, `whatsapp/AGENTS.md`. They are binding. This plan only orders the work.

## 0. Ground rules (owner's standing instructions)

1. **No production change without the owner's explicit "approve" for that step**: no `apply_migration`, no Edge Function
   deploy, no `WA_LIVE_SEND`, no Supabase settings. Show schema change + security implications + rollback first.
2. **`main` syncs to Lovable and the published site.** Work on a branch (`codex/<topic>`); merge to `main` and publish
   only when the owner says so. Never force-push or rewrite pushed history.
3. **Test on throwaway databases only** (`scripts/local-db-test.sh`, `scripts/check-dry-run-atomic.sh`). Never point
   them at production (they refuse non-local URLs). Synthetic `TEST` data only; no real patient data in tests or logs.
4. **Privacy rules stay:** prescriptions and sales bills are never sent to cloud AI; patient data owner-only by RLS;
   WhatsApp acts only for a linked, verified number; replies echo only that person's own data.
5. **Never claim "working/live" until verified**; screens mark unbuilt items "Not built yet" (see `reach-home.ts`).
6. Keep existing functionality intact. Do not rebuild the app, add AppSheet, or create a separate chatbot.

## 1. Where things stand

| Item | State |
|---|---|
| Live app | https://rx-fingertip.lovable.app = `main` @ `709b713` (Lovable project `f3e49536-7326-4203-921e-1eb222f08bb1`) |
| Database | Supabase `fsftbvchnifshndssowe` (ap-southeast-1). Security audit (`supabase/tests/security-audit.sql`): all rules pass on live |
| Branch `claude/stockeasy-ai-upgrade-deploy-kwyytz` @ `9752335` | `main` + **WhatsApp Phase 1, pending approval** (not live) |
| aipharmacy.in | parked page (A 3.33.130.190 / 15.197.148.33). Not connected |
| Hostinger | kit ready in `deploy/hostinger/` (rehearsed locally); **no VPS/SSH access** |

Live and verified in browser with synthetic accounts (real sign-in **not yet** tested by the owner):
Reach dashboards for 5 roles (`src/lib/reach-home.ts`; chemist uses the brief's nine labels), `/business-analytics`,
`/announcements` (+ live table `care_announcements`), `/stock-book` (daily stock statement), Meta AI handoff for labels and
purchase bills (`src/lib/meta-ai-reading.ts`), audit fixes (special-watch grants, pilot request form limits).

## 2. Work packages, in order

### WP1 — Close the repo ↔ production migration gap (do first; read-only on prod)
13 migrations are **live but missing** from `supabase/migrations/`, so local tests run against an older schema:
`20261102014155 fk_covering_indexes`, `20261102014159 revoke_anon_am_directory_editor`,
`20261102015411 restore_anon_am_directory_editor`, `20261102114524 allow_heic_and_20mb_for_bill_and_rx_buckets`,
`20261102114533 add_get_connect_contacts_function`, `20261102182005 vital_check_provenance_device_display`,
`20261102234730 order_attachments`, `20261102234754 care_inquiries`, `20261103023937 vital_check_sleep_log`,
`20261103050253 pilot_codes_from_name`, `20261103052547 pilot_access_requests`, `20261103052822 owner_all_modules`,
`20261103053440 special_drug_billing_watch`.
- Recover each statement set (read-only: `supabase_migrations.schema_migrations.statements` or schema introspection) into
  files named with the **exact live version**. No production writes.
- Make `20261105001507_tighten_special_watch_grants.sql` stop being a no-op locally (objects will now exist).
- **Done when:** `local-db-test.sh` passes; `fingerprint.sql` on a staging copy equals production's; dry run atomic.

### WP2 — Owner verification of what is live (owner + Codex support)
Owner signs in with TEST accounts (chemist, distributor, hospital, doctor, patient) and taps every Reach button.
Codex fixes reported issues on a branch. Also: owner turns on Supabase **leaked password protection** (Auth settings).

### WP3 — WhatsApp Phase 1 go-live (only after owner approves each step)
Everything is on the branch; approval pack: `docs/handover/2026-11-05-whatsapp-phase1-approval.md`.
1. Apply `20261105020000_whatsapp_operations.sql` → rename to ledger version, remove from `pending-migrations.txt`,
   regenerate types, run live security audit. Rollback: `supabase/backups/20261105-whatsapp-phase1-rollback.sql`.
2. Merge branch → `main` → publish (the `/whatsapp-link` page needs step 1).
3. Deploy Edge Function `smooth-responder` from `whatsapp/smooth-responder-v6`, **live sending off**,
   `APP_PUBLIC_URL=https://rx-fingertip.lovable.app`. Rollback: redeploy v5.
4. Owner (Meta): permanent System User token, real business number, business verification, webhook delivery fixed
   (no message has reached the function yet). Then `WA_LIVE_SEND=true` + `WA_TEST_RECIPIENTS` pilot. Change
   `WHATSAPP_BOT_NUMBER` in `src/lib/launch-flags.ts` to the real number.

### WP4 — Engine features shown as "Not built yet" (app + WhatsApp together)
Build each as: migration (with RLS + SQL tests + rollback) → owner approval → app screen → WhatsApp command (Phase 2).
Priority (owner's latest direction):
1. **Patient follow-up tasks** (doctor/chemist creates; patient sees; WhatsApp "follow-up").
2. **Appointments** (doctor/hospital slots, patient request, confirm) — WhatsApp "book".
3. **Patient bills** at the chemist (GST sales invoice, print/share) — WhatsApp "bill" returns the person's own bills only.
4. Chemist: patient history, medicine reminders, stockist directory, expenses & profit, fast-moving/margin reports.
5. Distributor: batch & expiry alerts, delivery tracking. Hospital: registration, admission/discharge, departments.
Keep `uncoveredTasks()` and Reach tests green; flip an item from `soon(...)` to `go(...)` only when its screen works.

### WP5 — Own domain / hosting (blocked on owner)
Either connect **aipharmacy.in in Lovable** (Settings → Domains) or provide a **Hostinger VPS + SSH**; then follow
`deploy/hostinger/README.md` (nginx, certbot, systemd, `deploy.sh` with release folders and auto-rollback,
GitHub Action `Deploy to Hostinger`). Add `https://aipharmacy.in` to Supabase Auth redirect URLs.

## 3. How to check work

```sh
bun install --frozen-lockfile
bun run test && bun run typecheck && bun run build          # app (CI runs the same)
NITRO_PRESET=node-server bun run build                      # Hostinger build
PGURL=postgres://postgres@localhost:54329/postgres bash scripts/local-db-test.sh          # throwaway Postgres 16
python3 -I scripts/build-live-dry-run.py && PGURL=... bash scripts/check-dry-run-atomic.sh  # before any prod migration
deno test --allow-net=jsr.io --no-check whatsapp/smooth-responder-v6/handler_test.ts      # bot server tests
```
Last results (branch `9752335`): 526 app tests, 360 SQL checks, dry run 351/0 atomic in all modes, 19 Deno tests.

## 4. Known open issues

- `request_pilot_access` is intentionally callable signed-out (documented exception in the audit).
- Two parallel chemist dashboards were merged into one (brief's nine labels); keep it that way (owner decision).
- Prescriptions arriving on WhatsApp are stored, not machine-read (privacy rule) — changing that needs the owner.
- The Meta test number (+1 555 145 5973) reaches only allow-listed recipients.
