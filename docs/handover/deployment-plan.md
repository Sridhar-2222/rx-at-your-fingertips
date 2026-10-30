# Deployment plan: working mobile app for test accounts (FOR OWNER APPROVAL)

Prepared 30 Oct 2026 by Claude Code (issue #21 session). **Nothing below has been done.** Each step needs your "yes" first.
Goal: you open one link on your Android phone, sign in with test accounts, and use every implemented role, screen, form and button.

## What exists now (checked, read-only)
- **Hosting:** Lovable project "Rx At Your Fingertips". It shows branch `main` at the preview link https://id-preview--f3e49536-7326-4203-921e-1eb222f08bb1.lovable.app. You must be signed in to Lovable to open it. The project is **not published**, so there is no public link yet.
- **Database:** one Supabase project, `fsftbvchnifshndssowe` (live). The other session's backup note says it holds 3 users, 1 business, 2 members and the 473 hospital listings, with no patient data.
- **`main`** has PRs #12–#20 (patient QR join, pre-orders, vault sharing, labs/emergency, shop inbox, poster, medicine card).
- **PR #29** (`claude/core-integration`, draft) = `main` + PR #22 (five-role UX) + PRs #23–#28 (WhatsApp signature fix, DB rights, order fulfilment, OCR screens, invites and returns, upload limits and verification).

## Review of commit 0ef0f11 (the live-database change)
- Another Claude session applied **3 database changes to the live project** at 02:34–02:35 UTC on 30 Oct: `core_grants_hardening`, `order_fulfilment`, `fix_prescription_audit`. It saved a read-only backup first (`supabase/backups/20261030-pre-core-rollback.sql`), which undoes the rights and bucket changes.
- Issue #21 did **not** allow live database changes. Please confirm whether you approved this separately.
- **Effect on the app running now (`main`):** I checked every table write and every database function `main` uses against the new rights. All are still allowed, so nothing on `main` should have broken. The changes only add new tables and functions and remove rights nobody used. They also fixed a bug that made every prescription save fail.
- **Problem to fix:** the live history records these three under the numbers `20261030023456`, `20261030023536` and `20261030023551`, but the files in the repo are numbered `20261030100000`, `…110000` and `…120000`. Before any further database deploy, the repo file names must be changed to match the live numbers (a file rename only; the SQL is unchanged). Codex's task list covers this.
- **Supabase security check (read-only):** no new problems. Leaked-password protection is switched off; turning it on is one click in Supabase Auth settings.

## What I tested on PR #29's code (no live data touched)
- 142 unit tests pass; typecheck and build pass.
- All 20 database changes applied to a throwaway **local** PostgreSQL. **233 database security tests pass**, including the two changes not yet on the live database.
- All 30 screens load at 360px phone width with fake data: no crashes, no sideways scrolling.
- **Not tested:** real sign-in and full end-to-end flows, because the private Supabase copy could not be downloaded here (blocked by this environment's network rules: "Data limit exceeded" / 429). Your phone test with test accounts is that end-to-end check.

## Exact changes for approval (in this order)

### Step 1: live database: apply the 2 remaining changes (additive)
1. `20261030130000_invites_returns.sql`: new tables and functions for distributor invite codes and chemist returns with credit. No existing data is changed.
2. `20261030140000_uploads_care_verification.sql`: limits file types in the 5 private storage buckets to the ones the app accepts, and adds doctor/hospital verification by directory editors.
- Without these, PR #29's **Invites/Returns** and **Verification** screens would show errors on the live link.
- Rollback: the bucket limits undo with one line (in the backup file). The new tables are empty until used.
- First, rename the 3 already-applied files to their live numbers (no SQL change).

### Step 2: code: merge PR #29 into `main`
- Lovable rebuilds the preview from `main` automatically.
- Then close PR #22 and PRs #23–#28; PR #29 already contains them.

### Step 3: a link you can open on Android without a Lovable login
- In Lovable: **Publish**. You get a public `https://<name>.lovable.app` link.
- This is your action in the Lovable editor; I will not publish.
- It uses the live database. Sign-in protects private pages.

### Step 4: test accounts (adds a few labelled rows to the live database)
- Create 5 accounts on your phone at **Create account**, using Gmail "plus" addresses so every confirmation email lands in your own inbox:
  - `yourname+rxf-chemist@gmail.com` → Chemist, workspace **"TEST Medicals"**
  - `yourname+rxf-dist@gmail.com` → Distributor, workspace **"TEST Pharma Agencies"**
  - `yourname+rxf-hosp@gmail.com` → Hospital, workspace **"TEST Hospital"**
  - `yourname+rxf-doc@gmail.com` → Doctor, workspace **"TEST Clinic"**
  - `yourname+rxf-patient@gmail.com` → Patient
- Every test name starts with **TEST**, and test data uses made-up medicines and amounts only.
- Afterwards I can give you a cleanup script that removes only TEST rows, to run with your approval.

### What stays off or clearly labelled
- **Label/prescription reading (OCR):** screens work for typed or pasted text. Automatic reading from photos stays OFF (no paid AI service).
- **GST bills, medicine search, patient questions, Hospital Chemist:** marked Coming soon / Not connected.
- **WhatsApp:** no real messages. Live sending needs `WA_LIVE_SEND=true` plus an allow-list. Neither is changed.
- **No new paid services.**

## What I need from you
Reply with the steps you approve, e.g. "Approve steps 1–4". For step 1, also confirm whether the 0ef0f11 change was approved.
