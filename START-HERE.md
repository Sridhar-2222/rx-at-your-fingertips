# START HERE — Sridhar's apps

> **New (25 Nov 2026):** after this file, read docs/PLAN-NEXT.md for the latest decisions and what to build next.

Read this first. It says where everything is, so any Claude (or any person) can carry on without remembering
past chats. **No passwords or secret values are written here** — only their names and where they are kept.

## First sentence to a new Claude

> Add my GitHub repo **Sridhar-2222/rx-at-your-fingertips** and read **START-HERE.md**, then **docs/HANDOVER.md**.
> For the auto app, also add **Sridhar-2222/karimnagar-auto** and read its **AGENTS.md**.

## Owner and login

- Owner: Sridhar, Karimnagar. One login everywhere: **sridharrenukunta91@gmail.com**
  (GitHub user **Sridhar-2222**, Supabase, Lovable).
- The Gmail connected to Claude for sending mail is **aiintheracks@gmail.com**.
- Keep every password and secret in one password safe (Google Password Manager or Bitwarden), never only in a chat.

## The apps

| App | Live address | Code (GitHub) | Built in | Notes |
| --- | --- | --- | --- | --- |
| **Rx Fingertip** — chemists, distributors, patients, vault (Bharo-Se-Arch look) | https://rx-fingertip.lovable.app | Sridhar-2222/rx-at-your-fingertips | Lovable project "Rx Fingertip" | The main app. Full history in docs/HANDOVER.md |
| **Karimnagar Auto** — village autos, drivers, ambulance 108/102, no sign-in | https://karimnagar-auto.lovable.app | Sridhar-2222/karimnagar-auto | Lovable project "Karimnagar Auto" (was Rapid Ride) | Uses Rx Fingertip's database. Rules in its AGENTS.md |

**Before ANY deploy, publish or production migration:** follow `docs/ops/DEPLOY-GATE.md` (source on main, checksum, independent review, tests, owner approval). Standalone-app plan awaiting approval: `docs/architecture/2026-12-13-execution-chain-and-standalone-plan.md`.

**All 26 Lovable projects** (which are active, which are archived, IDs, links, dependencies): `docs/register/LOVABLE-PROJECTS.md`. Build only in projects marked ACTIVE there; never edit an archived one.

Domain **bharusearch.com**: wanted for Rx Fingertip, not bought or connected yet.

## The database

- **Supabase project `fsftbvchnifshndssowe`** (https://supabase.com/dashboard/project/fsftbvchnifshndssowe) —
  shared by Rx Fingertip and Karimnagar Auto.
- Every change is a file in `supabase/migrations/` of rx-at-your-fingertips, with a test in `supabase/tests/`.
  Rule: a change is tried first in a rolled-back dry run, and applied to the live database **only after the owner
  says "apply"**.

## Timers (things that run by themselves)

- **Medicine reminders**: Supabase timer `rxf-push-reminders`, every 15 minutes, calls
  `https://rx-fingertip.lovable.app/api/push-send` (moved from GitHub Actions on 24 Nov 2026 because GitHub
  stopped for billing). It reads the password from Supabase Vault.
- GitHub Actions in this account are stopped by billing; nothing important depends on them now.

## Secrets — names and where they live (values only in your password safe)

| Secret | Kept in | What it does |
| --- | --- | --- |
| `PUSH_CRON_SECRET` | Lovable → Rx Fingertip → Settings → Secrets **and** Supabase → Integrations → Vault (same value in both) | Lets the reminder timer ask the app to send reminders. Renewed 24 Nov 2026 |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Lovable → Rx Fingertip → Secrets | Phone notifications |
| `RXF_SERVICE_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Lovable → Rx Fingertip → Secrets | Server-side database access. Never in browser code |
| `GEMINI_API_KEY` / `GEMMA_API_KEY` | Lovable → Rx Fingertip → Secrets | Free Google AI (voice, reading photos) |
| `LOVABLE_API_KEY` | Managed by Lovable | Lovable's AI gateway |
| `VITAL_CRON_SECRET`, `VITAL_N8N_SECRET`, `VITAL_N8N_WEBHOOK_URL` | Lovable → Rx Fingertip → Secrets | Vital Check timers / n8n |
| `WHATSAPP_BOT_NUMBER` | Lovable → Rx Fingertip → Secrets | WhatsApp bot (Meta verification still pending) |
| Supabase URL + publishable key | In the code (safe to be public) | Browser connection to the database |

If a secret is lost: make a new one, put the **same** value in every place listed, publish the app.

## How work gets done (no Lovable credits needed)

1. Claude edits the code in GitHub on a new branch and opens a pull request.
2. Owner says **"merge and publish"** → Claude merges; Lovable picks it up; Claude publishes.
3. Database changes: owner says **"apply"** first.

## Where the details are

- `docs/HANDOVER.md` — every change to Rx Fingertip, newest at the bottom.
- `AGENTS.md` (each repo) — the rules the code must follow (light colours, Telugu first, big taps, voice, etc.).
- Karimnagar Auto: `AGENTS.md` lists every page and decision (no sign-in, village list, driver announcements,
  roles with codes like DR SRI).
